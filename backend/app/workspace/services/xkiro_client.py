"""Client AI OpenAI-compatible với Multi-Model Fallback + Redis cooldown + hỗ trợ stream tác vụ dài."""

import json
import logging
import time
from typing import Any

import requests
from django.conf import settings

from app.core.cache.cache_service import CacheService
from app.system.constants.setting_key import SettingKey
from app.system.services.setting_service import SettingService
from app.workspace.constants.workspace_defaults import (
    AI_MAX_MODEL_ATTEMPTS,
    AI_MAX_TOKENS,
    AI_MIN_REMAINING_FOR_FALLBACK_SECONDS,
    AI_REQUEST_DEADLINE_SECONDS,
    AI_STREAM_CONNECT_TIMEOUT_SECONDS,
    REDIS_AI_COOLDOWN_KEY,
)

logger = logging.getLogger(__name__)
RETRYABLE_STATUS_CODES = frozenset({400, 402, 404, 429, 500, 502, 503, 504})


class XkiroClient:
    """Gọi OpenAI `/chat/completions`, tự chuyển model khi quota/rate-limit và không log API key."""

    def __init__(
        self,
        session: requests.Session | None = None,
        cache_service: CacheService | None = None,
        setting_service: SettingService | None = None,
    ) -> None:
        """Khai báo transport, cache cooldown và service đọc cài đặt timeout.

        Args:
            session: Requests session, mặc định tạo mới; response luôn được đóng sau mỗi lượt.
            cache_service: Cache trạng thái cooldown của model, lỗi Redis có dự phòng.
            setting_service: Service lấy timeout riêng tư do quản trị cấu hình.
        """
        self.session = session or requests.Session()
        self.cache_service = cache_service or CacheService()
        self.setting_service = setting_service or SettingService()

    def is_configured(self) -> bool:
        """Kiểm cấu hình ENV trước khi gửi dữ liệu ra nhà cung cấp.

        Returns:
            True khi có endpoint và API key; model được kiểm riêng từ danh mục DB.
        """
        return bool(settings.XKIRO_API_BASE and settings.XKIRO_API_KEY)

    def candidate_models(self, preferred_model: str = "") -> list[str]:
        """Dựng model không trùng theo thứ tự ưu tiên và trạng thái cooldown.

        Args:
            preferred_model: Tham số tương thích caller cũ; thứ tự luôn lấy từ cấu hình DB.

        Returns:
            Các model sẵn sàng; tối đa hai model đầu nếu tất cả đang cooldown.
        """
        routing = self.setting_service.get_setting_value(SettingKey.WORKSPACE_AI_MODELS, default={})
        if isinstance(routing, dict) and routing.get("primary_model"):
            configured = [routing["primary_model"], *(routing.get("fallback_models") or [])]
            catalog = {
                item["id"]: item
                for item in routing.get("models", [])
                if isinstance(item, dict) and item.get("id")
            }
            raw = [
                name
                for name in configured
                if (item := catalog.get(name))
                and item.get("available")
                and item.get("supports_tools")
                and (not routing.get("free_only", True) or item.get("access_tier") == "free")
            ]
        else:
            raw = []
        ordered: list[str] = []
        for item in raw:
            name = str(item or "").strip()
            if name and name not in ordered:
                ordered.append(name)

        if not self.cache_service.enabled or not ordered:
            return ordered

        ready: list[str] = []
        cooled: list[str] = []
        for model in ordered:
            cooldown_key = REDIS_AI_COOLDOWN_KEY.format(model=model)
            if self.cache_service.get_json(cooldown_key) is not None:
                cooled.append(model)
            else:
                ready.append(model)
        # Nếu mọi model đều đang cooldown, vẫn thử tối đa 2 model đầu để hồi phục sớm.
        return ready if ready else cooled[:2]

    def chat_completion(
        self,
        messages: list[dict[str, Any]],
        *,
        tools: list[dict[str, Any]] | None = None,
        preferred_model: str = "",
        deadline_monotonic: float | None = None,
        timeout_seconds: float | None = None,
        stream: bool = False,
        max_tokens: int | None = None,
    ) -> dict[str, Any]:
        """Gửi hội thoại qua các model dự phòng, dừng khi thành công hoặc không còn ngân sách.

        Args:
            messages: Hội thoại theo contract OpenAI-compatible, đã giới hạn ngữ cảnh bởi caller.
            tools: Định nghĩa tool tùy chọn; model cuối có thể thử lại không tool khi HTTP 400.
            preferred_model: Tham số tương thích caller cũ; không ghi đè chuỗi model quản trị chọn.
            deadline_monotonic: Ngân sách tuyệt đối theo monotonic; None dùng mặc định của module.
            timeout_seconds: Timeout cho lượt gọi; None lấy từ cài đặt nội bộ rồi ENV.
            stream: Đọc phản hồi SSE thay vì chờ JSON khi nhà cung cấp hỗ trợ.
            max_tokens: Giới hạn token đầu ra; None dùng hằng module.

        Returns:
            Dict ok=True chứa message/model/tokens, hoặc ok=False cùng error_type và số lần fallback.
            Mất mạng, response hỏng và HTTP lỗi không làm lộ API key vào kết quả hay log.

        Side Effects:
            Gọi nhà cung cấp khi được cấu hình, ghi cooldown Redis khi model thất bại.
        """
        if not self.is_configured():
            return {"ok": False, "error_type": "not_configured", "fallback_attempts": 0}

        deadline = (
            deadline_monotonic
            if deadline_monotonic is not None
            else time.monotonic() + AI_REQUEST_DEADLINE_SECONDS
        )
        configured_timeout = (
            self.setting_service.get_setting_value(
                SettingKey.WORKSPACE_AI_TIMEOUT_SECONDS,
                default=settings.XKIRO_TIMEOUT_SECONDS,
            )
            if timeout_seconds is None
            else timeout_seconds
        )
        if timeout_seconds is None:
            routing = self.setting_service.get_setting_value(SettingKey.WORKSPACE_AI_MODELS, default={})
            if isinstance(routing, dict) and routing.get("timeout_seconds") is not None:
                configured_timeout = routing["timeout_seconds"]
        try:
            effective_timeout = min(90.0, max(1.0, float(configured_timeout)))
        except (TypeError, ValueError):
            effective_timeout = float(settings.XKIRO_TIMEOUT_SECONDS)
        candidates = self.candidate_models(preferred_model=preferred_model)[:AI_MAX_MODEL_ATTEMPTS]
        if not candidates:
            return {"ok": False, "error_type": "no_models", "fallback_attempts": 0}

        endpoint = self._endpoint_url()
        attempts = 0
        for idx, model in enumerate(candidates):
            remaining = deadline - time.monotonic()
            if remaining <= 0 or (attempts > 0 and remaining < AI_MIN_REMAINING_FOR_FALLBACK_SECONDS):
                break

            attempts += 1
            call_timeout = min(effective_timeout, remaining)
            result = self._post_once(
                endpoint,
                model,
                messages,
                tools=tools,
                timeout=call_timeout,
                stream=stream,
                max_tokens=max_tokens,
            )

            if result["ok"]:
                result["fallback_attempts"] = attempts - 1
                return result

            status_code = result.get("status_code")
            if status_code == 401:
                logger.warning("xkiro.auth_failed status=401 model=%s", model)
                return {"ok": False, "error_type": "auth_invalid", "fallback_attempts": attempts - 1}

            # Nếu model bị từ chối payload `tools` (HTTP 400) ở ứng viên cuối, thử 1 lần không tools.
            if status_code == 400 and tools and idx == len(candidates) - 1:
                rem_after = deadline - time.monotonic()
                if rem_after >= AI_MIN_REMAINING_FOR_FALLBACK_SECONDS:
                    no_tool_timeout = min(effective_timeout, rem_after)
                    retry_plain = self._post_once(
                        endpoint,
                        model,
                        messages,
                        tools=None,
                        timeout=no_tool_timeout,
                        stream=stream,
                        max_tokens=max_tokens,
                    )
                    if retry_plain["ok"]:
                        retry_plain["fallback_attempts"] = attempts - 1
                        return retry_plain

            self._mark_cooldown(model, str(result.get("error_type") or status_code or "error"))

        return {"ok": False, "error_type": "all_models_failed", "fallback_attempts": attempts}

    def fetch_models(self) -> list[dict[str, Any]]:
        """Đọc danh mục xKiro bằng API key hệ thống, không gửi dữ liệu hội thoại.

        Returns:
            Toàn bộ model do endpoint /models trả về.

        Raises:
            ValueError: API chưa cấu hình, lỗi transport/status hoặc payload sai cấu trúc.
        """
        if not self.is_configured():
            raise ValueError("Chưa cấu hình API AI.")
        endpoint = self._endpoint_url().removesuffix("/chat/completions") + "/models"
        try:
            with self.session.get(
                endpoint, headers={"Authorization": f"Bearer {settings.XKIRO_API_KEY}"}, timeout=5
            ) as response:
                response.raise_for_status()
                if len(response.content) > 2_000_000:
                    raise ValueError("Danh mục model vượt giới hạn.")
                payload = response.json()
        except (requests.RequestException, ValueError) as exc:
            raise ValueError("Không đồng bộ được danh mục model. Hãy thử lại.") from exc
        rows = payload.get("data") if isinstance(payload, dict) else None
        if not isinstance(rows, list) or not rows or len(rows) > 2000:
            raise ValueError("Danh mục model không hợp lệ.")
        return rows

    def _endpoint_url(self) -> str:
        """Lấy endpoint chat đầy đủ từ API base trong ENV.

        Returns:
            URL giữ endpoint đã đầy đủ hoặc thêm /chat/completions vào base.
        """
        base = settings.XKIRO_API_BASE.rstrip("/")
        if base.endswith("/chat/completions"):
            return base
        return f"{base}/chat/completions"

    def _post_once(
        self,
        endpoint: str,
        model: str,
        messages: list[dict[str, Any]],
        *,
        tools: list[dict[str, Any]] | None,
        timeout: float,
        stream: bool = False,
        max_tokens: int | None = None,
    ) -> dict[str, Any]:
        """Gọi một model và đóng response ở cả nhánh JSON, SSE và HTTP lỗi.

        Args:
            endpoint: URL API đầy đủ lấy từ cấu hình hệ thống.
            model: Model cụ thể của lượt thử hiện tại.
            messages: Nội dung hội thoại cần gửi.
            tools: Định nghĩa tool, None nếu không dùng hoặc đang dự phòng không tool.
            timeout: Ngân sách socket đã được giới hạn theo thời gian còn lại.
            stream: Yêu cầu SSE và đọc từng dòng nếu response là event-stream.
            max_tokens: Giới hạn đầu ra, None dùng hằng module.

        Returns:
            Kết quả chuẩn của lượt gọi; lỗi transport/HTTP được trả dưới dạng ok=False.
        """
        payload: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "max_tokens": int(max_tokens or AI_MAX_TOKENS),
        }
        if tools:
            payload["tools"] = tools
        if stream:
            payload["stream"] = True

        headers = {
            "Authorization": f"Bearer {settings.XKIRO_API_KEY}",
            "Content-Type": "application/json",
        }
        req_timeout: float | tuple[float, float] = (
            (min(AI_STREAM_CONNECT_TIMEOUT_SECONDS, timeout), timeout) if stream else timeout
        )
        post_kwargs: dict[str, Any] = {
            "json": payload,
            "headers": headers,
            "timeout": req_timeout,
        }
        if stream:
            post_kwargs["stream"] = True
        try:
            response = self.session.post(endpoint, **post_kwargs)
        except requests.RequestException as exc:
            logger.warning("xkiro.request_failed model=%s error=%s", model, type(exc).__name__)
            return {"ok": False, "error_type": type(exc).__name__, "status_code": None}

        try:
            if response.status_code != 200:
                logger.warning("xkiro.http_error model=%s status=%s", model, response.status_code)
                return {
                    "ok": False,
                    "error_type": f"http_{response.status_code}",
                    "status_code": response.status_code,
                }

            if stream:
                resp_headers = getattr(response, "headers", None)
                content_type = str(resp_headers.get("content-type") or "").lower() if resp_headers else ""
                if "text/event-stream" in content_type or not content_type:
                    return self._parse_stream_response(response, model)

            return self._parse_json_response(response, model)
        finally:
            response.close()

    def _parse_json_response(self, response: Any, model: str) -> dict[str, Any]:
        """Kiểm cấu trúc JSON của nhà cung cấp trước khi lấy câu trả lời hoặc thống kê.

        Args:
            response: Response HTTP 200 chưa giải mã JSON; caller chịu trách nhiệm đóng.
            model: Model đang gọi, dùng khi response không có tên model.

        Returns:
            Message đã chuẩn hóa hoặc lỗi JSON/choices/message để caller chuyển model.
        """
        try:
            body = response.json()
        except ValueError:
            return {"ok": False, "error_type": "invalid_json", "status_code": 200}

        if not isinstance(body, dict):
            return {"ok": False, "error_type": "invalid_response", "status_code": 200}
        choices = body.get("choices") or []
        if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
            return {"ok": False, "error_type": "empty_choices", "status_code": 200}

        raw_message = choices[0].get("message") or {}
        if not isinstance(raw_message, dict):
            return {"ok": False, "error_type": "invalid_message", "status_code": 200}
        message = dict(raw_message)
        message["content"] = self._extract_message_content(message.get("content"))
        usage = body.get("usage")
        tokens = self._token_count(usage.get("total_tokens")) if isinstance(usage, dict) else 0
        return {
            "ok": True,
            "model": str(body.get("model") or model),
            "message": message,
            "tokens": max(0, tokens),
        }

    def _parse_stream_response(self, response: Any, model: str) -> dict[str, Any]:
        """Ghép delta text SSE bằng UTF-8, bỏ packet hỏng và giữ nội dung đã nhận khi mất kết nối.

        Args:
            response: Stream HTTP 200 do caller đóng sau khi hàm kết thúc.
            model: Model mặc định trước khi nhận tên model từ chunk hợp lệ.

        Returns:
            Message chứa phần text đã nhận hoặc lỗi khi stream không có nội dung.
        """
        parts: list[str] = []
        resolved_model = model
        tokens = 0
        try:
            for raw_line in response.iter_lines(decode_unicode=False):
                if not raw_line:
                    continue
                line = (
                    raw_line.decode("utf-8", errors="replace").strip()
                    if isinstance(raw_line, (bytes, bytearray))
                    else str(raw_line).strip()
                )
                if not line.startswith("data:"):
                    continue
                data_str = line[5:].strip()
                if data_str == "[DONE]":
                    break
                try:
                    chunk = json.loads(data_str)
                except ValueError:
                    continue
                if isinstance(chunk, dict):
                    if chunk.get("model"):
                        resolved_model = str(chunk["model"])
                    usage = chunk.get("usage")
                    if isinstance(usage, dict) and usage.get("total_tokens"):
                        tokens = max(tokens, self._token_count(usage["total_tokens"]))
                    choices = chunk.get("choices") or []
                    if isinstance(choices, list) and choices and isinstance(choices[0], dict):
                        delta = choices[0].get("delta") or {}
                        if isinstance(delta, dict):
                            delta_text = self._extract_message_content(delta.get("content"))
                            if delta_text:
                                parts.append(delta_text)
        except requests.RequestException as exc:
            logger.warning("xkiro.stream_failed model=%s error=%s", model, type(exc).__name__)
            if not parts:
                return {"ok": False, "error_type": type(exc).__name__, "status_code": None}

        full_text = "".join(parts)
        if not full_text.strip():
            return {"ok": False, "error_type": "empty_stream", "status_code": 200}

        return {
            "ok": True,
            "model": resolved_model,
            "message": {"role": "assistant", "content": full_text},
            "tokens": max(0, tokens),
        }

    def _extract_message_content(self, raw_content: Any) -> str:
        """Chuẩn hóa text đơn hoặc mảng nội dung OpenAI-compatible.

        Args:
            raw_content: String, mảng các phần text hoặc giá trị chưa tin cậy khác.

        Returns:
            Text đơn hoặc các phần text nối bằng xuống dòng; rỗng nếu không có phần hợp lệ.
        """
        if isinstance(raw_content, str):
            return raw_content
        if isinstance(raw_content, list):
            parts: list[str] = []
            for item in raw_content:
                if isinstance(item, str) and item.strip():
                    parts.append(item)
                elif isinstance(item, dict):
                    text_val = item.get("text")
                    if isinstance(text_val, str) and text_val.strip():
                        parts.append(text_val)
            return "\n".join(parts)
        return ""

    def _token_count(self, value: Any) -> int:
        """Đọc thống kê token tùy chọn mà không để số liệu hỏng làm mất câu trả lời.

        Args:
            value: Số token do nhà cung cấp trả về, có thể thiếu hoặc sai kiểu.

        Returns:
            Số nguyên không âm; 0 khi không chuyển đổi được hoặc nhận boolean.
        """
        if isinstance(value, bool):
            return 0
        try:
            return max(0, int(value))
        except (TypeError, ValueError, OverflowError):
            return 0

    def _mark_cooldown(self, model: str, reason: str) -> None:
        """Ghi trạng thái model vừa lỗi để các lượt sau ưu tiên model sẵn sàng.

        Args:
            model: Tên model cần tạm tránh.
            reason: Mã lỗi kỹ thuật, không gồm request body hoặc API key.

        Side Effects:
            Ghi Redis với TTL cấu hình; bỏ qua khi cache không được bật.
        """
        if not self.cache_service.enabled:
            return
        key = REDIS_AI_COOLDOWN_KEY.format(model=model)
        self.cache_service.set_json(key, {"reason": reason}, int(settings.XKIRO_COOLDOWN_SECONDS))
