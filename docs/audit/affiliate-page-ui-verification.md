# Kiểm tra trang sản phẩm và danh mục nhãn — 30/11/2026

Phạm vi: trang `/p/tech-setup`, form sửa trang sản phẩm và popup Nhãn có sẵn. Dùng lại
WorkspaceOption/InlineLookupSelect, giữ nội dung trang đã lưu. Có kiểm tra và xem ảnh local tại
375/768/1366px, form desktop và popup danh mục mobile.

| Khu vực | Kết quả |
| --- | --- |
| Nhãn mặc định | 7 bản ghi DB nhóm PAGE_BADGE, migration 0022; tên tối đa 40 ký tự ở cả FE/BE |
| CRUD nhãn | Thêm, sửa ngay tại dòng, Enter, Escape hủy, chọn, xóa và F5 đã kiểm trên DB thật |
| Quyền | 401/403; người có quyền CRUD sửa/xóa được nhãn do người khác tạo; lọc đúng nhóm |
| Seed | ID ổn định; chạy lại không tạo lại mẫu đã sửa hoặc xóa mềm |
| Nháp sản phẩm | Chọn nhãn → Lưu thay đổi sản phẩm → Lưu trang → F5 giữ chữ nhãn; mẫu danh mục không đổi ngầm sản phẩm đã lưu |
| Popup | Header/nút Hủy-Lưu cố định, phần thân cuộn; popup danh mục lồng giữ nháp và focus; Escape hủy dòng không đóng popup |
| Các tab | Sản phẩm & Liên kết, Danh mục, Nơi bán, Giao diện, Cài đặt, Lịch sử; giữ nút Quay lại |
| Giao diện | 4 tab con, lựa chọn thẻ/khung và sáng/tối; lưu tab qua F5 |
| Renderer | 4 bố cục gồm carousel cuộn ngang; 6 bề mặt, bo góc, 6 hover, Không có và giảm chuyển động |
| Responsive | Không tràn ngang tại 375/768/1366px; hai thẻ cùng hàng không bị lệch khoảng cách; filter xuống dòng, đủ vùng bấm |

Đã sửa nguyên nhân bo góc/độ rộng bị ghi đè, hover ảnh/mũi tên riêng, carousel bị rơi vào grid,
khoảng cách dọc dùng sai trong grid và filter cuộn khuất. Tìm kiếm/danh mục lưu trong URL
`store_search`/`store_category`. Màu nhãn mặc định và chữ nơi bán có tương phản tốt hơn;
cấu hình màu riêng của sản phẩm vẫn được giữ.

Kiểm thử: 13 pytest (CRUD/list/seed/OpenAPI, PostgreSQL local `--reuse-db`), 31 Vitest (7 file),
4 Playwright trong `affiliate-labels.spec.ts`. Spec dùng bản ghi Page độc lập; CRUD danh mục đi qua
API/DB thật và xóa các nhãn QA khi kết thúc. API types đã sinh lại; ruff/mypy và ESLint đạt.
Ở lượt kiểm UI ban đầu, typecheck còn lỗi có sẵn tại `tests/unit/attachment-detail-dialog.test.tsx:143` (`exact` không thuộc
`ByRoleOptions`), ngoài phạm vi task.

Đối chiếu probe: giữ hover theo lựa chọn của chủ trang; Không có/giảm chuyển động được kiểm riêng.
Cảnh báo chuyển động của FAB góp ý thuộc widget chung, không phải hiệu ứng sản phẩm. Các mục giá/tên/CTA
là nội dung sản phẩm thật; tên dài và CTA được giới hạn dòng trong thẻ, liên kết giữ tên đầy đủ.
Độ rộng áp đúng giá trị ghi trên ô chọn: nhỏ gọn 448px, tiêu chuẩn 576px, rộng 896px.

## Rà soát bổ sung nền tảng và cách hiển thị nội dung — 30/11/2026

Đã mở đủ 6 tab chính (Sản phẩm & Liên kết, Danh mục, Nền tảng & Website, Giao diện, Cài đặt, Lịch sử thay đổi) và 4 tab giao diện trên bản ghi thật người dùng cung cấp. Các thử nghiệm sửa/lưu dùng Page QA độc lập; bản ghi thật không bị thay đổi.

| Khu vực | Kết quả bổ sung |
| --- | --- |
| Nền tảng | Cùng form đầy đủ khi thêm/sửa, website/màu/ảnh cơ bản và mã/regex nâng cao; Hủy đủ trường, Enter/Escape, focus về nút Sửa, lỗi tại dòng, chỉ một dòng sửa |
| Tham chiếu | Đổi mã giữ liên kết mục; xóa có xác nhận, đưa mục về custom; xóa danh mục đưa mục về Không phân loại |
| Phân loại | Sản phẩm, Website, Shop; link cũ là Website; ẩn giá cho liên kết, CTA phù hợp; giữ CTA tùy chỉnh và cách mở tab |
| Nhập/xuất | Tải JSON thật rồi nhập lại; giữ website/shop, USD, giá 0, CTA và mở cùng tab |
| Hiển thị | Cùng bề mặt/bo góc/hover ở 4 bố cục; khoảng cách grid và kích thước carousel; tùy chọn 1–2 cột điện thoại; tab xuống hàng |
| DB local | Tạo Page nháp qua API thật, lưu nền tảng và đổi loại thành Website qua UI, F5 và GET xác nhận dữ liệu; xóa Page QA sau test |
| Trạng thái | Chỉ xem khóa thêm/sửa; validate trùng mã, regex, URL và màu; giữ nháp khi lỗi |
| Giao diện thật | Đã chụp và xem ảnh form desktop/mobile, popup sửa, trang công khai 375/768/1366px; không tràn ngang, không có lỗi JS hoặc API utilities thất bại trong lượt kiểm cuối |

Test liên quan: 52 Vitest (8 file, gồm test quy ước) và 8 Playwright (2 spec: `affiliate-content.spec.ts`, `affiliate-labels.spec.ts`). ESLint các file sửa đạt. Typecheck ở lượt kiểm UI ban đầu chỉ còn lỗi có sẵn tại `attachment-detail-dialog.test.tsx:143` về `ByRoleOptions.exact`. Các API route/schema không đổi; `linkType` là dữ liệu JSON nội dung.

Ảnh local ở `.playwright-cli/actual-*.png` và `frontend/.playwright-cli/content-*-mobile.png`; Playwright có ghi nhận cảnh báo preload CSS của Next dev khi Fast Refresh. Không coi cảnh báo phát triển này là lỗi API/render. Kiểm tra DB dùng trang nháp local và dọn sau test; các tổ hợp bố cục dùng API fixture để không sửa trang công khai thật.

Đối chiếu probe cuối (`.playwright-cli/affiliate-final-probe/report.json`):

| Mã đo | Đối chiếu và xử lý |
| --- | --- |
| P1 | Hover nâng thẻ là cấu hình đang được chủ trang chọn. Giữ lựa chọn này; E2E kiểm riêng Không có và giảm chuyển động, không còn chuyển động ảnh/mũi tên độc lập. |
| P2 | Hover scale của nút Góp ý & Báo lỗi thuộc widget chung, ngoài phần nội dung/form Page đang sửa. Không thay cấu hình widget trong task này. |
| P3 | Cảnh báo transition của cùng FAB Góp ý, cùng phạm vi ngoài như P2; không phát sinh từ thẻ sản phẩm/website/shop. |

Các cảnh báo khác đã xem ảnh: nhãn trên ảnh và nhãn nền tảng ở thân thẻ có mép khác nhau theo vị trí; số dòng của thẻ thương mại gồm tên/giá/nút/nhãn, không phải danh sách kèm chi tiết; viền dùng token theme hiện có. Tên dài giới hạn hai dòng, CTA website cho xuống dòng; có lựa chọn một cột cho thẻ rộng trên điện thoại.

Cập nhật commit-push 30/11/2026: lỗi ByRoleOptions.exact đã được sửa; typecheck và production build toàn dự án đạt. Chi tiết: [kiểm tra CI](commit-push-verification-2026-11-30.md).
