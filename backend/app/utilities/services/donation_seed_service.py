"""Service tạo dữ liệu mẫu (seed data) cho nghiệp vụ Quyên góp SePay (Donation).

Chỉ chạy khi DEBUG=True trên môi trường local/staging.
Tạo các giao dịch quyên góp mẫu phong phú:
- Đầy đủ các bậc vinh danh (Kim Cương, Vàng, Bạc, Đồng, Thường)
- Đầy đủ các món quà quy đổi (mì tôm, ly cafe, bữa sáng, cuốn sách, nồi lẩu, món quà đặc biệt)
- Danh xưng tri ân xoay vòng, hóm hỉnh
- Đồng hồ đếm ngược Bảng Vinh danh còn hạn và đã hết hạn
- Các trường hợp vi phạm từ ngữ (kiểm duyệt) và chủ trang ẩn
- Thời gian rải rác từ hôm nay đến 45 ngày trước để kiểm thử trọn vẹn bộ lọc.
"""

from datetime import timedelta
from typing import Any

from django.db import transaction
from django.utils import timezone

from app.system.services.user_service import UserService
from app.system.utils.frontend_url import get_frontend_origin
from app.utilities.models.donation_transaction import DonationTransaction
from app.utilities.models.page import Page
from app.utilities.repositories.donation_transaction_repository import (
    DonationTransactionRepository,
)
from app.utilities.repositories.page_repository import PageRepository
from app.utilities.services.donation_transaction_service import DonationTransactionService
from app.utilities.services.page_seed_service import PageSeedService


class DonationSeedService:
    """Tạo dữ liệu giao dịch quyên góp mẫu phục vụ kiểm thử và trải nghiệm người dùng."""

    def __init__(
        self,
        user_service: UserService | None = None,
        donation_repository: DonationTransactionRepository | None = None,
        donation_transaction_service: DonationTransactionService | None = None,
    ) -> None:
        """Khởi tạo service tài khoản, đồng bộ thu nhập và repository quyên góp.

        Args:
            user_service: Service tra chủ trang, mặc định service hệ thống.
            donation_repository: Repository giao dịch mẫu, mặc định tạo mới.
            donation_transaction_service: Service đồng bộ giao dịch sang thu nhập, mặc định tạo mới.
        """
        self.user_service = user_service or UserService()
        self.page_repository = PageRepository()
        self.donation_repository = donation_repository or DonationTransactionRepository()
        self.donation_transaction_service = donation_transaction_service or DonationTransactionService()
        self.page_seed_service = PageSeedService()

    @transaction.atomic
    def seed_sample_donations(self, email: str) -> list[str]:
        """Tạo danh sách giao dịch quyên góp mẫu phong phú.

        Args:
            email: Email chủ trang nhận tiền.

        Returns:
            Danh sách thông báo kết quả.

        Raises:
            ValueError: Không tìm thấy tài khoản hoặc không tạo được trang Donate mẫu.
        """
        user = self.user_service.find_by_identifier(email.strip().lower())
        if not user:
            raise ValueError(f"Không tìm thấy người dùng có email: {email}. Hãy chạy `seed_local` trước.")

        # Tìm hoặc tạo trang Donate
        page = self.page_repository.find_one(owner=user, page_type=Page.PageType.DONATION)
        if not page:
            self.page_seed_service.seed_sample_pages(email)
            page = self.page_repository.find_one(owner=user, page_type=Page.PageType.DONATION)
            if not page:
                raise ValueError("Không thể tạo trang Donate tự động.")

        now = timezone.now()

        # Dữ liệu 25 giao dịch quyên góp mẫu chân thực và đa dạng
        sample_transactions: list[dict[str, Any]] = [
            # 1. Bảng Kim Cương (>= 1.000.000 đ)
            {
                "sepay_id": "SP90001",
                "amount": 1000000,
                "donor_title": "Soái ca hào phóng",
                "message": (
                    "Ủng hộ tác giả duy trì máy chủ và phát triển thêm nhiều dự án mã nguồn mở "
                    "hữu ích cho cộng đồng!"
                ),
                "original_content": "donate 1tr ung ho du an toannx phat trien ma nguon mo",
                "gift_type": DonationTransaction.GiftType.SPECIAL,
                "gift_label": "Món quà đặc biệt",
                "tier": DonationTransaction.Tier.DIAMOND,
                "tier_expires_at": now + timedelta(days=28, hours=5),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(hours=2),
            },
            # 2. Bảng Vàng (>= 500.000 đ)
            {
                "sepay_id": "SP90002",
                "amount": 500000,
                "donor_title": "Nàng thơ xinh đẹp",
                "message": "Cảm ơn Toàn NX vì các bài viết chia sẻ kiến trúc hệ thống rất hay và dễ hiểu!",
                "original_content": "donate 500k cam on toannx chia se kien truc he thong",
                "gift_type": DonationTransaction.GiftType.SPECIAL,
                "gift_label": "Món quà đặc biệt",
                "tier": DonationTransaction.Tier.GOLD,
                "tier_expires_at": now + timedelta(days=13, hours=18),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(hours=5),
            },
            {
                "sepay_id": "SP90003",
                "amount": 500000,
                "donor_title": "Bạn đẹp zai tốt bụng",
                "message": (
                    "Gửi tặng bạn một tháng chi phí VPS Cloudflare & Neon nhé, tiếp tục phát huy nha bro!"
                ),
                "original_content": "toannx donate chi phi server vps neon",
                "gift_type": DonationTransaction.GiftType.SPECIAL,
                "gift_label": "Món quà đặc biệt",
                "tier": DonationTransaction.Tier.GOLD,
                "tier_expires_at": now + timedelta(days=6, hours=10),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=1, hours=2),
            },
            # 3. Bảng Bạc (>= 200.000 đ)
            {
                "sepay_id": "SP90004",
                "amount": 200000,
                "donor_title": "Anh chị em đẹp zai xinh gái",
                "message": "Mời Toàn và anh em cộng sự một bữa lẩu ấm cúng cuối tuần tiếp thêm năng lượng!",
                "original_content": "donate 200k moi toan nx bua lau cuoi tuan",
                "gift_type": DonationTransaction.GiftType.HOTPOT,
                "gift_label": "Nồi lẩu ấm cúng",
                "tier": DonationTransaction.Tier.SILVER,
                "tier_expires_at": now + timedelta(days=5, hours=4),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=2, hours=3),
            },
            {
                "sepay_id": "SP90005",
                "amount": 200000,
                "donor_title": "Xinh gái đẹp trai",
                "message": "Sản phẩm giao diện làm rất chỉn chu, mượt mà và đẹp mắt. Xứng đáng 10 điểm!",
                "original_content": "ung ho toannx giao dien dep qua",
                "gift_type": DonationTransaction.GiftType.HOTPOT,
                "gift_label": "Nồi lẩu ấm cúng",
                "tier": DonationTransaction.Tier.SILVER,
                "tier_expires_at": now + timedelta(days=4, hours=12),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=3, hours=6),
            },
            # 4. Bảng Đồng (>= 100.000 đ)
            {
                "sepay_id": "SP90006",
                "amount": 100000,
                "donor_title": "Người hâm mộ bí ẩn",
                "message": "Tặng bạn cuốn sách hay để nghiên cứu thêm công nghệ mới nhé!",
                "original_content": "donate 100k mua sach cong nghe toannx",
                "gift_type": DonationTransaction.GiftType.BOOK,
                "gift_label": "Cuốn sách công nghệ",
                "tier": DonationTransaction.Tier.BRONZE,
                "tier_expires_at": now + timedelta(days=6, hours=20),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(hours=8),
            },
            {
                "sepay_id": "SP90007",
                "amount": 100000,
                "donor_title": "Bạn dev ẩn danh",
                "message": "Code sạch và kiến trúc chuẩn chỉ, học hỏi được rất nhiều từ repo của bạn.",
                "original_content": "donate toannx cam on source code dep",
                "gift_type": DonationTransaction.GiftType.BOOK,
                "gift_label": "Cuốn sách công nghệ",
                "tier": DonationTransaction.Tier.BRONZE,
                "tier_expires_at": now + timedelta(days=3, hours=2),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=4, hours=1),
            },
            {
                "sepay_id": "SP90008",
                "amount": 100000,
                "donor_title": "Đồng nghiệp phương xa",
                "message": "Ủng hộ người anh em một cuốn sách hay, chúc dự án ngày càng phát triển!",
                "original_content": "chuc du an toannx thanh cong",
                "gift_type": DonationTransaction.GiftType.BOOK,
                "gift_label": "Cuốn sách công nghệ",
                "tier": DonationTransaction.Tier.BRONZE,
                "tier_expires_at": now + timedelta(hours=14),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=6, hours=10),
            },
            # Bảng Đồng đã hết hạn vinh danh (để kiểm tra đồng hồ đếm ngược và bộ lọc quá hạn)
            {
                "sepay_id": "SP90009",
                "amount": 100000,
                "donor_title": "Tri kỷ công nghệ",
                "message": "Đã theo dõi các bài viết của bạn từ lâu, rất ngưỡng mộ!",
                "original_content": "donate toannx tri ky cong nghe",
                "gift_type": DonationTransaction.GiftType.BOOK,
                "gift_label": "Cuốn sách công nghệ",
                "tier": DonationTransaction.Tier.BRONZE,
                "tier_expires_at": now - timedelta(days=5),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=12),
            },
            # 5. Các khoản 50.000 đ (Bữa sáng)
            {
                "sepay_id": "SP90010",
                "amount": 50000,
                "donor_title": "Anh chị em đẹp zai xinh gái",
                "message": "Mời bạn bữa sáng xôi thịt no nê để code hăng say nha!",
                "original_content": "donate 50k moi toannx bua sang",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(minutes=45),
            },
            {
                "sepay_id": "SP90011",
                "amount": 50000,
                "donor_title": "Xinh gái đẹp trai",
                "message": "Cảm ơn Toàn đã hỗ trợ mình fix bug đêm qua rất nhiệt tình!",
                "original_content": "cam on toannx fix bug giup minh",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=2, hours=15),
            },
            {
                "sepay_id": "SP90012",
                "amount": 50000,
                "donor_title": "Bạn đẹp zai tốt bụng",
                "message": "Website load cực nhanh và mượt mà, ấn tượng thật sự!",
                "original_content": "donate toannx web nhanh qua",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=5, hours=8),
            },
            # 6. Các khoản 30.000 đ (Ly cà phê)
            {
                "sepay_id": "SP90013",
                "amount": 30000,
                "donor_title": "Soái ca hào phóng",
                "message": "Gửi bạn một ly cà phê muối thơm lừng buổi sáng nhé ☕",
                "original_content": "donate 30k moi toan ly cafe muoi",
                "gift_type": DonationTransaction.GiftType.COFFEE,
                "gift_label": "Ly cà phê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(hours=1),
            },
            {
                "sepay_id": "SP90014",
                "amount": 30000,
                "donor_title": "Nàng thơ xinh đẹp",
                "message": "Một ly trà đào cam sả thanh mát gửi tặng bạn!",
                "original_content": "donate tra dao cam sa toannx",
                "gift_type": DonationTransaction.GiftType.COFFEE,
                "gift_label": "Ly cà phê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=1, hours=8),
            },
            {
                "sepay_id": "SP90015",
                "amount": 30000,
                "donor_title": "Người hâm mộ bí ẩn",
                "message": "Cafe sáng tràn đầy năng lượng nha bạn mình ơi!",
                "original_content": "cafe sang toan nx",
                "gift_type": DonationTransaction.GiftType.COFFEE,
                "gift_label": "Ly cà phê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=18),
            },
            # 7. Các khoản 20.000 đ (Gói mì tôm)
            {
                "sepay_id": "SP90016",
                "amount": 20000,
                "donor_title": "Anh chị em đẹp zai xinh gái",
                "message": "Gói mì tôm ăn đêm kèm xúc xích cho anh em cú đêm cày code 🍜",
                "original_content": "donate 20k goi mi tom an dem toannx",
                "gift_type": DonationTransaction.GiftType.NOODLE,
                "gift_label": "Gói mì tôm",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(hours=3),
            },
            {
                "sepay_id": "SP90017",
                "amount": 20000,
                "donor_title": "Xinh gái đẹp trai",
                "message": "Gửi chút tình cảm của sinh viên nghèo ủng hộ anh!",
                "original_content": "sinh vien ung ho toan nx",
                "gift_type": DonationTransaction.GiftType.NOODLE,
                "gift_label": "Gói mì tôm",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=22),
            },
            # 8. Trường hợp VI PHẠM TỪ NGỮ (Hệ thống kiểm duyệt - is_censored = True)
            # Memo có từ chửi tục/teencode: tự động ẩn lời nhắn công khai, hiện cảnh báo đỏ trên Dashboard
            {
                "sepay_id": "SP90018",
                "amount": 50000,
                "donor_title": "Bạn đẹp zai tốt bụng",
                "message": "❤️ Cảm ơn bạn rất nhiều vì đã ủng hộ!",
                "original_content": "donate 50k dkm web nay dinh chop vl toan oi",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": True,
                "received_at": now - timedelta(days=1, hours=5),
            },
            {
                "sepay_id": "SP90019",
                "amount": 100000,
                "donor_title": "Soái ca hào phóng",
                "message": "❤️ Cảm ơn bạn rất nhiều vì đã ủng hộ!",
                "original_content": "toannx ung ho 100k vcl qua dinh",
                "gift_type": DonationTransaction.GiftType.BOOK,
                "gift_label": "Cuốn sách công nghệ",
                "tier": DonationTransaction.Tier.BRONZE,
                "tier_expires_at": now + timedelta(days=4),
                "is_hidden": False,
                "is_censored": True,
                "received_at": now - timedelta(days=3),
            },
            # 9. Trường hợp CHỦ TRANG ẨN (is_hidden = True)
            # Người dùng chủ động bấm icon mắt gạch chéo để ẩn comment này
            {
                "sepay_id": "SP90020",
                "amount": 50000,
                "donor_title": "Nàng thơ xinh đẹp",
                "message": "Bình luận này chứa thông tin số điện thoại cá nhân nên chủ trang đã ẩn.",
                "original_content": "donate 50k so dien thoai 0988776655",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": True,
                "is_censored": False,
                "received_at": now - timedelta(days=4),
            },
            # 10. Các khoản thời gian xa hơn (35-45 ngày trước để kiểm thử bộ lọc Tùy chọn)
            {
                "sepay_id": "SP90021",
                "amount": 500000,
                "donor_title": "Người hâm mộ bí ẩn",
                "message": "Ủng hộ dự án từ những ngày đầu tiên ra mắt, chúc mừng Toàn NX!",
                "original_content": "donate toannx thang truoc",
                "gift_type": DonationTransaction.GiftType.SPECIAL,
                "gift_label": "Món quà đặc biệt",
                "tier": DonationTransaction.Tier.GOLD,
                "tier_expires_at": now - timedelta(days=15),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=38),
            },
            {
                "sepay_id": "SP90022",
                "amount": 200000,
                "donor_title": "Bạn đẹp zai tốt bụng",
                "message": "Một bữa lẩu từ tháng trước, tiếp tục ra thêm nhiều tính năng hay nhé!",
                "original_content": "donate 200k thang truoc toannx",
                "gift_type": DonationTransaction.GiftType.HOTPOT,
                "gift_label": "Nồi lẩu ấm cúng",
                "tier": DonationTransaction.Tier.SILVER,
                "tier_expires_at": now - timedelta(days=20),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=42),
            },
            # 11. Các giao dịch phủ đều 30 ngày qua (để biểu đồ xu hướng quyên góp lượn sóng liên tục)
            {
                "sepay_id": "SP90023",
                "amount": 50000,
                "donor_title": "Soái ca hào phóng",
                "message": "Ủng hộ bữa sáng năng lượng cho tác giả!",
                "original_content": "donate 50k toannx",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=5, hours=3),
            },
            {
                "sepay_id": "SP90024",
                "amount": 30000,
                "donor_title": "Nàng thơ xinh đẹp",
                "message": "Tặng Toàn ly trà sữa trân châu chiều muộn nè!",
                "original_content": "donate 30k tra sua toannx",
                "gift_type": DonationTransaction.GiftType.COFFEE,
                "gift_label": "Ly cà phê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=7, hours=2),
            },
            {
                "sepay_id": "SP90025",
                "amount": 100000,
                "donor_title": "Đồng nghiệp phương xa",
                "message": "Kiến trúc hệ thống quá tuyệt vời, học hỏi được rất nhiều!",
                "original_content": "donate 100k kien truc dep toannx",
                "gift_type": DonationTransaction.GiftType.BOOK,
                "gift_label": "Cuốn sách công nghệ",
                "tier": DonationTransaction.Tier.BRONZE,
                "tier_expires_at": now + timedelta(days=1),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=8, hours=5),
            },
            {
                "sepay_id": "SP90026",
                "amount": 20000,
                "donor_title": "Bạn dev ẩn danh",
                "message": "Mì tôm ăn đêm nha anh bạn dev!",
                "original_content": "donate 20k toannx",
                "gift_type": DonationTransaction.GiftType.NOODLE,
                "gift_label": "Gói mì tôm",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=9, hours=4),
            },
            {
                "sepay_id": "SP90027",
                "amount": 50000,
                "donor_title": "Người hâm mộ bí ẩn",
                "message": "Chúc bạn luôn giữ được lửa đam mê mã nguồn mở!",
                "original_content": "donate 50k giu lua dam me toannx",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=10, hours=6),
            },
            {
                "sepay_id": "SP90028",
                "amount": 200000,
                "donor_title": "Anh chị em đẹp zai xinh gái",
                "message": "Nồi lẩu ngày mưa tiếp thêm sinh lực cho team!",
                "original_content": "donate 200k noi lau ngay mua toannx",
                "gift_type": DonationTransaction.GiftType.HOTPOT,
                "gift_label": "Nồi lẩu ấm cúng",
                "tier": DonationTransaction.Tier.SILVER,
                "tier_expires_at": now - timedelta(days=1),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=11, hours=7),
            },
            {
                "sepay_id": "SP90029",
                "amount": 30000,
                "donor_title": "Xinh gái đẹp trai",
                "message": "Cafe sáng cuối tuần vui vẻ nhé bạn!",
                "original_content": "donate 30k cafe cuoi tuan toannx",
                "gift_type": DonationTransaction.GiftType.COFFEE,
                "gift_label": "Ly cà phê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=13, hours=1),
            },
            {
                "sepay_id": "SP90030",
                "amount": 50000,
                "donor_title": "Soái ca hào phóng",
                "message": "Bánh mì sốt vang cho ấm bụng nha!",
                "original_content": "donate 50k toannx banh mi sot vang",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=14, hours=8),
            },
            {
                "sepay_id": "SP90031",
                "amount": 100000,
                "donor_title": "Bạn đẹp zai tốt bụng",
                "message": "Tặng bạn cuốn sách hay nghiên cứu cuối tuần!",
                "original_content": "donate 100k sach hay toannx",
                "gift_type": DonationTransaction.GiftType.BOOK,
                "gift_label": "Cuốn sách công nghệ",
                "tier": DonationTransaction.Tier.BRONZE,
                "tier_expires_at": now - timedelta(days=4),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=15, hours=3),
            },
            {
                "sepay_id": "SP90032",
                "amount": 20000,
                "donor_title": "Nàng thơ xinh đẹp",
                "message": "Gói mì tôm Omachi trứng tôm đặc biệt!",
                "original_content": "donate 20k toannx omachi",
                "gift_type": DonationTransaction.GiftType.NOODLE,
                "gift_label": "Gói mì tôm",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=16, hours=5),
            },
            {
                "sepay_id": "SP90033",
                "amount": 500000,
                "donor_title": "Người hâm mộ bí ẩn",
                "message": "Ủng hộ dự án phát triển tính năng mới cực xịn!",
                "original_content": "donate 500k toannx phat trien",
                "gift_type": DonationTransaction.GiftType.SPECIAL,
                "gift_label": "Món quà đặc biệt",
                "tier": DonationTransaction.Tier.GOLD,
                "tier_expires_at": now - timedelta(days=6),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=17, hours=2),
            },
            {
                "sepay_id": "SP90034",
                "amount": 30000,
                "donor_title": "Bạn dev ẩn danh",
                "message": "Ly Americano đá không đường tỉnh táo code nhé!",
                "original_content": "donate 30k americano toannx",
                "gift_type": DonationTransaction.GiftType.COFFEE,
                "gift_label": "Ly cà phê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=19, hours=4),
            },
            {
                "sepay_id": "SP90035",
                "amount": 50000,
                "donor_title": "Anh chị em đẹp zai xinh gái",
                "message": "Phở bò tái nạm đầu tuần thật nhiều năng lượng!",
                "original_content": "donate 50k pho bo toannx",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=20, hours=6),
            },
            {
                "sepay_id": "SP90036",
                "amount": 200000,
                "donor_title": "Xinh gái đẹp trai",
                "message": "Lẩu Thái chua cay thơm nức mũi!",
                "original_content": "donate 200k lau thai toannx",
                "gift_type": DonationTransaction.GiftType.HOTPOT,
                "gift_label": "Nồi lẩu ấm cúng",
                "tier": DonationTransaction.Tier.SILVER,
                "tier_expires_at": now - timedelta(days=9),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=21, hours=1),
            },
            {
                "sepay_id": "SP90037",
                "amount": 20000,
                "donor_title": "Soái ca hào phóng",
                "message": "Cú đêm cày bug có mì tôm cứu cánh nha!",
                "original_content": "donate 20k toannx mi tom",
                "gift_type": DonationTransaction.GiftType.NOODLE,
                "gift_label": "Gói mì tôm",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=23, hours=5),
            },
            {
                "sepay_id": "SP90038",
                "amount": 100000,
                "donor_title": "Đồng nghiệp phương xa",
                "message": "Cuốn sách công nghệ cho bạn đồng hành!",
                "original_content": "donate 100k dong nghiep toannx",
                "gift_type": DonationTransaction.GiftType.BOOK,
                "gift_label": "Cuốn sách công nghệ",
                "tier": DonationTransaction.Tier.BRONZE,
                "tier_expires_at": now - timedelta(days=12),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=24, hours=3),
            },
            {
                "sepay_id": "SP90039",
                "amount": 30000,
                "donor_title": "Nàng thơ xinh đẹp",
                "message": "Ly trà sen vàng thơm ngát gửi tặng bạn!",
                "original_content": "donate 30k tra sen vang toannx",
                "gift_type": DonationTransaction.GiftType.COFFEE,
                "gift_label": "Ly cà phê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=25, hours=8),
            },
            {
                "sepay_id": "SP90040",
                "amount": 50000,
                "donor_title": "Bạn dev ẩn danh",
                "message": "Bún chả Hà Nội nướng than hoa thơm lừng!",
                "original_content": "donate 50k bun cha toannx",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=26, hours=4),
            },
            {
                "sepay_id": "SP90041",
                "amount": 20000,
                "donor_title": "Người hâm mộ bí ẩn",
                "message": "Mì Hảo Hảo chua cay quốc dân nha!",
                "original_content": "donate 20k mi hao hao toannx",
                "gift_type": DonationTransaction.GiftType.NOODLE,
                "gift_label": "Gói mì tôm",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=27, hours=6),
            },
            {
                "sepay_id": "SP90042",
                "amount": 200000,
                "donor_title": "Bạn đẹp zai tốt bụng",
                "message": "Lẩu nấm thanh đạm bồi bổ sức khỏe cày code!",
                "original_content": "donate 200k lau nam toannx",
                "gift_type": DonationTransaction.GiftType.HOTPOT,
                "gift_label": "Nồi lẩu ấm cúng",
                "tier": DonationTransaction.Tier.SILVER,
                "tier_expires_at": now - timedelta(days=16),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=28, hours=2),
            },
            {
                "sepay_id": "SP90043",
                "amount": 30000,
                "donor_title": "Anh chị em đẹp zai xinh gái",
                "message": "Bạc xỉu nhiều sữa ngọt ngào đầu tuần!",
                "original_content": "donate 30k bac xiu toannx",
                "gift_type": DonationTransaction.GiftType.COFFEE,
                "gift_label": "Ly cà phê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=29, hours=7),
            },
            {
                "sepay_id": "SP90044",
                "amount": 1000000,
                "donor_title": "Soái ca hào phóng",
                "message": "Gói tài trợ Kim Cương tri ân tác giả vì những cống hiến mã nguồn mở!",
                "original_content": "donate 1tr kim cuong thang truoc toannx",
                "gift_type": DonationTransaction.GiftType.SPECIAL,
                "gift_label": "Món quà đặc biệt",
                "tier": DonationTransaction.Tier.DIAMOND,
                "tier_expires_at": now - timedelta(days=1),
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=30, hours=5),
            },
            {
                "sepay_id": "SP90045",
                "amount": 50000,
                "donor_title": "Xinh gái đẹp trai",
                "message": "Xôi xéo mỡ hành ấm lòng mùa đông!",
                "original_content": "donate 50k xoi xeo toannx",
                "gift_type": DonationTransaction.GiftType.BREAKFAST,
                "gift_label": "Bữa sáng no nê",
                "tier": DonationTransaction.Tier.NORMAL,
                "tier_expires_at": None,
                "is_hidden": False,
                "is_censored": False,
                "received_at": now - timedelta(days=31, hours=3),
            },
        ]

        created_count = 0
        updated_count = 0

        for item in sample_transactions:
            sepay_id = item["sepay_id"]
            donation, created = self.donation_repository.update_or_create(
                actor=user,
                owner=user,
                sepay_id=sepay_id,
                defaults={
                    "page": page,
                    "qr_item_id": "qr-seed-1",
                    "amount": item["amount"],
                    "donor_title": item["donor_title"],
                    "message": item["message"],
                    "original_content": item["original_content"],
                    "gift_type": item["gift_type"],
                    "gift_label": item["gift_label"],
                    "tier": item["tier"],
                    "tier_expires_at": item["tier_expires_at"],
                    "is_hidden": item["is_hidden"],
                    "is_censored": item["is_censored"],
                    "received_at": item["received_at"],
                },
            )
            self.donation_transaction_service._sync_to_finance_income(donation)
            if created:
                created_count += 1
            else:
                updated_count += 1

        total_tx = self.donation_repository.count(page=page)
        total_amount = sum(t["amount"] for t in sample_transactions)

        frontend_origin = get_frontend_origin()
        return [
            f"✓ Đã nạp thành công {len(sample_transactions)} giao dịch quyên góp mẫu cho trang: {page.title}",
            f"  - Tạo mới: {created_count} | Cập nhật: {updated_count} | Tổng hiện tại: {total_tx}",
            f"  - Tổng số tiền mẫu: {total_amount:,.0f} ₫",
            f"  - Trang Donate công khai: {frontend_origin}/p/{page.slug}",
            f"  - Thống kê cá nhân (Portal): {frontend_origin}/vi/ca-nhan/quyen-gop",
            f"  - Quản trị toàn sàn (Admin): {frontend_origin}/vi/quan-tri/tien-ich",
            f"  - Lịch sử giao dịch (Admin): {frontend_origin}/vi/quan-tri/tien-ich/quyen-gop",
        ]
