# Hoàn thiện Portal, trang công khai và báo cáo

## Hành vi

- Mẫu email Portal khóa cả danh sách và chi tiết mở bằng ID theo `portal_only=true`: chỉ nhóm `FEEDBACK_THANKS`/`CUSTOM`, mẫu cá nhân của mình và mẫu hệ thống đang hoạt động được phép. Quyền Admin không mở rộng phạm vi Portal; mẫu ngoài phạm vi hiện trạng thái không tìm thấy. Cache chi tiết tách với Admin để không hiện lại mẫu vận hành đã mở trước đó.

- Trang Donate cấu hình nội dung ngay trong dialog tạo trang và phần nội dung của trình chỉnh sửa: lời ngỏ, lời cảm ơn, tiền tố/lời nhắn chuyển khoản mặc định, chữ hướng dẫn và nhãn hiển thị. Thiếu cấu hình tiền tố dùng `donate`, xóa trống thì bỏ tiền tố. QR và nút sao chép dùng cùng nội dung không dấu tối đa 30 ký tự; webhook tách đúng tiền tố của trang. Các trang cũ giữ mặc định, không sửa dữ liệu hàng loạt.

- Nhắc việc chọn Dương/Âm. Âm lịch không có nút tháng nhuận: lặp hàng tháng chỉ nhập ngày (ngày 15 là rằm), hàng năm nhập ngày/tháng, không lặp nhập đủ ngày/tháng/năm. Kỳ đầu tìm từ ngày tham chiếu và hiển thị ngày dương UTC+7; chuyển đổi bằng thư viện `lunar-vn` chạy offline. Lặp đi qua cả tháng thường/nhuận cùng số; ngày 30 thiếu thì mặc định ngày cuối tháng, giữ ngày 30 gốc. Ô giờ nhắc rộng gọn 10rem, cao 40px, có nhãn truy cập được.
- Ô chọn danh mục chỉ có icon `+` mở một màn danh sách có form thêm phía trên; bấm Sửa mở form ngay tại dòng, thay bút/thùng rác bằng ✓ Lưu / × Hủy. Dòng sửa có nền/viền nhận diện; không lặp nút lưu dưới footer. Enter lưu, Escape hủy nháp, lỗi hiện tại dòng và giữ popup mở sau lưu/hủy; focus trả về nút Sửa. Sửa/Xóa theo quyền danh mục. Áp dụng WorkspaceOption (7 nhóm), SubscriptionProvider, InvoiceType, Platform, PagePath và ReminderTopic. Danh mục đang dùng được tắt hoặc thay thế trước xóa; thay thế kiểm cả quyền cập nhật tài nguyên cha và thực hiện trong transaction.
- Sản phẩm cho sửa dữ liệu lấy từ URL, mô tả, tiền tệ/giá, CTA, nhãn tự nhập; nơi bán có màu, website/favicon/ảnh thủ công. Bộ lọc Tất cả giữ tổng sản phẩm.
- Trang công khai có chiều cao ít nhất màn hình, footer minimal/pill/hidden và huy hiệu trang trí nổi ngoài avatar. Shortlink không diễn đạt như đã kiểm duyệt an toàn hay xác minh danh tính.
- Footer custom page và shortlink dùng chung logo nhỏ và liên kết “Powered by ToanNX”, tách năm thành chữ phụ. Căn giữa, vùng bấm cao tối thiểu 40px, có focus bàn phím; kiểu pill bọc cả cụm, kiểu hidden không hiển thị.
- Trang quyên góp đặt khoảng đệm đầu trang trong vùng nội dung thay vì khung ngoài; footer là phần tử cuối, không có khoảng đệm thừa phía dưới, áp dụng cả khi có hoặc không có ảnh bìa.
- Giao diện trang có bốn tab: **Nền trang** (gộp bộ màu, sáng/tối, màu nhấn/chữ/nền và các loại nền), **Đầu trang**, **Thẻ & Hiệu ứng**, **Chữ & Khung**. Tab đang mở được giữ trong URL `?tab=design&design=...`. Màu trung tính nhập tay vẫn được giữ ở chế độ sáng/tối cố định; chuyển về Theo hệ thống bỏ màu nền/chữ riêng. Preset chỉ được đánh dấu khi các màu và chế độ còn khớp.
- Hồ sơ năng lực dùng chung bề mặt, bo góc, hover và hiệu ứng xuất hiện cho liên kết, kinh nghiệm, kỹ năng, dự án. Khoảng cách khối, vị trí liên hệ đầu/cuối/ẩn và footer minimal/pill/hidden áp dụng trong cả xem trước và trang công khai. Giảm chuyển động tắt cả animation lẫn dịch chuyển/phóng to khi hover.
- Kỹ năng chuyên môn hiển thị theo từng dòng, thêm bằng tên và trình độ; Sửa mở nháp tại dòng, Enter cập nhật, Escape/Hủy giữ bản cũ và trả focus về Sửa. Tên rỗng hiện lỗi ngay tại dòng; có kéo thả và xóa đúng mục. Thao tác này cập nhật nháp của form trang, bấm **Lưu** của trang để ghi lại. Màn hình nhỏ tự xếp dọc, tên dài xuống dòng; xem trước dùng kích thước khung thực để chia cột.
- Nhãn sản phẩm lấy từ `WorkspaceOption` nhóm `PAGE_BADGE`, có 7 mẫu seed DB (Khuyên dùng, Nổi bật, Bán chạy, Sale, Hot Deal, Mới nhất, Giảm 50%). Ô chọn kèm một nút `+` mở danh sách thêm/sửa/xóa tại dòng theo quyền CRUD danh mục; cả mẫu mặc định đều sửa/xóa được. Tên tối đa 40 ký tự ở FE và BE. Vẫn nhập nhãn riêng, bỏ nhãn và chọn màu riêng cho từng sản phẩm. Nhãn mẫu là nội dung gợi ý: sản phẩm lưu bản chụp chữ/màu trong JSON, không có FK, nên sửa/xóa mẫu không đổi ngầm sản phẩm đã lưu.
- Trang sản phẩm dùng chung bo góc, độ rộng, khoảng cách và hiệu ứng theo cấu hình; Không có tắt cả chuyển động ảnh/mũi tên. Bố cục carousel là dải thẻ cuộn ngang có snap. Tìm kiếm và danh mục công khai giữ qua F5 bằng `store_search`/`store_category`, không trùng query tab của form xem trước.
- FAB góp ý kéo thả không mở popup; bấm sau kéo hoạt động bình thường, gửi lỗi giữ nội dung. Avatar được quản trị tại cấu hình public_feedback_config bằng ảnh công khai trong thư viện.
- Telegram lưu đăng ký đang chờ qua F5. Xác nhận và tin thử qua outbox; queued khác sent. Bot chung qua ENV, không có token riêng theo người dùng.
- Báo cáo có biểu đồ toàn chiều ngang và xuất Excel/Word theo cùng kỳ/bộ lọc. Trang quyên góp có tổng quan, xu hướng, cơ cấu quà và bảng cá nhân theo kỳ ngày.

## Luồng và file chính

Select ngày/tháng/năm dùng search select như các ô chọn dùng chung: ô mở cao 40px; dropdown vừa nội dung khi ít mục, kể cả sau khi tìm kiếm hoặc không có kết quả. Danh sách dài giới hạn tối đa 320px, cuộn kết quả bên trong và không vượt viewport.

Khối Lịch hẹn & Nhắc trước chia hai cụm trên màn rộng: lịch/ngày/giờ bên trái, mốc nhắc trước bên phải; mobile xếp dọc, không kẻ viền trên cụm phải. Ngày/tháng/năm âm dùng `DaySelect` (1–30), `MonthSelect` (1–12) và `YearSelect` (1900–2100, gợi ý năm hiện tại ở đầu danh sách, vẫn giữ năm đã chọn). Ngày âm và giờ cùng hàng khi đủ chỗ, ngày/giờ dương ôm nội dung trong vùng tối đa 20rem. Chỉ hiện kết quả đổi ngày khi đã nhập. Ô phút giới hạn 10rem; ô mốc ngày chứa chip trong cùng khung nhập, Enter hoặc dấu phẩy để thêm, không có nút Thêm. Áp dụng chung cho khung giờ bản tin, mốc bảo hành/gia hạn trong cấu hình Trợ lý AI và thẻ văn bản.

Backend: các service Reminder/LunarCalendar, WorkspaceOptionReference, WorkspaceLookupReplacement, InvoiceTypeReplacement, NotificationService/Dispatcher, PublicSeoService, ReportQueryService/ReportExportService. Frontend tải dữ liệu qua React Query, service, apiClient; inline CRUD dùng InlineLookupSelect/InlineLookupManager và form nền tảng hiện có.

Ngoại lệ generateMetadata chỉ đọc endpoint public SEO an toàn, có cache backend; không chuyển cookie, không gọi resolve và không tăng click. Nội dung trang vẫn tải ở Client, có request trên Network. Sitemap chia phần 1.000 URL và loại trang nháp, link khóa/tắt/xóa/hết hạn; slug giữ nguyên case.

## Giới hạn và bảo trì

Xuất cần report.read + income.read. Portal luôn scope PERSONAL kể cả Admin; ADMIN cần manage_all, bỏ scope ở summary/monthly giữ hành vi cũ. XLSX tối đa 10.000 dòng, DOCX 1.000 dòng, 10 MB và 3 lượt/phút. File trả trực tiếp private/no-store; không xuất URL chứng từ. Tổng chỉ cộng AmountStatus.OK, tiền chưa biết để trống. Excel ghi chuỗi dạng text, không thực thi công thức từ nội dung người dùng.

Không gửi Telegram trực tiếp trong request/webhook. Dispatcher kiểm lại owner/chat/event/trạng thái trước gửi. Cấu hình avatar chỉ công khai URL ảnh hợp lệ; xóa/chuyển riêng tư làm mới cache sau commit. Danh mục lưu FK mới và snapshot legacy; không xóa các cột legacy trước khi rà toàn bộ caller.

Xem [plan](../plans/2026/11/29/portal-public-pages-bugfix-plan.md) và README các module để biết contract/migration; [kiến trúc hạ tầng](../architecture/infrastructure.md) quy định cache/free-tier.

Kiểm kê API ngoài: [external-api-inventory](../architecture/external-api-inventory.md). Phạm vi thư viện: ngày dương 1900–2100; ngày âm cuối năm 2100 sang 2101 không được hỗ trợ. Field `lunar_leap_policy` cũ vẫn đọc được cho tương thích nhưng không còn hạn chế kỳ lặp; form và AI không hỏi chính sách này. Kỳ mới vẫn sinh khi hoàn thành kỳ hiện tại theo luồng Nhắc việc sẵn có.

Shortcut Quy tắc phân loại của nền tảng cũng dùng `InlineLookupManager`: chỉ icon `+`, một màn thêm/sửa và danh sách, Sửa/Xóa từng dòng. Giữ regex tester và quy tắc nháp; bật/tắt trong form sửa, xóa nháp cũng có xác nhận. Dữ liệu danh sách dùng `listAll`; hook component gọi mutation module thay vì service trực tiếp.

## Danh mục dùng chung theo quyền CRUD

WorkspaceOption (7 nhóm), SubscriptionProvider, InvoiceType, ReminderTopic (gồm mục mặc định), Platform/ClassificationRule và PagePath dùng chung, không giới hạn theo owner. Mỗi thao tác vẫn cần quyền READ/CREATE/UPDATE/DELETE tương ứng. Không thêm field phạm vi hay migration mới; owner cũ giữ để truy vết. Thay thế danh mục không cấp quyền sửa dữ liệu nghiệp vụ của người khác. Common giữ ô nhập/nút trên một hàng ở desktop, không disable ô đang nhập khi lưu; sau thêm focus về ô tên; chọn Sửa focus vào tên ngay tại dòng, lưu/hủy trả focus nút Sửa; đóng trả focus về nút cộng.

## Thông báo kết quả thao tác

Mỗi lần lưu chỉ có một thông báo Sonner. Mutation chung phát thông báo chuẩn; form không báo lại. Thao tác nháp không gọi API vẫn có thông báo riêng của editor; lỗi nhập liệu giữ thông báo tại field/dòng. Các thao tác độc lập liên tiếp vẫn hiện kết quả riêng.

Toaster chung ở dưới phải để thông báo xếp chồng không chặn thanh nút Sửa/Lưu phía trên; mobile chừa khoảng 80px và safe area cho thanh điều hướng.

Form nhắc việc kiểm tối đa 12 mốc ngày nhắc trước, từng mốc từ 1–365, khớp validation API; vượt giới hạn báo ngay tại field và không gửi request.

Form dịch vụ định kỳ dùng shortcode chung cho Nhà cung cấp, Nhóm dịch vụ và Phương thức thanh toán (mẫu Tiền mặt/Chuyển khoản). Nhóm enum cũ được ghép vào danh mục thật để sửa được; không nhân đôi lựa chọn. Nút Thêm trong shortcode gửi form tạo, lỗi tên/URL giữ ngay dưới ô và không làm lệch hàng. Viền focus có khoảng đệm trong vùng cuộn để không bị cắt. URL quản lý dịch vụ bị khóa nhập và lấy từ Nhà cung cấp, có nút Mở nhanh ở tab mới (chỉ HTTP/HTTPS, noopener/noreferrer). Chỉ có quyền Sửa thì không hiện form thêm bị khóa.

Ngày cố định trong tháng dùng common DaySelect có lựa chọn “Theo ngày gia hạn tới”; ẩn với chu kỳ tuần/tùy chỉnh ngày. Tự động gia hạn chỉ ghi nhận cài đặt tại nhà cung cấp; theo dõi điều khiển nhắc hạn và chi phí dự kiến. Nhắc trước hạn nhập chip 0–365 ngày bằng Enter/dấu phẩy. Xem [báo cáo kiểm thử dịch vụ](../audit/subscription-crud-validation-test.md).


## Thiết bị: nguồn danh mục và form

Shortcut hãng/phân loại/trạng thái/kênh mua/loại BH dùng chung một màn CRUD. Lựa chọn chỉ là bản ghi DB,
không tự ghép enum chưa lưu. Migration workspace.0020 lưu danh mục mẫu, giữ chỉnh sửa/xóa cũ.
Form chính gồm định danh và mua hàng; cột phụ gồm BH và chứng từ riêng tư. Mobile một cột;
ngày/numeric có nhãn/lỗi tương ứng, tham chiếu danh mục mặc định lưu UUID, không mất nháp khi tiền tệ refetch.

## Két sắt: phân loại và nhập bí mật

Phân loại dùng common shortcut CRUD và chỉ chọn bản ghi DB. Migration workspace.0021 seed 6 mẫu; tạo mới chọn Tài khoản đang hoạt động qua UUID, không tạo lựa chọn giả từ enum. Sửa danh mục giữ nội dung form cha; lỗi FK gắn ngay ô Phân loại.

Form chia Thông tin bí mật và Phân loại & Ghi chú, trên mobile xếp dọc. Nhãn nhận Enter/dấu phẩy; bí mật che mặc định, tối đa 10000 ký tự theo API. Khi sửa, để trống bí mật để giữ nguyên; ghi chú không dùng để chứa mật khẩu/khóa. Quyền giải mã, nhật ký và owner isolation giữ nguyên.

## Thu nhập: form và shortcut Nền tảng

### Kiểm hồi quy danh mục và trang sản phẩm — 01/12/2026

- Nhà cung cấp và Loại hóa đơn chỉ đưa bản ghi DB vào danh sách chọn; snapshot cũ vẫn hiển thị qua placeholder nhưng không phải lựa chọn có thể chọn lại.
- Common danh mục chặn hai submit trong cùng lượt sự kiện. Enter trong ô nhập của dòng sửa gửi đúng form dù nút ✓ nằm ngoài form; đang lưu không gửi thêm, IME không bị chặn. Escape vẫn hủy nháp tại dòng; sau lưu trả focus về nút Sửa.
- Layout Links giữ thumbnail đủ 80px, không bị padding trong khung thu còn 76px. Các layout còn lại giữ cách hiển thị ảnh hiện có.

Form tạo giữ nháp khi tải lại tiền tệ/danh mục; mặc định tiền tệ gốc chỉ được điền khi ô trống. Lỗi API hiện tại ngày, tiền tệ, nền tảng, số tiền hoặc thuế tương ứng. Số tiền gốc và tỷ giá giữ chuỗi thập phân trong payload; ngày tra tỷ giá/thuế theo ngày đang hiển thị. Khối xem trước phân biệt đang tải/lỗi và kết quả chính thức khi lưu; ô khấu trừ tay đủ rộng trên cột phụ.

### Nền tảng dùng trang quản lý riêng

Nền tảng có nhiều cấu hình (tiền tệ, trạng thái, ghi chú, quy tắc và mốc thuế), nên form Thu nhập chỉ hiển thị ô chọn có tìm kiếm từ DB, không có nút `+` hoặc popup CRUD. Thêm/sửa nền tảng tại mục Nền tảng trong menu Tài chính. Không ẩn bớt trường để ép thành shortcut; shortcut chỉ cho danh mục đơn giản khoảng 2–3 trường cơ bản. Danh mục vẫn dùng chung theo quyền, khoản thu vẫn riêng theo owner.

### Trang sản phẩm, website và shop — chuẩn hóa ngày 30/11/2026

Khung **Xem trước trực tiếp** dùng trình duyệt iframe nội bộ, cùng renderer/font/CSS với trang công khai. Viewport nội dung cố định: điện thoại 390×844, tablet 768×1024, máy tính 1366×900 px. Khung thu phóng theo diện tích trống và hiện tỷ lệ; không dùng độ rộng cột biên tập làm viewport. Phóng to giữ nguyên thiết bị. Nháp truyền bằng `postMessage` cùng origin, không ghi DB hoặc đưa nội dung vào URL/storage. Tìm kiếm/lọc thuộc URL của iframe, được giữ giữa khung thường và cửa sổ phóng to; không thay URL biên tập. Escape trong khung đóng phóng to và trả focus; lỗi tải hiện nút thử lại sau 15 giây. Bản nháp không gửi phản hồi hoặc tải dữ liệu quyên góp thật. Nút **Mở trang đã lưu** mở URL công khai hiện có, tách biệt với nháp chưa lưu.

Route nội bộ `/{locale}/demo/page-preview` không có header/sidebar, không fetch bản ghi và không lập chỉ mục. Chỉ route này cho nhúng cùng origin (`SAMEORIGIN`, `frame-ancestors 'self'`); các route khác giữ `DENY`. Bên gửi/nhận kiểm cả `origin` và `source`. Chân trang nháp dùng chiều cao viewport như trang công khai.

Chia sẻ trong xem trước dùng URL trang đã lưu; trang mới chưa có URL thì khóa nút kèm hướng dẫn lưu trước, không sao chép đường dẫn iframe nội bộ.

- Tab **Sản phẩm & Liên kết** dùng chung cho ba loại nội dung: Sản phẩm, Website, Shop / Cửa hàng. Website/shop lưu `displayMode: "link"` cùng `linkType`; dữ liệu link cũ mặc định là website. Form và renderer chỉ hiện giá cho sản phẩm; CTA mặc định lần lượt là Xem/Mua sản phẩm, Truy cập website, Ghé cửa hàng. CTA và cách mở tab do người dùng đặt được giữ nguyên.
- Tab **Nền tảng & Website** quản lý cấu hình riêng trong `Page.content_config.platforms`. Thêm/sửa dùng đủ tên, website, màu, ảnh biểu tượng; mã và regex nằm trong phần nâng cao. Mã tự sinh từ tên; bỏ trống regex để nhận diện theo website chính. Khi đổi website, quy tắc tự động dùng website mới.
- Tất cả trường nền tảng nằm trong nháp tại dòng: Hủy/Escape bỏ đủ tên/mã/regex/màu/website/ảnh; Enter xác nhận dòng, không gửi form trang. Lỗi hiển thị ngay tại dòng, giữ nháp. Đổi mã cập nhật các mục tham chiếu; xóa có xác nhận, chuyển mục liên quan về Khác / Trực tiếp và giữ nội dung/URL.
- Xóa danh mục chuyển các mục liên quan về Không phân loại. Danh sách biên tập hiện tên danh mục/nền tảng, đúng tiền tệ và giá 0; website/shop không hiện giá.
- Bộ lọc công khai hiện số lượng ở cả Tất cả và từng danh mục, kể cả `(0)`; chỉ đếm nội dung đang hiển thị. Tổng Tất cả gồm cả nội dung không phân loại. Số lượng không thay đổi khi chọn danh mục hoặc tìm kiếm, đồng nhất với tổng hiện có.
- Tab chính và tab giao diện xuống hàng khi thiếu chỗ; giữ `tab`/`design` trong URL. Thẻ dùng cùng nền, bo góc, khoảng cách và hiệu ứng trên Grid/List/Links/Carousel. Giao diện → Thẻ & Hiệu ứng cho chọn 1 hoặc 2 cột trên điện thoại.
- Card sản phẩm ưu tiên ảnh: **Danh sách chi tiết** dùng ảnh vuông 96px, **Liên kết tối giản** dùng ảnh 80px. **Lưới/Carousel** dùng ảnh theo tỷ lệ (mặc định vuông, cao tối đa 256px), tên tối đa hai dòng và giá chính đậm theo màu nhấn. Trên ảnh chỉ giữ một nhãn nhỏ bên phải cao 16px, chữ 10px; nhãn riêng ưu tiên giảm giá. Nền tảng là dòng logo/tên nhỏ không viền trong phần thông tin, dưới ảnh ở Grid/Carousel và cạnh ảnh ở List/Links. Không lặp nhãn dưới tên hay trên nút. Thiếu/ẩn ảnh không giữ khung rỗng. **Thông tin hiển thị thêm** thu gọn tỷ lệ ảnh, hiệu ứng nền tảng, hiện nền tảng, giá gốc và giảm giá; giá gốc/giảm giá mặc định tắt.
- **Hiệu ứng nhãn** gồm Không hiệu ứng, Nhịp nhẹ, Rung nhẹ, Đổi màu, Nhấp nháy, Ánh sáng lướt; mặc định Nhịp nhẹ, chọn chung ở Thẻ & Hiệu ứng hoặc ghi đè từng sản phẩm. **Hiệu ứng nền tảng** dùng cùng bộ hiệu ứng, mặc định Ánh sáng lướt, chọn riêng qua `platformBadgeEffect`. Màu nhãn trong form thu gọn riêng. Hiệu ứng chỉ trên nhãn/nền tảng, chạy ba chu kỳ dưới 5 giây và tắt khi giảm chuyển động; hover thẻ tiếp tục theo lựa chọn hiện có. JSON xuất/nhập giữ `badge.effect`; backend chỉ nhận sáu enum, không nhận class/CSS tùy ý.
- Dòng nền tảng trong thông tin sản phẩm là nơi duy nhất hiển thị logo trên card công khai. Nút truy cập cao 40px lấy màu của nền tảng, không logo và giữ mũi tên chéo. `AFFILIATE_PLATFORM_BRANDS` cung cấp màu/logo local cho Shopee/TikTok Shop/Lazada/Tiki/Amazon; nơi bán riêng vẫn được đặt màu/icon riêng. Icon riêng lỗi chuyển sang logo sàn local. CTA dài có tooltip và nhãn truy cập đầy đủ; URL không hợp lệ khóa nút.
- **Chữ trên nút truy cập** trong form thêm/sửa có gợi ý hiện sẵn theo nền tảng và loại nội dung (`Mua tại Shopee`, `Mua tại TikTok Shop`, `Truy cập website`, `Ghé cửa hàng`…). Đổi sàn/nhận diện URL cập nhật nhãn tự động; chữ tự nhập được giữ qua các lần đổi sàn và metadata về muộn. Bấm **Dùng gợi ý** để trở lại nhãn tự động và focus ô nhập. Nhãn lưu khớp mặc định được xem là tự động khi mở lại; nhãn riêng được giữ. `getAffiliateButtonLabel` dùng chung cho form và card, không đổi schema dữ liệu.
- Xuất/nhập JSON giữ loại nội dung, USD/VND, giá 0, CTA và cách mở liên kết. Popup nhập và sửa nội dung có header/footer cố định, chỉ thân cuộn. Thay đổi tại các tab chỉ ghi DB sau khi bấm **Lưu** trang.

Feed Donate công khai giới hạn trang tối đa 10000 (400 khi vượt); sitemap phần vượt giới hạn trả 404. Giới hạn được áp trước truy vấn PostgreSQL, không ảnh hưởng quy tắc ẩn tiền/bình luận và phạm vi trang công khai. HTML email gửi cảm ơn được lọc qua parser allowlist, gồm cả URL đã mã hóa entity và handler không có dấu nháy.

Xuất CSV ở bảng Thu nhập giữ từ khóa tìm kiếm, người dùng và các bộ lọc đang chọn, bỏ phân trang để xuất toàn bộ kết quả khớp trong phạm vi quyền. Bộ lọc không hợp lệ trả lỗi. Nút xuất khóa khi đang tải; lỗi mạng hoặc dịch vụ cho phép thử lại và không tải tệp lỗi. Tệp đi qua API client để tự làm mới phiên khi cần; phạm vi cá nhân trong Portal vẫn cố định theo tài khoản đang đăng nhập. CSV gồm dòng tiêu đề và dòng tổng kể cả khi không có giao dịch khớp.

Lịch tổng hợp trong Portal hiện giờ Việt Nam cho thu nhập, phân biệt đang tải/lỗi/không có sự kiện và có nút thử lại. Ngày query không tồn tại được thay bằng ngày hiện tại; loại trùng không làm mất lựa chọn cuối. Đổi trạng thái nhắc việc khóa thao tác khi chờ, báo lỗi có thể thử lại và chỉ gạch ngang nhắc việc đã hoàn thành.

Tổng quan Portal lấy tổng số trang từ metadata phân trang, tổng link/click và nhóm link nhiều lượt truy cập từ API thống kê cá nhân; danh sách gần đây vẫn chỉ tải 5 dòng mỗi loại. Tổng không bị cắt ở 5 và biểu đồ không lấy nhầm top trong trang gần đây. Mỗi nhóm giữ trạng thái đang tải/lỗi/không có dữ liệu; khi lỗi số liệu hiện — và có thể thử lại. Sao chép link chỉ báo thành công sau khi clipboard xác nhận, lỗi được thông báo để thử lại. Welcome hiển thị fullname (username), nút dùng chiều cao chuẩn hệ thống và icon có nhãn truy cập.

### Vòng đời hộp thêm nội dung Affiliate

Hộp thêm/chỉnh sửa nội dung giữ chiều cao 90svh, header/footer đứng yên và chỉ thân cuộn. Nhóm chế độ/nguồn ảnh co trong lưới hai cột trên mobile, nút cao 40px, đọc được trạng thái chọn qua aria-pressed; ô URL ảnh có nhãn liên kết. Hủy hoặc đóng hộp rồi mở lại tạo nháp mới, reset chế độ/nguồn ảnh; khi sửa thì nạp lại bản ghi gốc. Metadata trả về từ lượt đã đóng không điền nháp mới, kể cả nhập lại cùng URL; giá 0 hợp lệ vẫn được điền/lưu.

Các shortcut danh mục dùng callback tải lại tại chỗ khi query lỗi. Snapshot chưa có FK giữ ở nhãn giữ chỗ, kể cả khi trùng tên/mã một mục DB; chọn hoặc tạo thành công mới gắn UUID vào form. Chủ đề nhắc việc chặn submit/xóa trùng ngay trong lượt sự kiện, không chỉ đợi state pending của render sau.

Metadata ReminderTopic ghi rõ nguồn tạo thay vì phạm vi cá nhân. Migration `0023_reminder_topic_shared_metadata` chỉ cập nhật state help_text, SQL no-op. Phân giải tên chủ đề cho Trợ lý ưu tiên tên khớp chính xác trước khớp một phần; giữ danh mục dùng chung, một query, tên rỗng không truy vấn.

Shortcut Đường dẫn nhận trạng thái query và callback tải lại từ cả form Trang và popup tạo Trang. Lỗi tải không bị hiển thị thành danh mục rỗng; retry giữ lựa chọn/nháp. Submit form con luôn preventDefault và stopPropagation trước khi khóa tác vụ, kể cả lần gửi trùng bị bỏ qua.

Popup tạo Trang dùng hook riêng và cấu hình loại trang trong constants. Chỉ tự chọn Đường dẫn đang bật; lần tạo trùng bị bỏ qua ngay trước validate/lưu, lỗi giữ nháp và lựa chọn cho lần thử lại.

Form hóa đơn Portal giữ nguyên nháp và tiền Decimal khi thêm loại chứng từ làm query tải lại. Tệp đã gắn luôn là chứng từ riêng tư với URL kiểm quyền; đổi hóa đơn thay metadata tệp theo UUID mới. Lỗi ngày/loại chứng từ hiện tại ô nhập và cho sửa/lưu lại; snapshot quy đổi vượt precision bị từ chối trước ghi DB. Xem chi tiết tại [module Tài chính](../modules/finance/README.md).

Trang ủng hộ công khai chỉ dùng người nhận được cấu hình. Danh sách QR hoặc mức tiền rỗng được giữ nguyên; chưa có phương thức thì hiển thị trạng thái trống, không dựng mã nhận tiền mẫu. Editor và renderer dùng cùng chuyển đổi tài khoản legacy.
