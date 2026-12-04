"""HTTP Client an toàn dùng chung toàn hệ thống với cơ chế phòng thủ 7 lớp chống SSRF.

1. Whitelist protocol (chỉ http và https).
2. Phân giải DNS và chặn dải IP nội bộ, loopback, link-local, cloud metadata.
3. Chống DNS Rebinding bằng cách kiểm tra IP trước khi kết nối qua `PinnedHttpAdapter`.
4. Timeout socket kết nối/đọc 3/5 giây; probe chia ngân sách còn lại giữa các bước redirect.
   DNS hệ điều hành và tổng thời gian đọc stream không có deadline wall-clock cứng.
5. Kiểm tra re-validation trên từng bước chuyển hướng (`allow_redirects=False`, max 5 hop).
6. Giới hạn dung lượng phản hồi (stream tối đa 1 MB) và luôn đóng response trong `finally`.
7. Kiểm tra Content-Type header cho HTML khi dùng `fetch_html`.
"""

import ipaddress
import socket
import time
from typing import Any
from urllib.parse import urljoin, urlsplit

import requests

from app.core.constants.defaults import DEFAULT_HTTP_ACCEPT_LANGUAGE, DEFAULT_HTTP_ENCODING
from app.core.exceptions.validation_error import ValidationError
from app.core.utils.pinned_http_adapter import PinnedHttpAdapter

# Các dải IP bị cấm truy cập tuyệt đối (gồm IPv4-mapped IPv6 và NAT64)
_BLOCKED_NETWORKS = (
    ipaddress.ip_network("0.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("100.64.0.0/10"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.0.0.0/24"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("198.18.0.0/15"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("::ffff:0:0/96"),
    ipaddress.ip_network("64:ff9b::/96"),
    ipaddress.ip_network("64:ff9b:1::/48"),
    ipaddress.ip_network("fc00::/7"),
    ipaddress.ip_network("fe80::/10"),
)

MAX_REDIRECTS = 5
MAX_RESPONSE_BYTES = 1_048_576  # 1 MB
CONNECT_TIMEOUT = 3.0
READ_TIMEOUT = 5.0
PROBE_MIN_TIMEOUT = 0.5
PROBE_MAX_TIMEOUT = 5.0
REDIRECT_STATUS_CODES = frozenset({301, 302, 303, 307, 308})
DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
)


def is_ip_allowed(ip_str: str) -> bool:
    """Kiểm tra IP công cộng, loại địa chỉ nội bộ và các dạng IPv6 bọc địa chỉ không an toàn.

    Args:
        ip_str: Chuỗi IPv4/IPv6; zone ID được bỏ trước khi kiểm địa chỉ.

    Returns:
        True khi địa chỉ hợp lệ, toàn cục và không thuộc dải bị chặn.
    """
    try:
        ip = ipaddress.ip_address(ip_str.split("%", 1)[0])
        if isinstance(ip, ipaddress.IPv6Address):
            if ip.ipv4_mapped is not None:
                return is_ip_allowed(str(ip.ipv4_mapped))
            if ip.sixtofour is not None and not is_ip_allowed(str(ip.sixtofour)):
                return False
            if ip.teredo is not None and (
                not is_ip_allowed(str(ip.teredo[0])) or not is_ip_allowed(str(ip.teredo[1]))
            ):
                return False
        if (
            ip.is_loopback
            or ip.is_private
            or ip.is_reserved
            or ip.is_link_local
            or ip.is_multicast
            or ip.is_unspecified
            or not ip.is_global
        ):
            return False
        return not any(ip in net for net in _BLOCKED_NETWORKS)
    except ValueError:
        return False


def resolve_safe_ips(url: str) -> tuple[str, list[str]]:
    """Kiểm tra URL và phân giải ra danh sách IP công cộng an toàn để ghim kết nối.

    Args:
        url: URL HTTP(S), gồm hostname và cổng hợp lệ nếu có.

    Returns:
        Hostname chuẩn hóa bằng requests (gồm IDNA) và các IP công cộng không trùng để ghim kết nối.

    Raises:
        ValidationError: URL/cổng sai cú pháp, DNS lỗi hoặc bất kỳ IP nào không an toàn.
    """
    try:
        parts = urlsplit(url)
        hostname = parts.hostname
        port = parts.port  # Đọc trước DNS để phát hiện cổng sai/ngoài giới hạn của urllib.parse.
    except ValueError as exc:
        raise ValidationError(details={"url": ["URL hoặc cổng đích không hợp lệ."]}) from exc
    if parts.scheme not in ("http", "https"):
        raise ValidationError(details={"url": ["Chỉ hỗ trợ giao thức http hoặc https."]})

    if not hostname or port == 0:
        raise ValidationError(details={"url": ["URL không có hostname hoặc cổng đích hợp lệ."]})

    try:
        # requests dùng IDNA UTS46 khác bộ mã hóa DNS mặc định của Python ở một số tên miền.
        # Chuẩn hóa bằng chính transport để DNS kiểm tra và adapter luôn dùng cùng khóa ghim IP.
        prepared = requests.PreparedRequest()
        prepared.prepare_url(url, None)
        hostname = urlsplit(prepared.url or "").hostname
    except (requests.RequestException, ValueError, UnicodeError) as exc:
        raise ValidationError(details={"url": ["URL hoặc tên miền đích không hợp lệ."]}) from exc
    if not hostname:
        raise ValidationError(details={"url": ["URL không có hostname hợp lệ."]})

    try:
        addr_info = socket.getaddrinfo(hostname, None, socket.AF_UNSPEC, socket.SOCK_STREAM)
        ips: list[str] = []
        for _, _, _, _, sockaddr in addr_info:
            ip_str = str(sockaddr[0])
            if not is_ip_allowed(ip_str):
                raise ValidationError(details={"url": ["Địa chỉ đích không được phép truy cập."]})
            if ip_str not in ips:
                ips.append(ip_str)
    except socket.gaierror as exc:
        raise ValidationError(details={"url": ["Không thể phân giải tên miền."]}) from exc

    if not ips:
        raise ValidationError(details={"url": ["Không thể phân giải tên miền."]})

    return hostname.lower(), ips


def _join_redirect_url(current_url: str, location: str) -> str:
    """Ghép Location tương đối, chuẩn hóa lỗi cú pháp trước bước kiểm SSRF kế tiếp.

    Args:
        current_url: URL của response đang được xử lý.
        location: Header Location chưa tin cậy do website nguồn trả về.

    Returns:
        URL đích; hostname/IP sẽ tiếp tục được kiểm tra ở vòng request kế tiếp.

    Raises:
        ValidationError: Location có cú pháp khiến urllib.parse không thể ghép URL.
    """
    try:
        return urljoin(current_url, location)
    except ValueError as exc:
        raise ValidationError(
            details={"url": ["Website nguồn trả về URL chuyển hướng không hợp lệ."]}
        ) from exc


def validate_url_safety(url: str) -> str:
    """Kiểm tra tính an toàn của URL (scheme và phân giải hostname sang IP).

    Args:
        url: URL cần kiểm tra.

    Returns:
        URL chuẩn hóa.

    Raises:
        ValidationError: URL không hợp lệ hoặc trỏ tới mạng nội bộ.
    """
    resolve_safe_ips(url)
    return url


class SafeHttpClient:
    """Client thực hiện HTTP GET/probe an toàn, ngăn chặn SSRF và giới hạn thời gian/dung lượng."""

    def __init__(self) -> None:
        """Khởi tạo session với User-Agent chuẩn, tắt proxy env và gắn adapter ghim IP."""
        self.pinned_ips: dict[str, str] = {}
        self.session = requests.Session()
        self.session.trust_env = False
        adapter = PinnedHttpAdapter(self.pinned_ips)
        self.session.mount("http://", adapter)
        self.session.mount("https://", adapter)
        self.session.headers.update(
            {
                "User-Agent": DEFAULT_USER_AGENT,
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": DEFAULT_HTTP_ACCEPT_LANGUAGE,
            }
        )

    def fetch_html(self, initial_url: str) -> tuple[str, str]:
        """Tải nội dung HTML an toàn theo chuỗi chuyển hướng (tối đa MAX_REDIRECTS).

        Args:
            initial_url: URL bắt đầu.

        Returns:
            Tuple gồm (nội dung HTML dạng text, URL cuối cùng sau redirect).

        Raises:
            ValidationError: Nếu URL không an toàn, vượt quá redirect, hoặc không phải HTML.
        """
        current_url = initial_url
        hops = 0

        while hops <= MAX_REDIRECTS:
            hostname, safe_ips = resolve_safe_ips(current_url)
            self.pinned_ips[hostname] = safe_ips[0]

            try:
                response = self.session.get(
                    current_url,
                    timeout=(CONNECT_TIMEOUT, READ_TIMEOUT),
                    allow_redirects=False,
                    stream=True,
                )
            except requests.RequestException as exc:
                raise ValidationError(
                    details={"url": [f"Không thể kết nối đến website nguồn: {exc}"]}
                ) from exc

            try:
                if response.is_redirect or response.status_code in REDIRECT_STATUS_CODES:
                    location = response.headers.get("Location")
                    if not location:
                        break
                    current_url = _join_redirect_url(current_url, location)
                    hops += 1
                    if hops > MAX_REDIRECTS:
                        raise ValidationError(details={"url": ["Vượt quá số lần chuyển hướng cho phép."]})
                    continue

                if response.status_code != 200:
                    raise ValidationError(
                        details={"url": [f"Website nguồn phản hồi mã lỗi {response.status_code}."]}
                    )

                content_type = response.headers.get("Content-Type", "").lower()
                if not ("text/html" in content_type or "application/xhtml+xml" in content_type):
                    raise ValidationError(details={"url": ["Đường dẫn không trả về trang web HTML hợp lệ."]})

                chunks: list[bytes] = []
                total_bytes = 0
                for chunk in response.iter_content(chunk_size=8192):
                    total_bytes += len(chunk)
                    if total_bytes > MAX_RESPONSE_BYTES:
                        break
                    chunks.append(chunk)

                raw_bytes = b"".join(chunks)
                encoding = response.encoding or DEFAULT_HTTP_ENCODING
                try:
                    html_text = raw_bytes.decode(encoding, errors="replace")
                except (LookupError, UnicodeDecodeError):
                    html_text = raw_bytes.decode(DEFAULT_HTTP_ENCODING, errors="replace")

                return html_text, current_url
            except requests.RequestException as exc:
                # Headers có thể nhận được nhưng stream body lỗi sau đó; vẫn trả lỗi dữ liệu có kiểm soát.
                raise ValidationError(details={"url": ["Không thể đọc nội dung website nguồn."]}) from exc
            finally:
                response.close()

        raise ValidationError(details={"url": ["Quá nhiều bước chuyển hướng."]})

    def probe(self, initial_url: str, *, method: str = "GET", timeout: float = 4.0) -> dict[str, Any]:
        """Kiểm trạng thái URL, chia ngân sách còn lại khi bắt đầu mỗi bước chuyển hướng.

        Ngân sách không ngắt được DNS hệ điều hành; timeout kết nối và đọc là các timeout socket,
        nên không cam kết tổng thời gian wall-clock bằng timeout của caller.

        Args:
            initial_url: URL cần kiểm tra.
            method: Phương thức HTTP (`GET` hoặc `HEAD`).
            timeout: Ngân sách giữa các bước, tính bằng giây và kẹp trong [0.5, 5.0].

        Returns:
            Dict gồm `ok`, `status_code`, `latency_ms`, `final_url`, `error_message`.
        """
        budget = min(max(float(timeout), PROBE_MIN_TIMEOUT), PROBE_MAX_TIMEOUT)
        started = time.monotonic()
        deadline = started + budget
        current_url = initial_url
        hops = 0
        verb = method.strip().upper() or "GET"

        while hops <= MAX_REDIRECTS:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                return self._probe_error(current_url, started, "Hết thời gian phản hồi.")
            try:
                hostname, safe_ips = resolve_safe_ips(current_url)
            except ValidationError as exc:
                msg = self._extract_error_message(exc)
                return self._probe_error(current_url, started, msg)

            self.pinned_ips[hostname] = safe_ips[0]
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                return self._probe_error(current_url, started, "Hết thời gian phản hồi.")

            req_timeout = (min(CONNECT_TIMEOUT, remaining), remaining)
            try:
                response = self.session.request(
                    verb,
                    current_url,
                    timeout=req_timeout,
                    allow_redirects=False,
                    stream=True,
                )
            except requests.RequestException as exc:
                return self._probe_error(current_url, started, f"{type(exc).__name__}: {exc}"[:300])

            try:
                if response.is_redirect or response.status_code in REDIRECT_STATUS_CODES:
                    location = response.headers.get("Location")
                    if location:
                        try:
                            current_url = _join_redirect_url(current_url, location)
                        except ValidationError as exc:
                            return self._probe_error(current_url, started, self._extract_error_message(exc))
                        hops += 1
                        if hops > MAX_REDIRECTS:
                            return self._probe_error(current_url, started, "Vượt quá số lần chuyển hướng.")
                        continue
                latency_ms = max(1, int((time.monotonic() - started) * 1000))
                return {
                    "ok": True,
                    "status_code": int(response.status_code),
                    "latency_ms": latency_ms,
                    "final_url": current_url,
                    "error_message": "",
                }
            finally:
                response.close()

        return self._probe_error(current_url, started, "Vượt quá số lần chuyển hướng.")

    @staticmethod
    def _probe_error(url: str, started: float, message: str) -> dict[str, Any]:
        """Dựng kết quả probe thất bại mà không phát sinh lỗi cho tác vụ giám sát.

        Args:
            url: URL cuối được kiểm tra trước khi thất bại.
            started: Thời điểm bắt đầu đo bằng monotonic, tính bằng giây.
            message: Lý do thất bại đã chuẩn hóa cho caller.

        Returns:
            Kết quả ok=False, status_code=None, latency_ms dương và thông báo lỗi.
        """
        return {
            "ok": False,
            "status_code": None,
            "latency_ms": max(1, int((time.monotonic() - started) * 1000)),
            "final_url": url,
            "error_message": message,
        }

    @staticmethod
    def _extract_error_message(exc: ValidationError) -> str:
        """Lấy lỗi trường URL hoặc thông báo an toàn khi validator không có chi tiết tương ứng.

        Args:
            exc: Lỗi từ kiểm tra URL/DNS/IP hoặc redirect.

        Returns:
            Thông báo đầu tiên của trường url, hoặc thông báo URL không an toàn.
        """
        details = getattr(exc, "details", None) or {}
        url_errors = details.get("url") if isinstance(details, dict) else None
        if isinstance(url_errors, list) and url_errors:
            return str(url_errors[0])
        return "URL không an toàn."
