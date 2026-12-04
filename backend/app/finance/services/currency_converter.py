"""Quy đổi số gốc sang VNĐ (thuần, không gọi DB/HTTP).

- `to_vnd`: N = làm_tròn(A × R) tới đồng, ROUND_HALF_UP.
- `implied_rate`: R = làm_tròn(N / A, 6) — tiền đã về VNĐ, người dùng ghi thêm số ngoại tệ gốc (N giữ nguyên).
"""

from decimal import ROUND_HALF_UP, Decimal

VND_STEP = Decimal(1)
RATE_STEP = Decimal("0.000001")


class CurrencyConverter:
    """Mọi phép tính bằng Decimal."""

    def round_original(self, value: Decimal, decimal_places: int) -> Decimal:
        """Làm tròn số gốc theo số lẻ của tiền tệ bằng HALF_UP.

        Args:
            value: Số tiền gốc cần làm tròn.
            decimal_places: Số chữ số thập phân của tiền tệ.

        Returns:
            Decimal đã làm tròn, có thể bằng 0 khi số đầu vào rất nhỏ.
        """
        return value.quantize(Decimal(1).scaleb(-decimal_places), rounding=ROUND_HALF_UP)

    def to_vnd(self, original_amount: Decimal, rate: Decimal) -> Decimal:
        """Quy đổi tiền gốc sang VNĐ, làm tròn HALF_UP tới đồng.

        Args:
            original_amount: Số tiền theo tiền tệ gốc.
            rate: Số VNĐ trên một đơn vị tiền gốc.

        Returns:
            VNĐ thực nhận đã làm tròn.
        """
        return (original_amount * rate).quantize(VND_STEP, rounding=ROUND_HALF_UP)

    def implied_rate(self, amount_vnd: Decimal, original_amount: Decimal) -> Decimal:
        """Suy ra tỷ giá từ số VNĐ ngân hàng đã trả.

        Args:
            amount_vnd: VNĐ thực nhận.
            original_amount: Tiền gốc khác 0, đã làm tròn theo tiền tệ.

        Returns:
            Tỷ giá làm tròn HALF_UP tới sáu chữ số thập phân.

        Raises:
            ArithmeticError: Tiền gốc bằng 0 hoặc vượt độ chính xác Decimal.
        """
        return (amount_vnd / original_amount).quantize(RATE_STEP, rounding=ROUND_HALF_UP)
