"""Định dạng tiền cho nội dung thông báo (tiếng Việt: dấu chấm phân cách nghìn)."""

from decimal import Decimal


def format_money(value: Decimal | None, symbol: str = "₫", decimals: int = 0) -> str:
    """`9200000` → `9.200.000 ₫`; `1250.5, "$", 2` → `1.250,50 $`.

    Args:
        value: Giá trị trường hoặc biểu thức cần kiểm tra và chuyển đổi.
        symbol: Ký hiệu tiền tệ cần định dạng. Mặc định '₫'.
        decimals: Số chữ số thập phân cần hiển thị. Mặc định 0.

    Returns:
        Chuỗi số tiền có phân cách Việt Nam, số chữ số thập phân đã chọn và ký hiệu tiền tệ.
    """
    if value is None:
        return "?"
    text = f"{value:,.{decimals}f}".replace(",", "_").replace(".", ",").replace("_", ".")
    return f"{text} {symbol}"
