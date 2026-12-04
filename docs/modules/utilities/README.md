# Module Utilities (`utilities`)

Tiện ích: link rút gọn `/s/{slug}`, mã QR (VietQR, liên kết, văn bản; ảnh lưu vào Thư viện) và trang tùy chỉnh
`/<đường dẫn giữa>/<slug>` soạn bằng Tiptap (JSON). Phụ thuộc `system`.

- BE: `backend/app/utilities/` · FE: `frontend/src/modules/utilities/`
- URL quản trị: `/quan-tri/tien-ich/...` · nhóm `content`

## Model

`ShortLink` (lưu trữ `clicks_count` - tổng lượt truy cập, `visitors_count` - số người vào duy nhất, `last_accessed_at` - truy cập gần nhất), `QrCode`, `Page`, `PagePath` (đường dẫn giữa dùng chung cho nhiều trang), `DonationTransaction` (giao dịch quyên góp SePay gắn với trang Donate).

Nhãn gợi ý cho sản phẩm trên trang dùng `WorkspaceOption` nhóm `PAGE_BADGE` (API Workspace có sẵn),
seed 7 mẫu qua migration `workspace.0022_page_badge_catalog`; quản lý bằng common shortcut với quyền
`workspace.workspace_option.{read,create,update,delete}`. Đây là mẫu chữ tối đa 40 ký tự; sản phẩm lưu
snapshot trong `content_config.items[].badge`, không thêm quan hệ hoặc đổi API Page. Trang công khai
không gọi API danh mục. Cấu hình bề mặt/bo góc/độ rộng/khoảng cách/hover dùng chung giữa các bố cục sản phẩm;
carousel hiển thị dải cuộn ngang, bộ lọc công khai lưu vào URL. Xem mô tả đầy đủ trong
[hành vi Portal](../../features/portal-public-pages-and-reports.md).

`Page` hỗ trợ hệ thống **Template-Based Website System** thông qua các trường:
- `page_type`: loại trang (`AFFILIATE`, `BIO`, `DONATION`, `PRODUCT_CATALOG`, `PORTFOLIO`, `LANDING`, `LEGACY_PAGE`).
- `template_key`: mã template giao diện (ví dụ `product_grid`, `product_list`, `minimal_links`, `vietqr_donate`).
- `template_version`: phiên bản template (mặc định 1).
- `content_config`: JSON dữ liệu chuyên biệt theo từng loại trang (sản phẩm, danh mục, liên kết, tài khoản ngân hàng, cấu hình webhook donate cho từng mã QR, ẩn hiện số tiền, số ngày vinh danh leaderboard).
- `style_config`: cấu hình giao diện 5 lớp (`validate_style_config` trong `validators/style_config_validator.py`): nền trang (`solid`, `gradient` 2–3 màu, `image` toàn trang qua FK `background_image` `public` kèm `blur`/`overlay`, `pattern` CSS, `ambient_motion`), đầu trang (`header_layout`, avatar shape/size/ring, `status_pill`, `cover_height`/`cover_fade`, `show_share_button`), chất liệu thẻ (`solid`, `outline`, `soft`, `glass`, `elevated`, `hard_shadow`) + hiệu ứng `hover_effect`/`entrance_animation`/`highlight_effect` + `link_layout` (`classic_bar`, `thumbnail_card`, `featured_hero`, `grid_2col`, `bento_grid`, `compact_pills`), và typography/khung (`font_family`, `container_width`, `block_spacing`, `footer_style`).
- `responsive_config`: cấu hình hiển thị theo thiết bị (số cột trên desktop, tablet, mobile).
- `content`: Tiptap JSON giữ lại cho các trang kiểu tự do (`LEGACY_PAGE`, ẩn tab **Giao diện** trong form để chỉ nhập nội dung văn bản và đồng bộ 100% bảng màu với Editor ở Preview/trang công khai); node `image` hỗ trợ kích thước (`width` % / px) và căn lề (`align`: `left`, `center`, `right`, `full`) cho cả ảnh Thư viện và URL ngoài (`page_content_validator.py`).
- Demo công khai `/demo/[type]` (`affiliate`, `bio`, `donation`) và trình diễn trọn bộ 3 Preset Editor dùng chung tại `/demo/editor` (`NotionDemoView` gồm `TiptapEditor` bản Full hợp nhất Simple Sticky Toolbar + Notion-like kéo thả dòng `⠿` / `/` / Bubble Toolbar, `TiptapBasicEditor` cho mô tả và `TiptapCommentEditor` cho bình luận).

## Quyền

| Class | Tài nguyên | `MEMBER` |
| --- | --- | --- |
| `ShortLinkPermission` | `short_link` (+ `manage_all`) | read, create, update, delete |
| `QrCodePermission` | `qr_code` (+ `manage_all`) | read, create, update, delete |
| `PagePermission` | `page` (+ `manage_all`) | read, create, update, delete |
| `PagePathPermission` | `page_path` | read |
| `DonationPermission` | `donation` (+ `manage_all`, `export`) | read, update, export |

## Màn quản trị

Chia 3 cụm chuẩn:
- **Tổng quan (`overview`)**: Tổng quan module Tiện ích (`/quan-tri/tien-ich`) - Dashboard trung tâm tích hợp 4 tab theo dõi toàn bộ lưu lượng toàn sàn: Tổng quan KPI, Quyên góp & SePay, Link rút gọn & QR, Trang tùy chỉnh.
- **Nội dung (`content`)**: Trang (`trang`) · Đường dẫn (`duong-dan`) · Quyên góp (`quyen-gop` - Lịch sử ủng hộ toàn sàn, lọc bảng vinh danh, trạng thái kiểm duyệt, xuất báo cáo CSV).
- **Công cụ (`tools`)**: Link rút gọn (`link-rut-gon`) · Mã QR (`ma-qr`).

Ngoài ra, phần thống kê Quyên góp được gộp trực tiếp vào Dashboard hợp nhất (`/ca-nhan`), còn màn hình **Giao dịch ủng hộ** (`/ca-nhan/quyen-gop`) nằm trong cụm Tiện ích dành cho chủ trang lọc theo ngày, ẩn/hiện bình luận và xuất báo cáo CSV. Webhook mỗi mã QR (`DonationTransactionService._sync_to_finance_income`) tự động áp vào module `finance` dưới nền tảng `Donate` (`code="donate"`), ghi đủ thông tin ngân hàng/mã tham chiếu và phát thông báo `finance.income.received` trỏ về `/portal/finance/incomes/{id}`.

## Trang công khai

- `/s/{slug}`: chuyển hướng link rút gọn; link khóa hỏi mật khẩu. API 404 hiển thị không tìm thấy, 410 hiển thị hết hạn, 429 hiển thị quá nhiều yêu cầu; mỗi lý do có tiêu đề, mô tả và biểu tượng tương ứng.
  URL rút gọn hiển thị trong quản trị được dựng theo origin của Frontend (`get_frontend_origin(request)` / `https://www.toannx.com/s/...`) thay vì domain Backend.
  - **Thống kê lượt người vào và an toàn đồng thời (concurrency):**
    + Khi 2 người (hoặc nhiều người) cùng truy cập tại cùng một thời điểm: ghi nhận bằng `F("clicks_count") + 1`
      và `F("visitors_count") + 1` ở tầng Database (PostgreSQL row-level lock atomic increment), đảm bảo không bị
      lost update hay race condition.
    + Phân biệt người vào: kết hợp `(client_ip, user_agent)` thành fingerprint riêng biệt. 2 người ở cùng một mạng
      Wi-Fi (cùng IP công cộng) nhưng dùng thiết bị khác nhau (ví dụ laptop Chrome và điện thoại Safari) được nhận diện
      chính xác là 2 người vào riêng biệt và cộng đủ cả 2.
    + Chống click ảo / spam: debounce 3 giây bỏ qua double-click hoặc reload tức thì; trong vòng 24 giờ, cùng một người
      chỉ được tính là 1 visitor (`visitors_count`), các lần truy cập tiếp theo chỉ tăng tổng số click (`clicks_count`).
- `/<đường dẫn>/<slug>`: trang tùy chỉnh công khai.
  - Tự động điều hướng hiển thị (`PageRendererDispatcher`): trang Affiliate Storefront, Bio Link, Donation VietQR hoặc Legacy Tiptap.
  - **Trang Donate SePay**:
    + Khi tạo trang Donate, cấu hình được lời ngỏ, lời cảm ơn, tiền tố và lời nhắn chuyển khoản mặc định ngay trong dialog; tạo xong mở trang ở chế độ sửa. Các trường này tiếp tục sửa tại phần nội dung Donate.
    + `content_config.transferNotePrefix`: thiếu khóa giữ mặc định `donate`, chuỗi rỗng bỏ tiền tố; `defaultTransferNote` dùng khi khách chưa nhập lời nhắn/chọn mức tiền, rồi mới dự phòng về ghi chú QR. `textOverrides` thay chữ chọn phương thức, hướng dẫn VietQR, nhãn/placeholder lời nhắn, nhãn số tiền, tiêu đề mức gợi ý và hướng dẫn quét. Trống dùng bản dịch mặc định; nội dung riêng hiển thị dạng văn bản thuần.
    + QR và nút sao chép nội dung dùng cùng chuỗi đã chuẩn hóa không dấu, tối đa 30 ký tự. Webhook loại đúng tiền tố cấu hình ở đầu lời nhắn (hỗ trợ dạng không dấu); tiền tố được coi là văn bản, không diễn giải regex. Chủ trang bỏ tiền tố thì webhook giữ nguyên lời nhắn.
    + Bảng Vinh danh phân hạng 4 cấp (Đồng ≥100k, Bạc ≥200k, Vàng ≥500k, Kim Cương ≥1M) với đồng hồ đếm ngược trực tiếp (Live Countdown) theo số ngày cấu hình.
    + Danh sách Ủng hộ gần đây (`list_public_feed`) và Bảng Vinh danh (`list_public_leaderboard`) được cache Redis `600 giây` (Leaderboard tự cắt TTL không vượt quá thời điểm `tier_expires_at` gần nhất) trong namespace `utilities:public`, tự vô hiệu hóa cache khi webhook SePay tạo giao dịch hoặc quản trị viên sửa/duyệt/xóa giao dịch; FE chỉ polling tab đang xem khi trang hiển thị (`60 giây` cho Feed, `120 giây` cho Leaderboard, `refetchIntervalInBackground: false`), bỏ thanh ticker chạy ngang.
    + Quy đổi quà tặng hóm hỉnh (ly cà phê, gói mì tôm, bữa sáng, cuốn sách, nồi lẩu...).
    + Switch ẩn/hiện số tiền cho từng mã QR (giữ bí mật số tiền khi cần thiết).
    + Bộ lọc Regex tự động kiểm duyệt các từ ngữ bạo lực, khủng bố, chửi thề tục tĩu (cả teencode), tự động thay thế bằng lời cảm ơn an toàn trên trang public và cảnh báo đỏ trên dashboard.
    + Thống kê Dashboard quyên góp (`GET /api/v1/utilities/donations/stats`): tổng tiền, lượt ủng hộ, kiểm duyệt, bình luận ẩn, cơ cấu quà tặng `by_gift` và biến động theo ngày `daily_trend` phục vụ biểu đồ trực quan phía client/portal.
  - Ảnh động từ R2/CDN ngoài trong trang và bảng QR (`qr-code-table`, `qr-code-picker`, `DestinationFavicon`) dùng `<Image unoptimized />` để không tiêu tốn hạn mức Next.js Image Optimization.
- `POST /api/v1/utilities/pages/fetch-metadata`: trích xuất metadata sản phẩm/liên kết từ URL (OpenGraph, Twitter Card, JSON-LD, platform detector) phục vụ chức năng Quick Add trong quản trị. Được bảo vệ bởi bộ lọc an toàn 7 lớp chống SSRF (`SafeHttpClient` từ `app/core/utils/safe_http_client.py`) và cache Redis 7 ngày.
  URL/cổng và `Location` sai cú pháp hoặc lỗi mạng khi đọc stream được chuẩn hóa thành lỗi dữ liệu trường `url`, không để ngoại lệ parser/transport gây 500; response nguồn luôn được đóng.
- Cache Redis (`constants/public_cache.py`, namespace `utilities:public`): link công khai và trang **đã xuất bản**
  được cache 10 phút (slug không tồn tại: 60 giây), nên lượt khách lặp lại không chạm Neon. `ShortLinkService`,
  `PageService`, `PagePathService`, `QrCodeService` khai `public_cache_namespace`: mọi ghi tăng version sau commit
  nên cache cũ hết hiệu lực ngay. Link có mật khẩu chỉ cache cờ "có khóa" (không mã băm, không URL đích); mở khóa
  luôn kiểm ở DB. Bản nháp không bao giờ cache. Không có `REDIS_URL` thì đọc DB như cũ.

## Góp ý / Báo lỗi ẩn danh (`PageFeedback`)

- Model `PageFeedback(JournalTracker, CoreModel)` lưu phản hồi ẩn danh từ khách vãng lai trên Custom Page (`PAGE`) và ShortLink (`SHORT_LINK`), gắn `target_owner` tới chủ trang/link và băm IP (`salted_hmac`).
- Endpoint công khai `POST /api/v1/utilities/public/feedbacks`: không cần đăng nhập, chống spam bằng Redis rate limit (`RL_FEEDBACK_SUBMIT`, mặc định `5/60s` theo IP) và trường bẫy honeypot `website`, tự động bắn thông báo `utilities.feedback.received` tới hồ sơ chủ trang qua `NotificationService.notify`.
- Endpoint quản lý `/api/v1/utilities/page-feedbacks` (quyền `PageFeedbackPermission`: `read`, `update`, `delete`, `thank`, `manage_all`): Client chỉ xem/xử lý góp ý của mình; Admin (`manage_all`) xem toàn bộ và lọc theo `?owner=`. Hỗ trợ `POST /{id}/thank` chọn mẫu `EmailTemplate` (`FEEDBACK_THANKS`) để gửi email cảm ơn tới người đã góp ý.
- Giao diện nổi `PublicFeedbackWidget` chỉ hiển thị trên `PublicPage` và `ShortLinkLandingCard`; màn quản lý tại `/quan-tri/tien-ich/gop-y` và `/ca-nhan/gop-y`.
- Nút góp ý dùng chung engine kéo/đổi cỡ popup với chatbot; form có header/footer cố định, nội dung cuộn và giữ nháp khi gửi lỗi.
  Cỡ nút `sm/md/lg` cùng ảnh cấu hình trong `public_feedback_config`. Chi tiết: [Nút nổi Góp ý/Báo lỗi](../../features/public-feedback-widget.md).

## Sự kiện, webhook, callback

- Sự kiện thông báo: `utilities.feedback.received` (`scope=PERSONAL`, `audience=OWNER`, quyền `utilities.page_feedback.read`).

- Webhook SePay theo mã QR: `POST /api/v1/utilities/donations/webhook/{webhook_token}` (khai báo `WebhookDefinition` trong `ModuleDescriptor`). Bất kỳ người dùng nào (kể cả không có quyền `is_staff`) đều cấu hình được trực tiếp khi tạo mã QR donate.

## Chức năng liên quan

[File công khai và riêng tư](../../features/attachment-visibility.md) (logo QR, ảnh trong trang phải công khai).

## Chỉnh sửa sản phẩm và hiển thị công khai (29/11/2026)

- Quick Add cho sửa mô tả, nhãn tự nhập (40 ký tự), CTA, cách mở link và trạng thái hiển thị; metadata về muộn không ghi đè trường đã nhập hoặc URL vừa đổi. Chỉnh một trường giữ các cấu hình sản phẩm khác, kể cả giá 0/ngoại tệ và thứ tự.
- Nơi bán có màu, website để lấy favicon và URL ảnh riêng ưu tiên. Huy hiệu trên avatar là nhãn trang trí, không phải xác minh danh tính; lớp cắt ảnh tách riêng để không cắt huy hiệu.
- Trang công khai có chiều cao tối thiểu màn hình và footer chung theo minimal/pill/hidden. Hiệu ứng hover dùng translate/scale riêng, animation xuất hiện và nhấn mạnh kết hợp thay vì ghi đè nhau. Bộ lọc Tất cả giữ tổng sản phẩm độc lập với danh mục đang chọn.
- Metadata: `/utilities/public/seo/pages/{segment}/{slug}` và `/utilities/public/seo/short-links/{slug}` chỉ trả title/description/canonical/indexable; không trả nội dung/owner/URL đích, không ghi click. Trang nháp, link khóa/tắt/hết hạn đều 404. Cache dùng namespace public hiện có, tự mất hiệu lực sau CRUD.
- Sitemap: `/utilities/public/sitemap.xml` là index, các phần `/utilities/public/sitemap/{kind}/{page}.xml` tối đa 1000 URL. Frontend rewrite `/sitemap.xml` và `/sitemap-public/{kind}/{page}.xml` sang API; giữ nguyên slug có chữ hoa. Không chứa bản nháp, xóa mềm, link khóa/hết hạn.
- Ngoại lệ generateMetadata đã được duyệt chỉ đọc API metadata an toàn với timeout 5s, không gửi cookie; lỗi trả title chung/noindex. Nội dung trang vẫn lấy phía Client qua React Query.

### Hoàn thiện trang công khai và quản lý quyên góp

Sản phẩm cho sửa mô tả, URL, ảnh, tên, nơi bán, giá/tiền tệ VND hoặc USD, nhãn tự nhập, CTA, cách mở link và trạng thái hiển thị. Metadata về muộn không ghi đè dữ liệu đã nhập; giá 0 hợp lệ. Backend kiểm giới hạn JSON, text/nhãn, URL, màu và giá hữu hạn. Nơi bán có màu, website lấy favicon và URL ảnh thủ công. Bộ lọc Tất cả luôn đếm tổng sản phẩm.

Avatar tách lớp crop ảnh và huy hiệu trang trí nổi ngoài ảnh. Footer chung minimal/pill/hidden và chiều cao tối thiểu màn hình áp dụng trang công khai. Hover/entrance/highlight phối hợp qua biến CSS và tôn trọng reduced-motion. Trang quyên góp Portal có thẻ tổng, biểu đồ theo ngày/cơ cấu quà và bảng theo kỳ, chỉ tải dữ liệu sau khi xác định owner.

## Shortcut đường dẫn trang (29/11/2026)

`PagePathSelect` dùng một icon `+` → common `InlineLookupManager` có form thêm và danh sách trên cùng một màn, Sửa/Xóa từng dòng theo quyền. Tái sử dụng `PagePathForm` đầy đủ; đường dẫn còn trang được backend từ chối xóa. Sửa/xóa dòng khác không làm đổi lựa chọn hiện tại; đang lưu thì khóa gửi/hủy và đóng popup, submit không lan lên form cha.

Shortcut danh mục sửa trực tiếp trong dòng qua `InlineLookupManager.editingId`: form thay nội dung dòng, ✓ Lưu / × Hủy thay icon bút/thùng rác. Form đầy đủ vẫn được tái sử dụng; không lặp thanh nút footer khi sửa, giữ popup sau lưu/hủy và trả focus về nút Sửa. Xem [luồng Portal](../../features/portal-public-pages-and-reports.md).

### Chuẩn hóa trang sản phẩm/website/shop (30/11/2026)

`AffiliateItem` hỗ trợ Sản phẩm (`displayMode=product`), Website và Shop (`displayMode=link`, `linkType=website|shop`). Link cũ không có `linkType` hiển thị như website. Thẻ liên kết dùng `AffiliateLinkCard`, không hiện giá, dùng CTA phù hợp và cùng token hiệu ứng/bề mặt/bo góc với sản phẩm. Nhập/xuất JSON bảo toàn loại, giá 0, tiền tệ và cấu hình nút.

Nền tảng vẫn là JSON riêng của Page, không phải danh mục WorkspaceOption hay Platform tài chính. Form thêm/sửa có nháp toàn bộ trường, nâng cao mã/regex, kiểm URL/màu/trùng mã; bỏ trống regex dùng website chính. Đổi mã đồng bộ mục tham chiếu; xóa có xác nhận và chuyển tham chiếu về `custom`, không xóa nội dung. Xóa danh mục chuyển mục về Không phân loại. Tab xuống hàng, nút thao tác 40px; số cột điện thoại được chỉnh ở Thẻ & Hiệu ứng.


### Xem trước theo viewport trình duyệt (01/12/2026)

`PagePreviewFrame` dùng `PagePreviewControls` và `PagePreviewViewport`; `PAGE_PREVIEW_DEVICES` thống nhất 390×844 / 768×1024 / 1366×900 CSS px giữa khung thường và phóng to. `usePagePreviewViewport` quan sát diện tích khung, thu phóng toàn viewport, gửi nháp và giữ tìm kiếm/lọc giữa hai khung. `usePagePreviewContent` nhận đúng cửa sổ cha cùng origin, dựng `PublicPage` trong route nội bộ `/demo/page-preview` (ngoài layout công khai/quản trị). Dùng chung root CSS/font/provider, các breakpoint/media query, cuộn và popup thuộc document riêng. Iframe không lưu nháp vào URL/storage/API; query chỉ chứa bộ lọc. `PublicPage` dùng chiều cao viewport cho cả nháp và công khai. Route noindex, chỉ cho nhúng cùng origin; lỗi tải có thử lại, Escape từ iframe đóng phóng to và focus lại nút mở. E2E đối chiếu hình học với trang độc lập trên ba thiết bị, nháp không reload, dark mode của các loại trang, lỗi tải và header bảo mật.

### Card sản phẩm gọn trên điện thoại (01/12/2026)

`AffiliateProductCard` thống nhất bốn bố cục: List dùng ảnh 96px, Links 80px; Grid/Carousel dùng tỷ lệ ảnh (mặc định vuông, cao tối đa 256px). Tên tối đa hai dòng, giá chính đậm theo màu nhấn. Trên ảnh chỉ có nhãn bên phải cao 16px/chữ 10px, nhãn riêng ưu tiên giảm giá. Nền tảng chuyển vào phần thông tin bằng `AffiliatePlatformBadge variant="caption"` (logo/tên nhỏ không viền); không chen lên ảnh/nút. Giá gốc và nhãn giảm giá mặc định tắt, có thể bật trong phần thông tin thêm thu gọn. Ảnh ẩn/thiếu không giữ khung rỗng; mô tả giữ trong dữ liệu biên tập.

`AffiliateProductLabel` và `PRODUCT_BADGE_EFFECT_CLASSES` dùng sáu hiệu ứng enum `PageBadgeEffect`: `none`, `pulse`, `wiggle`, `color_cycle`, `blink`, `shine`. Nhãn mặc định `pulse`, chọn chung qua `style_config.badge_effect`, ghi đè riêng qua `items[].badge.effect`. Nền tảng mặc định `shine`, chọn riêng qua `style_config.platform_badge_effect`; JSON nhập/xuất giữ giá trị. Validator kiểm enum và boolean `show_original_price`; không nhận CSS tùy ý. Chuyển đổi tương thích `highlightEffect` cũ; chỉ nhãn/nền tảng chuyển động (ba chu kỳ dưới 5 giây), tôn trọng giảm chuyển động. Form thêm/sửa thu gọn tùy chỉnh màu nhãn.

`AffiliatePlatformBadge` dùng bảng nhận diện `constants/affiliate-platform-brands.ts` và bộ phân giải `lib/affiliate-platform-appearance.ts`: Shopee, TikTok Shop, Lazada, Tiki, Amazon có logo local ở `public/platforms/`. Card dùng dòng nền tảng `caption`; màn biên tập vẫn dùng badge nền pha màu 5%. Màu/icon riêng được ưu tiên, mã sàn hoặc hostname chính xác bổ sung nhận diện khi thiếu. Icon riêng lỗi dự phòng về logo local. `AffiliateProductAction` lấy màu nền tảng, không logo, giữ mũi tên chéo; giữ nhãn/URL/tab, cao 40px, tooltip cho nhãn dài, URL sai bị khóa. `getAffiliateButtonLabel` dùng chung cho card và `useQuickAddModal`: form hiện gợi ý theo sàn/loại nội dung, không ghi đè chữ tự nhập; **Dùng gợi ý** bật lại tự động. Nhãn lưu khớp mặc định được nhận lại là nhãn tự động khi sửa. Các lựa chọn mới dùng JSON config hiện có, không đổi schema OpenAPI.

### Giới hạn phân trang công khai

Feed Donate chặn `page > 10000` bằng 400 `VALIDATION_ERROR` trước truy vấn; limit vẫn giới hạn 100. Sitemap phần có trang vượt 10000 trả 404. Hai luồng dùng `MAX_DEEP_PAGE_NUMBER` để tránh truy vấn OFFSET quá sâu hoặc vượt bigint PostgreSQL.

### Dữ liệu mẫu local

Các lệnh `seed_short_links`, `seed_pages`, `seed_donations` chỉ chạy khi DEBUG=True. Service dùng transaction cho cả lượt seed, tra user qua UserService và ghi qua repository có audit. Chạy lại giữ ID bản ghi; URL trang hoặc SePay ID mẫu trùng của người khác trả lỗi và hoàn tác, không chuyển owner. Seed không gọi API SePay thật.

### Thống kê link cá nhân trong Portal

`GET /utilities/short-links/stats` yêu cầu `utilities.short_link.read`, trả một object trong envelope gồm `total`, `total_clicks`, `top_links`. Phạm vi luôn cố định vào chính người gọi, kể cả superuser/`manage_all`; query owner không mở phạm vi. Chỉ tính link chưa xóa, gồm mọi trạng thái; top tối đa 5 dòng theo click giảm dần, rồi thời điểm tạo/ID để ổn định thứ tự. Repository dùng hai truy vấn: COUNT/SUM và top có nạp owner, không tải tất cả link. Response `private, no-store`, không dùng Redis cache cho số liệu cá nhân.

Bộ đếm truy cập dùng `CacheService.set_if_absent` (Redis SET NX) để hai request cùng fingerprint không cùng vượt cửa chống double click 3 giây hoặc cùng ghi visitor trong cửa sổ 24 giờ. Mỗi lượt mới thường dùng hai thao tác NX, thay cho hai cặp đọc/ghi riêng rẽ. Redis tắt/lỗi vẫn tiếp tục cập nhật F() trong PostgreSQL; đếm visitor khi thiếu cache chỉ là ước lượng, không phải căn cứ xác thực hay thanh toán.

### Metadata nguồn ngoài

`POST /utilities/pages/fetch-metadata` dùng validate_request cho URL/danh sách nơi bán; HTTP client chuẩn hóa hostname IDNA bằng cùng cơ chế requests trước DNS và ghim IP, kiểm lại từng redirect. Giá từ meta, JSON-LD và cache cũ chỉ nhận số hữu hạn không âm, giữ giá 0; boolean, giá âm/NaN/Infinity và script JSON-LD lồng quá sâu bị bỏ qua thay vì làm lỗi response. Không gọi website/AI thật trong test.

Cấu hình Donation phân biệt danh sách chưa có với danh sách đã lưu rỗng: qrCodes/suggestedAmounts rỗng không khôi phục dữ liệu cũ/mặc định. Xóa phương thức cuối gỡ bankAccount tương thích; QR mới không mượn số tài khoản của legacy. Trang công khai không dựng người nhận mẫu. Legacy chỉ tạo QR khi nhận diện đúng ngân hàng; tên chưa nhận diện giữ thông tin đã nhập và không đoán BIN MBBank.

Dialog phương thức QR giữ thiết kế/logo khi chỉ sửa thông tin. Preview/lưu dùng cùng kiểm định dạng tài khoản; dữ liệu trống/sai không được đổi thành tài khoản mẫu. URL webhook dựng từ API backend cấu hình, path token được mã hóa qua constants/api-endpoints.ts, không lấy origin FE.

Dialog QR có Form riêng: Enter gửi nháp, submit chặn lan sang form Page và bỏ lượt gửi trùng. Control dùng 40px, nhãn nhập gắn ID; card có tên truy cập cho thao tác xóa/đặt mặc định. Kiểm browser dùng Page QA với response chỉ thay ở client, không ghi Page hoặc bật webhook.
