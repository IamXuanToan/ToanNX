"""Mẫu Word A4 ngang, tiêu đề lặp, số trang và font tiếng Việt."""

from decimal import Decimal
from io import BytesIO
from typing import Any

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def _number(value: Any) -> str:
    """Định dạng số theo dấu phân cách Việt Nam và bỏ số 0 thập phân dư.

    Args:
        value: Giá trị trường hoặc biểu thức cần kiểm tra và chuyển đổi.

    Returns:
        Chuỗi dùng dấu chấm phân cách nghìn, dấu phẩy thập phân và bỏ số 0 cuối; None trả chuỗi rỗng.
    """
    if value is None:
        return ""
    whole, _, fraction = f"{Decimal(str(value)):,.4f}".partition(".")
    fraction = fraction.rstrip("0")
    return whole.replace(",", ".") + (f",{fraction}" if fraction else "")


class ReportDocxService:
    """Định dạng sẵn để mở bằng Word/LibreOffice; không chèn hyperlink ngoài."""

    def render(self, snapshot: dict[str, Any]) -> tuple[bytes, str]:
        """Tổng hợp và chi tiết cùng snapshot, đầu bảng lặp trên trang tiếp theo.

        Args:
            snapshot: Dữ liệu chụp tại thời điểm đọc để so sánh hoặc xuất báo cáo.

        Returns:
            Tuple theo thứ tự (stream.getvalue(), MIME).
        """
        document = Document()
        section = document.sections[0]
        section.orientation = WD_ORIENT.LANDSCAPE
        section.page_width, section.page_height = Cm(29.7), Cm(21)
        section.top_margin = section.bottom_margin = Cm(1.5)
        section.left_margin = section.right_margin = Cm(1.4)
        normal = document.styles["Normal"]
        normal.font.name = "Calibri"
        normal.font.size = Pt(10)
        normal.paragraph_format.space_after = Pt(4)
        section.header.paragraphs[0].text = "ToanNX · Báo cáo tài chính cá nhân"
        footer = section.footer.paragraphs[0]
        footer.text = "Trang "
        field = OxmlElement("w:fldSimple")
        field.set(qn("w:instr"), "PAGE")
        footer._p.append(field)
        document.add_heading(snapshot["title"], 0)
        document.add_paragraph(f"Xuất lúc: {snapshot['generated']}")
        document.add_paragraph(f"Bộ lọc: {snapshot['filters']}")
        document.add_heading("Tổng quan", 1)
        totals = snapshot["totals"]
        self._table(
            document,
            (
                "Số giao dịch",
                "Đã rõ số tiền",
                "Thực nhận (VNĐ)",
                "Đã khấu trừ",
                "Chưa khấu trừ",
                "Thuế khấu trừ",
            ),
            [
                (
                    snapshot["count"],
                    snapshot["known_count"],
                    _number(totals["total"]),
                    _number(totals["withheld"]),
                    _number(totals["not_withheld"]),
                    _number(totals["tax"]),
                )
            ],
        )
        document.add_paragraph(
            "Chỉ cộng giao dịch đã rõ số tiền. Ô trống không có nghĩa là 0. Báo cáo không tính thuế phải nộp."
        )
        document.add_heading("Theo tháng (VNĐ)", 1)
        self._table(
            document,
            ("Tháng", "Số giao dịch", "Thực nhận", "Đã khấu trừ", "Chưa khấu trừ", "Thuế"),
            [
                (
                    row["month"],
                    row["count"],
                    *(_number(row[key]) for key in ("total", "withheld", "not_withheld", "tax")),
                )
                for row in snapshot["months"]
            ],
        )
        document.add_page_break()
        document.add_heading("Chi tiết giao dịch", 1)
        detail = [
            (
                row[0].strftime("%d/%m/%Y"),
                row[1],
                row[2],
                row[3],
                f"{_number(row[5])} {row[4]}" if row[5] is not None else "",
                _number(row[6]),
                _number(row[7]),
                row[8],
            )
            for row in snapshot["details"]
        ]
        self._table(
            document,
            (
                "Ngày nhận",
                "Chủ sở hữu",
                "Nền tảng",
                "Nội dung",
                "Số gốc",
                "Thực nhận VNĐ",
                "Thuế VNĐ",
                "Trạng thái thuế",
            ),
            detail,
        )
        if not detail:
            document.add_paragraph("Không có giao dịch trong bộ lọc này.")
        stream = BytesIO()
        document.save(stream)
        return stream.getvalue(), MIME

    def _table(self, document: Any, headers: tuple[str, ...], rows: list[Any]) -> None:
        """Thêm bảng báo cáo vào tài liệu Word, đặt kiểu và chiều rộng cột.

        Args:
            document: Tài liệu hoặc cây nội dung đang được dựng.
            headers: Các tiêu đề cột hoặc header request theo thứ tự caller cung cấp.
            rows: Các dòng dữ liệu nguồn cần xử lý theo lô.
        """
        table = document.add_table(rows=1, cols=len(headers))
        table.style = "Light Shading Accent 1"
        table.autofit = False
        if len(headers) == 8:
            for column, width in zip(table.columns, (2.2, 3.2, 3.2, 6.8, 2.9, 2.8, 2.6, 3.1), strict=True):
                column.width = Cm(width)
            for cell, column in zip(table.rows[0].cells, table.columns, strict=True):
                cell.width = column.width
        repeat = OxmlElement("w:tblHeader")
        table.rows[0]._tr.get_or_add_trPr().append(repeat)
        for cell, label in zip(table.rows[0].cells, headers, strict=True):
            cell.text = label
            for run in cell.paragraphs[0].runs:
                run.bold = True
                run.font.color.rgb = RGBColor.from_string("16324F")
        for values in rows:
            row = table.add_row()
            row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
            for cell, value in zip(row.cells, values, strict=True):
                cell.text = str(value) if value is not None else ""
