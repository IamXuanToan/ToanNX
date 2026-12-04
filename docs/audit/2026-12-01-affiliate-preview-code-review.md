# Review công cụ tài liệu, Affiliate, xem trước và shortcut — 01/12/2026

## Phạm vi và giới hạn

- Hai commit `fca6d8f`, `3753bd6` (109 file), caller/common/test liên quan và inventory toàn bộ shortcut danh mục theo skill `review-code`.
- Tracker đã đọc trục code; không mở rộng sang toàn bộ khoảng 950 file đang chờ từ các task trước. Không đóng dấu cả repo hoặc cả hai commit từ kết quả test.
- Kiểm cấu trúc docstring trên 52 source Python/TS thuộc phạm vi hai commit và sửa review: không còn phát hiện cấu trúc. Đã đọc source để đối chiếu các phát hiện dưới đây; số 52 không đại diện cho audit thủ công toàn bộ repo.
- Graph tồn tại nhưng CLI `graphify` không có trong PATH; định vị caller bằng `rg`, không sinh lại graph.
- Không đổi API/model/migration, không chạy full suite hoặc build toàn repo trong lượt review. CI đầy đủ ở lượt commit/push trước không được tính là chạy lại trong lượt này.

## Lỗi đã sửa

| Mã | Mức | Vị trí | Bằng chứng, tác động và sửa |
| --- | --- | --- | --- |
| R1 | P2 | `frontend/src/modules/workspace/components/subscription-provider/hooks/use-subscription-provider-select.ts`, `frontend/src/modules/finance/components/invoice-type/hooks/use-invoice-type-select.ts` | Hai hook ghép `legacy:*` vào options, cho chọn enum/snapshot như bản ghi thật. Bỏ lựa chọn ảo; chỉ dùng `ref:UUID` của DB, giữ snapshot bằng placeholder. Test DB trống, refetch, chọn đúng ID và sửa dòng khác đạt. |
| R2 | P2 | `frontend/src/shares/components/common/hooks/use-inline-lookup-select.ts` | Hai submit trong cùng lượt sự kiện đi qua state `pending` chưa render và gọi `onSave` hai lần. Ca hồi quy thất bại trước sửa; khóa đồng bộ bằng ref dùng chung cho lưu/xóa, giải phóng trong finally. |
| R3 | P2 | `frontend/src/shares/components/common/hooks/use-inline-lookup-manager.ts`, `inline-lookup-manager.tsx` | Trên browser thật, Enter không lưu dòng Nhà cung cấp có hai ô text/URL và nút ✓ ngoài form. Common gửi đúng form đang sửa, kiểm quyền dòng, bỏ qua IME/textarea/form khác. Test và browser xác nhận Enter lưu một lần, trả focus về Sửa. |
| R4 | P3 | `frontend/src/modules/utilities/components/page/affiliate-product-card.tsx` | Ba E2E Links thất bại: thumbnail 76px thay vì 80px do padding. Bỏ padding riêng cho Links; giữ assertion 80px, 19 E2E Links/card đạt sau sửa. |
| R5 | P2/P3 | `scripts/check-code-docs.py` | Annotation chuỗi `"None"` bị coi là trả dữ liệu; lỗi ghi report ngoài try gây traceback/mã 1 thay vì lỗi công cụ 2. Chuẩn hóa annotation và bắt lỗi ghi report, thêm hai ca hồi quy. |
| R6 | P3 | `frontend/tests/e2e/affiliate-labels.spec.ts` | Manager bị ẩn khỏi cây accessibility khi alertdialog mở, nên đếm dòng bằng 0 chưa chứng minh DELETE xong. Chờ response DELETE 204, xác nhận dialog trở lại rồi kiểm DB. Kiểm theme chuyển sang frameLocator vì renderer nằm trong iframe. Không nới assertion dữ liệu hoặc theme. |
| R7 | P2 | `frontend/src/modules/finance/components/platform/platform-table.tsx`, `platform-rules-dialog.tsx` | Popup toàn bảng luôn tạo trigger rời dù chưa chọn nền tảng; có thể mở nháp không có callback lưu và báo thành công giả. Đưa popup vào cell từng dòng, truyền đúng platformId và test ID của dòng. Unit test kiểm không có trigger rời và đúng quyền/ID; browser có 14 trigger/14 dòng, đóng trả focus đúng dòng. |

Đã bổ sung JSDoc cho named handler/cell bị thiếu trong file sửa; cập nhật catalog và tài liệu chức năng/module.

## Quyết định ngoại lệ đã chốt

Người dùng chọn giữ popup `PagePath` và `ClassificationRule` theo nền tảng dù vượt 2–3 trường. Giữ form đầy đủ, regex tester và quy tắc nháp khi có. Đã ghi ngoại lệ đúng phạm vi vào `docs/rules/frontend.md`, `.agents/rules/21-frontend-ui.md`, checklist, `AGENTS.md`, `CLAUDE.md`, `prompt.md` và hai bản skill review-code; sinh lại rule Claude. Cổng `check-workflow-skills.py` kiểm ngoại lệ không bị bỏ khỏi rule nguồn. Không mở lại popup CRUD Platform trên form Thu nhập.

## Inventory shortcut theo từng vị trí

“Đạt” trong bảng là phần bằng chứng đã nêu; giới hạn ngôn ngữ/quyền/bảo mật cuối báo cáo vẫn áp dụng. Không dùng kết quả common để suy ra mọi caller đã kiểm động đầy đủ.

| Module / màn / field | Caller → common → API | Bằng chứng | Kết quả |
| --- | --- | --- | --- |
| Workspace / Thiết bị / Hãng sản xuất | `asset-form` → `WorkspaceOptionSelect` → `/workspace/workspace-options` kind ASSET_BRAND | UI thật: thêm, sửa Enter, hủy Escape, reload, xóa; focus. API test workspace_option. | Đạt CRUD local VI |
| Workspace / Thiết bị / Phân loại | Cùng caller/common, kind ASSET_CATEGORY | UI CRUD/reload/focus; test workspace-option-db, asset-form-state. | Đạt CRUD local VI |
| Workspace / Thiết bị / Trạng thái | Cùng caller/common, kind ASSET_STATUS | UI CRUD/reload; kiểm lại focus sau khi pending kết thúc. | Đạt CRUD local VI |
| Workspace / Thiết bị / Kênh mua | Cùng caller/common, kind ASSET_PURCHASE_CHANNEL | UI CRUD/reload/focus; API test workspace_option. | Đạt CRUD local VI |
| Workspace / Thiết bị / Loại bảo hành | Cùng caller/common, kind ASSET_WARRANTY_TYPE | UI CRUD/reload/focus; API test workspace_option. | Đạt CRUD local VI |
| Workspace / Dịch vụ / Nhà cung cấp | `subscription-form` → `SubscriptionProviderSelect` → `/workspace/subscription-providers` | UI thật hai ô text/URL, Enter/Escape, focus, reload, xóa; test shared-catalog-options và API CRUD/replace. | Đã sửa R1/R2/R3 |
| Workspace / Dịch vụ / Nhóm dịch vụ | `subscription-form` → `WorkspaceOptionSelect` → workspace-options kind SUBSCRIPTION_CATEGORY | UI CRUD/reload/focus; test subscription-form và workspace-option-db. | Đạt CRUD local VI |
| Workspace / Dịch vụ / Phương thức thanh toán | Cùng caller/common, kind PAYMENT_METHOD | UI CRUD/reload/focus; API test workspace_option. | Đạt CRUD local VI |
| Workspace / Két sắt / Phân loại | `vault-item-form` → `WorkspaceOptionSelect` → workspace-options kind VAULT_CATEGORY | UI CRUD/reload/focus; test vault-form-state. Không nhập/lưu bí mật thật. | Đạt CRUD local VI |
| Workspace / Nhắc việc / Chủ đề | `reminder-form` → `ReminderTopicSelect` → `InlineLookupManager` → `/workspace/reminder-topics` | UI tạo/sửa bằng Enter/reload/xóa/focus với QA; API test topic CRUD. Không tạo nhắc việc/gửi thông báo. | Đạt CRUD local VI |
| Finance / Hóa đơn / Loại | `invoice-form` → `InvoiceTypeSelect` → `/finance/invoice-types` | UI CRUD/reload/focus; test shared-catalog-options và API CRUD/replace. Không tạo chứng từ thật. | Đã sửa R1/R2/R3 |
| Utilities / Sản phẩm / Nhãn có sẵn | `quick-add-modal` → `WorkspaceOptionSelect` → workspace-options kind PAGE_BADGE | E2E affiliate-labels dùng API danh mục thật, parent page mock: thêm/sửa/hủy/chọn/F5/xóa, giữ nháp, maxlength 40. | Đạt sau sửa test R6 |
| Utilities / Tạo trang / Đường dẫn giữa | `page-create-dialog` → `PagePathSelect` → `InlineLookupManager` → `/utilities/page-paths` | UI CRUD/Enter/reload/xóa QA trong popup lồng; API page_path CRUD. | Đạt luồng hiện có; ngoại lệ đã chốt |
| Utilities / Editor trang / Đường dẫn giữa | `page-form` → cùng common/API | Mở popup tại tab Cài đặt của nháp QA, có đúng một form; dùng chung contract CRUD đã kiểm ở wizard. Nháp QA đã xóa. | Đạt wiring; chưa lặp CRUD toàn bộ tại editor |
| Finance / Form Nền tảng / Quy tắc | `platform-form` → `PlatformRulesDialog` → `InlineLookupManager` → `/finance/classification-rules` | Unit platform-rules-dialog và platform-form-retry kiểm nháp/Alt+R/retry; source đọc theo luồng. | Đạt test nháp; chưa lặp CRUD DB thật tại form |
| Finance / Bảng Nền tảng / Quy tắc từng dòng | `platform-table` → cùng common/API | Unit platform-rules-entrypoints; browser kiểm 14 nút đúng 14 dòng, popup đúng nền tảng, không trigger rời, khôi phục focus. | Đã sửa R7; chưa tạo/xóa quy tắc DB thật |

Phân biệt: danh mục/nền tảng nằm trong contentConfig của một trang là nội dung trang, không phải danh mục DB dùng chung; quản lý thư mục Thư viện là tài nguyên phân cấp, không phải shortcut danh mục đơn giản. Form Thu nhập giữ search select nền tảng, không thêm popup CRUD.

## Kiểm tra đã chạy

- Backend: 69 test đạt tại 20 file API/validator liên quan (workspace_option, subscription_provider, invoice_type, reminder_topic, page_path, page_update, style_config_validator), PostgreSQL local và `--reuse-db`.
- Công cụ Python: 6 unittest đạt; Ruff format/lint đúng file sửa đạt.
- Frontend: 89 test/16 file common, caller, Affiliate và công cụ đạt; thêm 4 test/3 file Platform đạt. Tổng 93 test/19 file khác nhau.
- E2E: 42 ca thuộc 5 spec Affiliate/nút/Links/card/preview/footer; lượt đầu 3 ca Links lỗi, kiểm lại 19 ca Links/card đều đạt. Thêm 4 ca affiliate-labels; lượt đầu 2 lỗi test R6, kiểm lại 4/4 đạt. Tổng 46 ca khác nhau đạt sau sửa.
- Browser thật qua playwright-cli: mobile 375px, CRUD/reload của 10 vị trí cơ bản + Chủ đề/Đường dẫn, focus và screenshot đã xem. E2E kiểm cả desktop, sáng/tối, giảm chuyển động, viewport iframe, nháp không gọi API ghi, ranh giới origin/source và header nhúng.
- ESLint/Prettier đúng file sửa, typecheck toàn FE đạt. AST 52 source không thiếu cấu trúc. Rule sync 16 rule và parity 13 skill đạt.
- Đã xóa dữ liệu QA danh mục/đường dẫn/trang nháp do lượt này tạo qua API/UI; các spec nhãn tự dọn ID đã tạo. Không xuất bản trang, không gửi thông báo bên thứ ba. Browser review đã đóng; file helper/config tạm đã dọn.

## Phần chưa xác minh

- Chưa rà toàn repo hoặc toàn bộ backlog tracker; không đánh PASS những file/caller chỉ đọc lướt hoặc chưa kiểm đủ.
- Chưa lặp đầy đủ mỗi caller với mọi vai trò RBAC, vi/en và cả hai theme trên trình duyệt. Có test âm/quyền API và common readonly; không thay cho ma trận UI mọi tài khoản.
- Chưa đo Lighthouse, bundle hoặc query/request performance mới; không tuyên bố cải thiện hiệu năng từ đọc source. Không gọi dịch vụ SePay hoặc thao tác production.
- Console dev có cảnh báo preload/HMR; một số lần hết access token xuất hiện 401 `/auth/me` rồi refresh tiếp tục thành công. Không thấy crash JS trong luồng đã kiểm; không coi đây là kiểm bảo mật toàn hệ thống.
- Các bản sửa review chưa stage/commit/push.
