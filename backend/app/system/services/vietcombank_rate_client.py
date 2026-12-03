"""Client tỷ giá Vietcombank (mua chuyển khoản) theo ngày.

`GET https://www.vietcombank.com.vn/api/exchangerates?date=YYYY-MM-DD` trả
`{"Date": "...", "UpdatedDate": "...", "Count": n,
"Data": [{"currencyCode": "USD", "transfer": "25600.00", ...}]}`.
Kết quả gọi thử 21/11/2026: ngày thường và thứ bảy có số (thứ bảy mang tỷ giá cuối ngày thứ sáu);
ngày chưa tới trả `Count = 0`. Endpoint không có tài liệu chính thức nên có thể đổi: lỗi thì báo
người dùng nhập tay.
"""

import logging
from datetime import date
from decimal import Decimal, InvalidOperation

import requests

from app.system.constants.currency_defaults import EXCHANGE_RATE_TIMEOUT_SECONDS, VIETCOMBANK_RATE_URL

logger = logging.getLogger(__name__)


class VietcombankRateClient:
    """Chỉ đọc; không retry tự động (mỗi ngày mỗi tiền tệ gọi một lần nhờ đệm DB)."""

    def __init__(self, session: requests.Session | None = None) -> None:
        """Khởi tạo client.

        Args:
            session: HTTP session hoặc phiên đăng nhập được caller cung cấp. None để khởi tạo
                `requests.Session`
                mặc định.
        """
        self.session = session or requests.Session()

    def fetch_all_rates(self, day: date) -> tuple[str | None, list[dict[str, str]]]:
        """Lấy toàn bộ bảng tỷ giá ngoại tệ của Vietcombank trong một ngày.

        Args:
            day: Ngày cần tra cứu (theo lịch Việt Nam).

        Returns:
            Tuple gồm `(updated_at, danh_sach_ngoai_te)`. Mỗi phần tử gồm `code`, `name`,
            `cash`, `transfer`, `sell`.

        Raises:
            requests.RequestException | ValueError: Lỗi kết nối hoặc dữ liệu phản hồi không hợp lệ.
        """
        response = self.session.get(
            VIETCOMBANK_RATE_URL, params={"date": day.isoformat()}, timeout=EXCHANGE_RATE_TIMEOUT_SECONDS
        )
        response.raise_for_status()
        body = response.json()
        updated_at = str(body.get("UpdatedDate") or "") or None
        items: list[dict[str, str]] = []
        for row in body.get("Data") or []:
            code = str(row.get("currencyCode") or "").strip().upper()
            if not code:
                continue
            items.append(
                {
                    "code": code,
                    "name": str(row.get("currencyName") or code).strip(),
                    "cash": str(row.get("cash") or "").replace(",", "").strip(),
                    "transfer": str(row.get("transfer") or "").replace(",", "").strip(),
                    "sell": str(row.get("sell") or "").replace(",", "").strip(),
                }
            )
        return updated_at, items

    def transfer_buy_rate(self, currency_code: str, day: date) -> Decimal | None:
        """Tỷ giá mua chuyển khoản của một ngày.

        Args:
            currency_code: Mã tiền tệ cần đối chiếu.
            day: Ngày tham chiếu dùng khi chọn dữ liệu có hiệu lực.

        Returns:
            Tỷ giá; None khi ngày đó chưa có số (ngày nghỉ, ngày chưa tới, mã không có).

        Raises:
            requests.RequestException | ValueError: Lỗi kết nối hoặc dữ liệu hỏng (nơi gọi đổi thành
                lỗi nghiệp vụ).
        """
        _, items = self.fetch_all_rates(day)
        target = currency_code.upper()
        for row in items:
            if row["code"] != target:
                continue
            try:
                rate = Decimal(row["transfer"] or "0")
            except InvalidOperation:
                logger.warning("Tỷ giá Vietcombank %s ngày %s không đọc được", currency_code, day)
                return None
            return rate if rate > 0 else None
        return None
