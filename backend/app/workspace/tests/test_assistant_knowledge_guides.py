"""Kiểm tri thức nghiệp vụ chi tiết có thể được truy hồi vào prompt thực tế."""

import pytest

from app.workspace.services.assistant_knowledge_service import KNOWLEDGE_DIR, AssistantKnowledgeService

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize(
    ("query", "source", "fact"),
    [
        (
            "pgvector embedding có tự huấn luyện lại trọng số mô hình từ chat không",
            "00-pham-vi-tro-ly.md",
            "không tự huấn luyện",
        ),
        (
            "ngày âm khác ngày đến hạn dương lunar_day lunar_month lunar_year",
            "nhac-viec.md",
            'calendar_type="LUNAR"',
        ),
        (
            "tuần này khác 7 ngày gần nhất báo cáo thu nhập",
            "tai-chinh-thu-nhap.md",
            "không mặc nhiên là tuần lịch",
        ),
        (
            "dừng nhắc gia hạn khác tắt tự gia hạn nhà cung cấp",
            "dich-vu-dinh-ky.md",
            "không hủy thuê bao",
        ),
        (
            "hạn bảo hành linh kiện khác hạn trả máy sửa chữa",
            "thiet-bi-bao-hanh.md",
            "Hạn trả máy",
        ),
        (
            "đổi mật khẩu lưu trong két sắt có đổi mật khẩu Gmail thực tế không",
            "ket-sat.md",
            "không đổi mật khẩu thực tế",
        ),
        (
            "tạm tắt link rút gọn khác hết hạn và xóa",
            "link-rut-gon.md",
            "không dùng",
        ),
        (
            "QR chuyển khoản ngân hàng khác QR văn bản số tài khoản",
            "ma-qr-trang-ca-nhan.md",
            "Không đổi yêu cầu",
        ),
        (
            "thống kê theo số ngày có đổi mọi số đếm thành phát sinh tháng không",
            "ho-so-lich-thong-ke.md",
            "số đếm hiện có",
        ),
        (
            "đổi tên file không chuyển đổi định dạng PDF sang XLSX",
            "hoa-don-file-ung-ho.md",
            "không chuyển đổi định dạng",
        ),
        (
            "góp ý đã xử lý RESOLVED có nghĩa đã sửa lỗi website chưa",
            "gop-y-mau-email.md",
            "Không tự coi",
        ),
        (
            "Telegram chat riêng khác nhóm nhận thông báo liên kết thành viên",
            "lenh-nhanh-telegram.md",
            "không tự liên kết mọi thành viên",
        ),
        (
            "sửa một trường bỏ trống null danh sách thay thế chưa biết",
            "thao-tac-chung.md",
            "Chỉ gửi field",
        ),
        (
            "AI soạn nội dung có tự lưu công khai trang khi mới xem trước không",
            "tiptap-ai-editor.md",
            "Công khai là thao tác trạng thái riêng",
        ),
        (
            "đổi slug và đổi đường dẫn giữa không phải tạo trang mới",
            "trang-ca-nhan-duong-dan-giua.md",
            "giữ nội dung và định danh trang",
        ),
        (
            "Tôi chỉ đổi tên hợp đồng.pdf sang hợp đồng.xlsx thì đã thành file Excel chưa?",
            "hoa-don-file-ung-ho.md",
            "không chuyển đổi định dạng",
        ),
        (
            "Tắt auto renew Netflix ở đây thì có hủy thuê bao ở nhà cung cấp không?",
            "dich-vu-dinh-ky.md",
            "không hủy thuê bao",
        ),
        (
            "Đánh dấu RESOLVED góp ý rồi thì đã trả lời khách luôn chưa?",
            "gop-y-mau-email.md",
            "đã trả lời khách",
        ),
        (
            "Thêm nhóm nhận tin Telegram thì mọi thành viên dùng chung tài khoản của tôi à?",
            "lenh-nhanh-telegram.md",
            "không tự liên kết mọi thành viên",
        ),
        (
            "cung ong noi ngay 24/2 am lich Viet Nam, 2027 la nam am",
            "nhac-viec.md",
            'calendar_type="LUNAR"',
        ),
        (
            "AI editor viết báo cáo tháng 1 thì nguồn thu nhập tham khảo lấy kỳ nào, "
            "có phải đúng tháng 1 không",
            "tiptap-ai-editor.md",
            "không làm cửa sổ thu nhập 30 ngày",
        ),
        (
            "đổi nền tảng Shopee trong trang sản phẩm có đổi nền tảng thu nhập và phân loại giao dịch không",
            "trang-ca-nhan-duong-dan-giua.md",
            "không sửa nền tảng thu nhập",
        ),
        (
            "hóa đơn attachment_ids là thêm nối file hay thay thế toàn bộ file chứng từ",
            "hoa-don-file-ung-ho.md",
            "không phải",
        ),
    ],
)
def test_detailed_guidance_reaches_prompt(query: str, source: str, fact: str) -> None:
    """Hướng dẫn của từng nhóm phải tìm được và còn thông tin quyết định trong prompt.

    Args:
        query: Câu hỏi nghiệp vụ cần trợ lý giải thích đúng.
        source: Tài liệu đã đối chiếu với contract của chức năng.
        fact: Thông tin quyết định phải xuất hiện sau khi giới hạn ngữ cảnh.
    """
    service = AssistantKnowledgeService()
    service.sync(embed=False)
    results = service.search(query, use_vector=False)
    assert source in {row["source"] for row in results}, results
    assert fact in service.prompt_block(query, use_vector=False)


def test_markdown_sections_have_unique_persistent_identities() -> None:
    """Không để heading trùng hoặc quá dài làm ghi đè/mất hướng dẫn khi đồng bộ DB."""
    service = AssistantKnowledgeService()
    rows = [row for row in service.load_sources() if row["source"].endswith(".md")]
    keys = [(row["source"], row["heading"]) for row in rows]
    assert len(keys) == len(set(keys))
    assert {row["source"] for row in rows} == {path.name for path in KNOWLEDGE_DIR.glob("*.md")}
    assert all(row["heading"] and row["content"] for row in rows)
