"""Mẫu Excel dùng được ngay: số/ngày thật, cột vừa nội dung, đóng băng và khổ in."""

from io import BytesIO
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.page import PageMargins

MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
HEADERS = (
    "Ngày nhận",
    "Chủ sở hữu",
    "Nền tảng",
    "Nội dung",
    "Tiền tệ",
    "Số gốc",
    "Thực nhận (VNĐ)",
    "Thuế khấu trừ (VNĐ)",
    "Trạng thái thuế",
    "Mã tham chiếu",
)


class ReportXlsxService:
    """Ba sheet tách tổng quan, tháng và giao dịch; không công thức từ dữ liệu người dùng."""

    def render(self, snapshot: dict[str, Any]) -> tuple[bytes, str]:
        """Mọi chuỗi ghi dạng text để chống formula injection.

        Args:
            snapshot: Dữ liệu chụp tại thời điểm đọc để so sánh hoặc xuất báo cáo.

        Returns:
            Tuple theo thứ tự (stream.getvalue(), MIME).
        """
        book = Workbook()
        del book[book.sheetnames[0]]
        summary = book.create_sheet("Tổng quan")
        summary.append([snapshot["title"]])
        summary.append(["Xuất lúc", snapshot["generated"]])
        summary.append(["Bộ lọc", snapshot["filters"]])
        summary.append(["Chỉ tiêu", "Giá trị"])
        for label, value in (
            ("Số giao dịch", snapshot["count"]),
            ("Đã rõ số tiền", snapshot["known_count"]),
            ("Tổng thực nhận (VNĐ)", snapshot["totals"]["total"]),
            ("Đã khấu trừ (VNĐ)", snapshot["totals"]["withheld"]),
            ("Chưa khấu trừ (VNĐ)", snapshot["totals"]["not_withheld"]),
            ("Thuế bị khấu trừ (VNĐ)", snapshot["totals"]["tax"]),
        ):
            summary.append([label, value])
        summary.append(
            [
                "Ghi chú",
                "Chỉ cộng giao dịch đã rõ số tiền. Ô trống không có nghĩa là 0. Không tính thuế phải nộp.",
            ]
        )
        monthly = book.create_sheet("Theo tháng")
        monthly.append([snapshot["title"]])
        monthly.append(
            [
                "Tháng",
                "Số giao dịch",
                "Thực nhận (VNĐ)",
                "Đã khấu trừ (VNĐ)",
                "Chưa khấu trừ (VNĐ)",
                "Thuế (VNĐ)",
            ]
        )
        for row in snapshot["months"]:
            monthly.append(
                [row[key] for key in ("month", "count", "total", "withheld", "not_withheld", "tax")]
            )
        detail = book.create_sheet("Giao dịch")
        detail.append([snapshot["title"]])
        detail.append(list(HEADERS))
        for row in snapshot["details"]:
            detail.append(list(row))
        for sheet, header, widths in (
            (summary, 4, (34, 85)),
            (monthly, 2, (12, 18, 24, 24, 24, 24)),
            (detail, 2, (15, 32, 24, 55, 12, 22, 24, 24, 26, 28)),
        ):
            sheet.sheet_view.showGridLines = False
            sheet.freeze_panes = f"A{header + 1}"
            sheet.auto_filter.ref = f"A{header}:{get_column_letter(len(widths))}{sheet.max_row}"
            sheet.print_title_rows = f"1:{header}"
            sheet.page_setup.orientation = "landscape"
            sheet.page_setup.paperSize = sheet.PAPERSIZE_A4
            sheet.page_setup.fitToWidth = 1
            sheet.page_setup.fitToHeight = 0
            sheet.sheet_properties.pageSetUpPr.fitToPage = True
            sheet.page_margins = PageMargins(left=0.25, right=0.25, top=0.4, bottom=0.4)
            sheet.oddFooter.center.text = "Trang &P / &N"
            sheet.oddFooter.right.text = "ToanNX"
            for index, width in enumerate(widths, 1):
                sheet.column_dimensions[get_column_letter(index)].width = width
            for cells in sheet:
                for cell in cells:
                    if isinstance(cell.value, str):
                        cell.data_type = "s"
                    cell.font = Font(name="Calibri", size=11)
                    cell.alignment = Alignment(vertical="top", wrap_text=True)
                    if cell.row == header:
                        cell.fill = PatternFill("solid", fgColor="16324F")
                        cell.font = Font(name="Calibri", size=11, color="FFFFFF", bold=True)
                    elif cell.row > header and cell.row % 2:
                        cell.fill = PatternFill("solid", fgColor="F0F4F8")
                    if cell.is_date:
                        cell.number_format = "dd/mm/yyyy"
                    elif cell.data_type == "n":
                        cell.number_format = "#,##0.####" if sheet == detail and cell.column == 6 else "#,##0"
            sheet["A1"].font = Font(name="Calibri", size=16, bold=True, color="16324F")
            sheet.row_dimensions[1].height = 32
            sheet.print_options.horizontalCentered = True
            sheet.print_area = sheet.dimensions
        stream = BytesIO()
        book.save(stream)
        return stream.getvalue(), MIME
