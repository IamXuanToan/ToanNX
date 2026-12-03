"""Helper test Tài chính: kết nối SePay, payload webhook có ký, nền tảng + lịch sử thuế."""

import hashlib
import hmac
import json
import time
from datetime import date
from decimal import Decimal
from typing import Any

from app.finance.models.classification_rule import ClassificationRule
from app.finance.models.platform import Platform
from app.finance.models.platform_tax_rate import PlatformTaxRate
from app.finance.models.sepay_connection import SepayConnection
from app.finance.services.sepay_connection_service import SepayConnectionService
from app.system.models.currency import Currency

WEBHOOK_URL = "/api/v1/finance/sepay/webhook/{public_id}"
# Fake Vietcombank USD (mua chuyển khoản); 26–27/12/2026 là cuối tuần, không có số.
FAKE_RATES = {date(2026, 12, 15): Decimal(25600), date(2026, 12, 25): Decimal(25650)}


def currency(code: str) -> Currency:
    """Lấy tiền tệ seed thay vì tạo trùng trong từng test.

    Args:
        code: Mã ISO của tiền tệ đã seed (VND/USD).

    Returns:
        Tiền tệ tương ứng trong DB test.

    Raises:
        Currency.DoesNotExist: Fixture chưa seed tiền tệ được yêu cầu.
    """
    return Currency.objects.get(code=code)


def make_connection(owner: Any) -> SepayConnection:
    """Tạo kết nối SePay giả đang bật, không gọi dịch vụ bên ngoài.

    Args:
        owner: Người sở hữu kết nối trong DB test.

    Returns:
        Kết nối với token giả đã mã hóa bằng SecretCipher.
    """
    from app.core.security.secret_cipher import SecretCipher
    from app.finance.constants.finance_defaults import SEPAY_TOKEN_PURPOSE

    return SepayConnection.objects.create(
        owner=owner,
        api_token_encrypted=SecretCipher().encrypt(SEPAY_TOKEN_PURPOSE, "test-token"),
        token_last4="oken",
    )


def make_platform(
    owner: Any,
    code: str,
    name: str,
    currency_code: str = "VND",
    rates: tuple[tuple[date, bool, str], ...] = (),
    pattern: str | None = None,
    color: str = "",
) -> Platform:
    """Dựng nền tảng dùng chung, kèm lịch sử thuế và quy tắc khi test yêu cầu.

    Args:
        owner: Người tạo ban đầu của nền tảng/quy tắc.
        code: Mã nền tảng duy nhất trong fixture.
        name: Tên hiển thị.
        currency_code: Tiền tệ seed, mặc định VND.
        rates: Các bộ ngày hiệu lực, cờ khấu trừ, phần trăm thuế dạng chuỗi.
        pattern: Regex tùy chọn để dựng quy tắc cùng nền tảng.
        color: Màu biểu đồ, mặc định chuỗi rỗng.

    Returns:
        Nền tảng đã ghi vào DB test cùng các bản ghi phụ thuộc.
    """
    platform = Platform.objects.create(
        owner=owner, code=code, name=name, color=color, default_currency=currency(currency_code)
    )
    for effective_from, withheld, rate in rates:
        PlatformTaxRate.objects.create(
            platform=platform, effective_from=effective_from, tax_withheld=withheld, rate=Decimal(rate)
        )
    if pattern:
        ClassificationRule.objects.create(
            owner=owner, name=f"Nhận diện {name}", platform=platform, pattern=pattern
        )
    return platform


def payload(sepay_id: int, when: str, content: str, amount: Any, **extra: Any) -> dict[str, Any]:
    """Dựng payload webhook giả theo tên trường SePay, thời điểm ở giờ Việt Nam.

    Args:
        sepay_id: ID giao dịch giả.
        when: Chuỗi thời điểm nhận giao dịch.
        content: Nội dung dùng cho nhận diện và mô tả.
        amount: Số tiền test, có thể truyền dạng sai để kiểm từ chối.
        **extra: Các trường thay thế/bổ sung cho ca kiểm cụ thể.

    Returns:
        Dict payload thuần dữ liệu, không gửi request.
    """
    body = {
        "id": sepay_id,
        "gateway": "Vietcombank",
        "transactionDate": when,
        "accountNumber": "0123456789",
        "code": None,
        "content": content,
        "transferType": "in",
        "transferAmount": amount,
        "accumulated": 50000000,
        "subAccount": None,
        "referenceCode": f"FT{sepay_id}",
        "description": content,
    }
    body.update(extra)
    return body


def signed_post(
    client: Any,
    connection: SepayConnection,
    body: dict[str, Any],
    *,
    secret: str | None = None,
    public_id: Any = None,
) -> Any:
    """Gửi webhook ký HMAC-SHA256 qua client Django, không gọi API SePay thật.

    Args:
        client: APIClient của test; None để helper tạo client mới trước khi đăng nhập.
        connection: Kết nối giả dùng lấy secret và public_id mặc định.
        body: Payload cần mã hóa JSON và ký.
        secret: Khóa ghi đè cho ca kiểm chữ ký sai, mặc định dẫn xuất từ kết nối.
        public_id: ID endpoint ghi đè, mặc định lấy từ kết nối.

    Returns:
        Response của endpoint webhook trong DB test.
    """
    raw = json.dumps(body).encode()
    timestamp = str(int(time.time()))
    key = secret if secret is not None else SepayConnectionService().secret_for(connection)
    signature = "sha256=" + hmac.new(key.encode(), f"{timestamp}.".encode() + raw, hashlib.sha256).hexdigest()
    return client.post(
        WEBHOOK_URL.format(public_id=public_id or connection.public_id),
        data=raw,
        content_type="application/json",
        HTTP_X_SEPAY_SIGNATURE=signature,
        HTTP_X_SEPAY_TIMESTAMP=timestamp,
    )
