# Kế hoạch kho mẫu tài liệu và xuất báo cáo theo phiên bản

- Trạng thái: **Nháp — đủ để review thiết kế, chưa triển khai**
- Ngày lập và mốc tra cứu: **04/12/2026**, múi giờ nghiệp vụ `Asia/Ho_Chi_Minh`.
- Workflow: `tnx-create-plan`; phần UX tham khảo `ui-ux`, nhánh phân tích sản phẩm chưa dựng.

Tài liệu kèm theo: [Khảo sát mẫu thuế và danh mục mẫu dự kiến](tax-form-template-research.md).

## 1. Mục tiêu và cách sử dụng đề xuất

Xây một kho mẫu tài liệu dùng chung, có **type nghiệp vụ**, phiên bản áp dụng theo kỳ/năm, trường trộn lấy từ hệ thống hoặc do người dùng khai báo. Finance là nơi tích hợp đầu tiên; module khác dùng lại engine mà không tạo model mẫu riêng. Người quản lý soạn bố cục trong Word/Excel, upload lên hệ thống, ánh xạ trường qua UI. Khi xuất, hệ thống tạo form hỏi phần còn thiếu như tên người nộp thuế, địa chỉ, năm, cơ quan thuế, chữ ký dạng tên người ký; người dùng xem lại rồi tải Excel, Word hoặc PDF.

Ví dụ: Báo cáo → năm 2026 → tất cả nền tảng hoặc các nền tảng được chọn → chọn bộ mẫu → nhập thông tin còn thiếu → xem trước → tải các định dạng. Lần sau đổi năm chỉ chọn phiên bản phù hợp; không sửa code bố cục cũ. **Một năm có thể có nhiều phiên bản**, không khóa thiết kế vào một template cho một năm.

Trong phạm vi:

- Mẫu báo cáo thu nhập nội bộ, mẫu hỗ trợ lập hồ sơ thuế cá nhân/cá nhân kinh doanh, bộ trường có kiểu, bảng lặp, phiên bản bất biến sau công bố, bản xuất có snapshot.
- Mẫu dùng chung do người có quyền quản trị cấu hình và mẫu cá nhân do từng người tự upload; nguồn mẫu và quyền sử dụng được tách khỏi quyền dữ liệu báo cáo.
- Xuất chung toàn bộ tập dữ liệu hoặc theo một/nhiều nền tảng; có lựa chọn xuất một báo cáo tổng hợp hoặc tách thành nhiều tệp theo nền tảng.
- File XLSX/DOCX/PDF mẫu tải về để chỉnh; bộ mẫu khởi tạo có hướng dẫn, dữ liệu giả, bảng ánh xạ và ảnh kiểm chứng.
- Lưu bản nháp xuất để không phải nhập lại khi đổi bước; không lưu PII vào URL/localStorage.

Ngoài phạm vi lần đầu: tự nộp eTax/HTKK, XML thuế, ký số/chữ ký viết tay, tính đầy đủ nghĩa vụ thuế, đồng bộ hồ sơ từ cơ quan thuế, OCR PDF scan, editor thay thế Word/Excel, chuyển đổi mọi tài liệu Office bất kỳ, tự thêm nguồn dữ liệu truy vấn SQL từ UI. Việc xuất tệp **không** có nghĩa hồ sơ đã nộp hoặc đã được cơ quan thuế chấp nhận.

Yêu cầu trong cuộc trò chuyện là yêu cầu tính năng; không thay đổi rule chung của repo trong lần lập plan này.

## 2. Các quyết định thiết kế

Người dùng cho phép chọn giải pháp và dùng thư viện. Các đề xuất dưới đây làm cơ sở review; không cài dependency hoặc dựng hạ tầng ở giai đoạn plan.

| Mã | Lựa chọn và đánh đổi | Đề xuất | Điều kiện triển khai |
| --- | --- | --- | --- |
| D1 | Upload Office giữ bố cục / tự xây editor trên web linh hoạt nhưng tốn công và dễ lệch in | **Upload file + UI ánh xạ**, form nhập giá trị sinh từ schema | Mặc định đề xuất |
| D2 | Một tệp nguồn tự chuyển sang mọi định dạng / một bộ mẫu có tài sản riêng cho từng định dạng | **Một bộ mẫu, chung schema và snapshot, tài sản XLSX/DOCX/PDF riêng**. Tránh hứa chuyển Excel thành Word giữ nguyên trang | Cần chấp nhận việc mẫu tùy chỉnh muốn đủ 3 định dạng phải cung cấp đủ 3 tài sản |
| D3 | PDF qua LibreOffice/Gotenberg / PDF nền + overlay nội bộ | **PDF nền + `reportlab`/`pypdf`**, không thêm dịch vụ ngoài; báo cáo nội bộ nhiều trang dùng layout PDF được code kiểm soát | Spike bắt buộc về font, tọa độ, tràn ô, bộ nhớ; xem §7 |
| D4 | Một bảng chứa mọi thứ / family + version + asset + export | **Một model nghiệp vụ dùng chung `DocumentTemplate`**, thêm các bảng phụ để version, file và snapshot không đè nhau | Không dùng bảng template riêng cho Finance; xem §5 |
| D5 | Tự suy thuế từ dòng tiền / hỗ trợ điền biểu mẫu và nhập phần thiếu | **Hỗ trợ lập hồ sơ**, không tự suy nghĩa vụ thuế từ `tax_rate`/`gross_amount` | Mẫu pháp lý chỉ công bố sau xác minh từng chỉ tiêu |
| D6 | Chỉ mẫu chung / chỉ mẫu cá nhân / cả hai | **Cả hai**, template hệ thống Portal chỉ thấy loại tài liệu được công bố cho Portal; không thấy mẫu vận hành Admin | Quyền công bố riêng, không nằm trong MEMBER |
| D7 | Chỉ năm / kỳ + đối tượng + hiệu lực + lộ trình triển khai | **Rule chọn phiên bản có cấu trúc**, cho người dùng chọn trong các mẫu hợp lệ khi có nhiều ứng viên | Không tự chọn “mới nhất” khi chưa xác minh chuyển tiếp |
| D8 | Nộp toàn bộ dữ liệu / chia từng nền tảng | UI phân biệt **phạm vi dữ liệu** và **cách đóng gói tệp**; mẫu hồ sơ năm có thể cấm phạm vi một nền tảng | Không gắn nhãn tờ khai năm đầy đủ cho báo cáo bộ phận |

### Dependency mới và phương án thay thế

| Gói/tài sản | Mục đích | Thay thế đã có và lý do chưa đủ | Chi phí/điều kiện |
| --- | --- | --- | --- |
| `docxtpl` + `Jinja2` khai dependency trực tiếp nếu import trực tiếp | Trộn DOCX, bảng lặp, giữ style | `python-docx` đã có, nhưng tự replace run rất dễ mất định dạng/tách token | Spike sandbox + AST allowlist, pin phiên bản qua lockfile; không mở Jinja tùy ý |
| `reportlab` | Tạo lớp chữ PDF, embed font, layout báo cáo nội bộ nhiều trang | Chưa có PDF renderer trong BE | Đo kích thước package/cold start, chỉ nạp khi render PDF |
| `pypdf` | Đọc kích thước trang, ghép lớp dữ liệu vào PDF nền | `python-docx`/`openpyxl` không xử lý PDF | Parse không đồng nghĩa file an toàn; kiểm cấu trúc/chặn nội dung chủ động |
| Font Unicode có giấy phép phân phối, đề xuất Noto Sans bản tĩnh | Tiếng Việt nhất quán trên server không cài Office | Font Office trên máy người soạn không tồn tại mặc định trên Vercel | Lưu license, checksum, font regular/bold; đối chiếu form dùng Times nếu cần |
| Không thêm gói FE ở MVP | Form, bảng ánh xạ, upload và xem thử | React Hook Form, Zod, shadcn, TanStack Query đã có | PDF có nút mở/tải thử và render trang kiểm chứng khi phát triển; editor tọa độ nhập số, không cần canvas kéo thả |

Gotenberg/LibreOffice là phương án D3 mở rộng, **không bắt buộc để có PDF**. Nếu sau này muốn upload một DOCX rồi bấm PDF ngay: cần dịch vụ chuyển đổi tách biệt có auth, font được kiểm soát, chặn egress và hợp đồng bảo vệ dữ liệu. Không nhúng binary LibreOffice vào Vercel và không gửi chứng từ sang dịch vụ public miễn phí. Không chốt SLA/chí phí của dịch vụ này khi chưa benchmark và duyệt.

## 3. Hiện trạng đã kiểm chứng và tái sử dụng

Đã đối chiếu `SYSTEM_CONTEXT.md`, rule common/backend/frontend/git, common catalog, kiến trúc hạ tầng/xác thực/phân quyền/i18n/testing, các mô tả permission/table/navigation/attachment/web-push và `DESIGN.md`.

| Source hiện có | Hành vi đã thấy | Hướng tích hợp |
| --- | --- | --- |
| `backend/app/finance/views/report_export_view.py` | `GET /finance/audit/export`, cần report.read + income.read, file `private, no-store`, rate limit | Giữ endpoint cũ; thêm luồng template bằng POST riêng, không nhồi dữ liệu nhập vào query string |
| `services/report_export_service.py` | Dựng snapshot từ cùng tập dòng, cộng dòng rõ số tiền; XLSX ≤10.000, DOCX ≤1.000, tệp ≤10 MB | Tách phần dựng snapshot thành service công khai trong Finance, dùng lại cho báo cáo cũ và adapter mới sau test parity |
| `services/report_xlsx_service.py`, `report_docx_service.py` | Tạo mới workbook/document với bố cục cố định | Giữ renderer cũ làm fallback/tương thích; không coi đó là template upload được |
| `services/report_query_service.py`, `repositories/report_query_repository.py` | Filter Income chung, PERSONAL ép actor kể cả ADMIN, ADMIN cần income.manage_all | Adapter Finance gọi service cùng module; engine System không import repository Finance |
| `models/income.py` | `amount` thực nhận, `gross_amount` trước khấu trừ, `tax_amount` chung, `received_date` giờ VN | Không có đủ căn cứ để tách VAT/PIT, chi phí, giảm trừ, doanh thu pháp lý; xem §6 |
| `serializers/validates/report_filters_validate_serializer.py`, `constants/report_scope.py` | UUID/multi-filter hợp lệ, PERSONAL/ADMIN | Giữ đúng contract filter; thêm quarter/range ở luồng mới có validate riêng |
| FE `finance-report.service.ts`, `hooks/use-export-report.ts`, `components/finance-report/hooks/use-finance-report.ts` | API Blob, XLSX/DOCX, bộ lọc URL | Thêm nút “Xuất theo mẫu”, giữ nút xuất hiện tại trong giai đoạn chuyển tiếp |
| `system/models/email_template.py` | Mẫu email Tiptap, biến trộn; category AUTH/NOTIFICATION | Không tái dùng làm kho tài liệu Office; không mở các mẫu vận hành này cho Portal |
| `system/utils/file_signature.py`, `constants/media_types.py` | Upload nhận XLSX/PDF; **chưa nhận DOCX** | Mở rộng nhận diện OOXML, MIME, picker, tests; không chỉ thêm đuôi file |
| `AttachmentService.get_content_for`, `create_generated`, `replace_content` | Quyền file riêng và ghi file sinh; create_generated hiện không nhận visibility tường minh | Cần API service ghi file riêng rõ ràng, bất biến file của version đã publish; không mặc định dùng create_generated rồi cho rằng đã private |
| `system/services/qstash_client.py` | Publish body, timeout 1 giây, verify chữ ký callback | Dùng lại cho job export giới hạn; job mới vẫn cần outbox/lease/retry riêng |

Graph hiện có đã được truy vấn bằng fallback đọc graph vì CLI `graphify` không nằm trong PATH. Vocabulary phù hợp: `report`, `export`, `template`, `income`, `finance`, `tax`. Graph dẫn tới luồng income export; source thật được đọc để xác nhận report export. Không chạy `graphify update .` cho thay đổi tài liệu nhỏ.

Plan `docs/plans/2026/11/22/template-*` là mẫu trang `utilities.Page`, không phải mẫu tài liệu. Plan Finance 21/11 là nền dữ liệu hiện tại, không bị thay thế bởi plan này. Không có model hồ sơ kê khai thuế đã lưu được xác nhận trong phạm vi source khảo sát; **giai đoạn “sau kê khai” ở đây được mô hình hóa bằng bản nháp/bản xuất**, không giả định đang tồn tại TaxDeclaration.

Common tái sử dụng: `CoreModel`, `JournalTracker`, `CoreRepository`, `CoreCrudService`, `CoreModelViewSet`, `CoreApiView`, Core filters, IAM, Attachment/storage, Notification, QStash; FE `DataTable`, `useTableState`, `useBulkActions`, `FormPage`, `FormLayout`, `FormSection`, `FormActions`, `FormBackButton`, `RecordDetailTabs`, `RecordHistoryView`, `useEditMode`, `useTabState`, `AttachmentPicker`, `SelectField`, `FilterSelect`, `QueryErrorState`, `ConfirmDialog`. Common mới: engine schema/binding/renderer và service phiên bản, bổ sung common catalog khi code.

## 4. Luồng nghiệp vụ và vòng đời

### 4.1 Chuẩn bị bộ mẫu

1. Tạo mẫu: tên, type nghiệp vụ, mục đích INTERNAL_REPORT/TAX_SUPPORT, cá nhân hoặc mẫu hệ thống, đối tượng/kỳ áp dụng. `type` là mã registry engine, không nhập tùy ý để gọi code.
2. Tạo version nháp, upload tài sản DOCX/XLSX/PDF nền. Mỗi định dạng có thể tải skeleton có dữ liệu giả. Chỉ hiển thị định dạng đã cấu hình hợp lệ.
3. Kiểm file, quét token/anchor; UI gợi ý trường đã biết, yêu cầu khai báo trường mới. Hiện vị trí lỗi: sheet/ô, bảng/đoạn Word, trang/vùng PDF.
4. Khai metadata trường: khóa ổn định, nhãn, kiểu, nguồn, bắt buộc, độ dài/precision, gợi ý, tùy chọn, cho sửa giá trị gợi ý hay không. Map cùng field sang nhiều tài sản/vị trí.
5. Chạy thử với fixture dữ liệu giả (tên/địa chỉ dài, số lớn, dòng rỗng, bảng nhiều trang), mở từng định dạng kiểm in. Mẫu pháp lý thêm bước đối chiếu từng chỉ tiêu và căn cứ/chuyển tiếp.
6. Công bố nguyên tử khi tất cả check đạt. Version PUBLISHED không sửa file/schema/binding/hiệu lực. Thay đổi bất kỳ tạo version mới từ bản cũ. RETIRED ngừng xuất mới; bản đã xuất vẫn tải được trong retention.

### 4.2 Xuất tài liệu

1. Từ Báo cáo mang theo bộ lọc hiện tại; người dùng chọn loại INTERNAL_REPORT hoặc TAX_SUPPORT. Trên Portal luôn PERSONAL.
2. Chọn **tất cả/một/nhiều nền tảng**, và **gộp/tách tệp**. “Tất cả” là truy vấn toàn tập hợp được quyền, không chỉ ID đã tải trên trang FE; bao gồm khoản chưa nhận diện trong báo cáo nội bộ.
3. Chọn kỳ/năm và mẫu được phép. UI hiện mã mẫu, văn bản, version, lý do phù hợp, cảnh báo thiếu dữ liệu; không gọi tên “đúng mẫu nộp thuế” nếu chưa verified.
4. Sinh form nhập từ field schema. Dữ liệu hệ thống chỉ đọc hoặc là gợi ý có provenance; custom field dùng namespace `custom`, không ghi đè system totals.
5. Lưu nháp, validate, chuẩn bị snapshot. API trả missing fields/warnings và tổng để đối chiếu. Mẫu TAX_SUPPORT yêu cầu chủ thể nộp thuế duy nhất, xác nhận số liệu, lý do override và căn cứ nếu chỉ tiêu cần nhập tay.
6. Chọn “Xem trước”: render bằng chính engine/tài sản sẽ xuất. Preview số liệu HTML chỉ là bản đối chiếu; nếu chưa có preview file thì không gọi đó là bản xem trước đúng bố cục. PDF thử tải/mở được, DOCX/XLSX tải file thử; preview có watermark khi tài liệu chưa hoàn tất.
7. Chọn định dạng rồi tạo job từ snapshot đã xác nhận. Job chạy request riêng qua QStash; API trả 202. UI xem trạng thái, tải từng file hoàn tất hoặc ZIP có manifest, không dựng ZIP không giới hạn trong RAM.
8. Mọi định dạng trong một lượt lấy cùng snapshot; thay đổi bộ lọc/giá trị/template tạo revision nháp mới. Không thay dữ liệu của bản xuất đã đóng băng.

Khi xem trước và xuất có dữ liệu nguồn thay đổi: snapshot đã freeze là dữ liệu được xuất; UI hiện thời điểm chụp. Nút “Cập nhật số liệu” tạo snapshot mới, buộc xem lại. Tải lại file đã tạo không tính lại dữ liệu hiện tại. Bản gốc không bị đè khi người dùng kê khai bổ sung; lưu liên kết `supersedes` và lần bổ sung trong metadata.

## 5. Mô hình dữ liệu dùng chung trong `system`

Tất cả tên lớp/file bên dưới là **đề xuất mới**, không phải thành phần đã có. Đặt model cụ thể trong `app/system`, không trong `app/core` vì core không có migration/model nghiệp vụ.

```mermaid
erDiagram
    DocumentTemplate ||--o{ DocumentTemplateVersion : versions
    DocumentTemplateVersion ||--o{ DocumentTemplateAsset : formats
    DocumentTemplateVersion ||--o{ DocumentExport : frozen_from
    DocumentExport ||--o{ DocumentExportArtifact : outputs
    Attachment ||--o{ DocumentTemplateAsset : source
    Attachment ||--o{ DocumentExportArtifact : generated
```

Mỗi model một file; metadata field đầy đủ `verbose_name/help_text/db_comment`; kế thừa `JournalTracker, CoreModel`, `history_enabled=True`. Giá trị nhạy cảm và snapshot không đưa nguyên vào Journal; journal chỉ ghi hash, revision và trạng thái thay đổi. Các FK lịch sử `PROTECT`; không `OneToOneField`. `owner` null chỉ khi mẫu hệ thống; check constraint bảo đảm owner/scope nhất quán.

| Model / file mới | Trường chính | Ràng buộc và vòng đời |
| --- | --- | --- |
| `DocumentTemplate` / `models/document_template.py` | code(80), name(150), description(500), scope(SYSTEM/PERSONAL), owner FK nullable, document_type(80), purpose, portal_available, is_active | Unique sống `(code)` khi SYSTEM; `(owner,code)` khi PERSONAL. Type phải có adapter đăng ký. PERSONAL không tự đặt portal/system flags |
| `DocumentTemplateVersion` / `models/document_template_version.py` | template FK, version_number positive int, status DRAFT/PUBLISHED/RETIRED, schema_version, field_schema JSON, applicability JSON, legal_sources JSON, verification_status, published_at/by, content_hash, review_note, seed_key | Unique sống `(template,version_number)`; số version tăng dưới khóa family. Immutable sau publish; applicability chồng lấn phải phát hiện khi publish |
| `DocumentTemplateAsset` / `models/document_template_asset.py` | version FK, output_format XLSX/DOCX/PDF, attachment FK, renderer_kind, binding_schema JSON, source_sha256, byte_size, validation_result JSON | Unique sống `(version,output_format)`. PDF có thể kèm layout được kiểm soát cho phần phụ lục. Không đổi nội dung attachment khi đã publish |
| `DocumentExport` / `models/document_export.py` | owner FK, template_version FK, scope PERSONAL/ADMIN, subject_owner FK, document_type, draft_revision, filters JSON, input_values JSON, resolved_snapshot JSON, provenance JSON, schema_hash, snapshot_hash, frozen_at nullable, state DRAFT/QUEUED/RUNNING/COMPLETED/PARTIAL/FAILED/CANCELLED/EXPIRED, requested_formats JSON, split_mode, idempotency_key, attempts, lease_token/lease_until, next_attempt_at, expires_at, error_code, supersedes FK nullable | Unique sống `(owner,idempotency_key)` khi key khác rỗng; PATCH chỉ DRAFT chưa frozen_at, expected_revision chống ghi đè. Snapshot lớn ghi file private thay vì JSON DB. Lease và trạng thái qua CAS/repository, không trường dữ liệu do client tự set |
| `DocumentExportArtifact` / `models/document_export_artifact.py` | export FK, partition_key, output_format, status, attachment FK nullable, checksum, byte_size, row_count, page_count, expires_at, sanitized_error_code | Unique sống `(export,partition_key,output_format)`. Không API create/update trực tiếp; chỉ job ghi. Lưu file riêng, tái sử dụng khi retry |

`applicability` có schema chặt: tax_year_min/max, period_kind(YEAR/QUARTER/MONTH/RANGE), period_start/end, taxpayer_kind, tax_method, filing_kind(FIRST/SUPPLEMENT), filing_channel, applicable_from/until, authority_rollout_reference/status, data_scope_allowed, legal_form_code và jurisdiction `VN`. Không diễn giải JSON thành biểu thức/code. Ngày hiệu lực văn bản không tự động đồng nhất với kỳ được áp dụng. Registry quyết định trường nào có ý nghĩa theo type.

`legal_sources`: số văn bản, ngày ban hành/hiệu lực, URL chính thức, trang/phụ lục, ngày kiểm chứng, hash bản gốc, văn bản thay thế/đính chính, ghi chú chuyển tiếp. URL chỉ để tham chiếu; server không fetch URL người dùng nhập.

Index partial sống: Template `(owner,document_type,is_active)`, Version `(template,status)`, Export `(owner,created_at)` và `(state,next_attempt_at)` cho job, Artifact `(export,status)`. Snapshot không index GIN bừa bãi. Tiền trong schema khai Decimal precision tối đa và serialize chuỗi; thời gian lưu UTC, ngày kỳ theo UTC+7. Check biên DB + serializer, không float cho tính toán/đối chiếu.

Xóa: không xóa version/asset còn bản xuất giữ FK; RETIRED thay vì xóa. Draft chưa dùng được xóa mềm và bulk-delete. Template đang được dùng trả 409; ngừng dùng qua is_active/RETIRED. Xóa bản xuất đang chạy yêu cầu hủy, không để job hồi sinh file; xóa file sau commit có retry. Dọn file không gỡ lịch sử pháp lý của version; dùng tombstone/hash khi retention yêu cầu. Người dùng có thể tải file trước khi hết hạn; đây không phải kho lưu trữ hồ sơ thuế dài hạn.

## 6. Schema trường trộn và ngữ nghĩa dữ liệu

### 6.1 Hợp đồng field chung

Các namespace dữ liệu: `system` (giờ server, locale), `subject` (chủ thể), `period`, `report` (số liệu đã tính bởi adapter), `custom` (người dùng thêm). Người dùng đặt khóa custom theo `[a-z][a-z0-9_]{0,63}`, không trùng/đè reserved key; không khóa `__...`, không truy cập object/property tùy ý.

Ví dụ schema minh họa để triển khai, chưa phải dữ liệu seed đã nạp:

```json
{
  "schema_version": 1,
  "fields": [
    {"key": "subject.full_name", "label": "Tên người nộp thuế", "value_type": "text", "source": "SUGGESTED", "resolver": "subject.full_name", "required": true, "max_length": 150, "editable": true},
    {"key": "period.year", "label": "Năm kê khai", "value_type": "integer", "source": "SYSTEM", "resolver": "period.year", "required": true, "editable": false},
    {"key": "custom.tax_address", "label": "Địa chỉ kê khai", "value_type": "multiline", "source": "USER", "required": true, "max_length": 500},
    {"key": "report.net_received_vnd", "label": "Tổng thực nhận", "value_type": "money", "source": "SYSTEM", "resolver": "report.net_received_vnd", "required": true, "editable": false},
    {"key": "custom.taxable_revenue_vnd", "label": "Doanh thu tính thuế đã đối chiếu", "value_type": "money", "source": "USER", "required": true, "decimal_places": 0}
  ],
  "datasets": [{"key": "report.platform_rows", "item_schema": "finance_platform_summary_v1", "max_items": 200}]
}
```

Kiểu MVP: text, multiline, integer, decimal, money, date, boolean, select và dataset bảng có item schema. Date không trộn lẫn instant; ngày ký mặc định server nhưng cho người dùng xác nhận. Mã số thuế/số định danh/số tài khoản là **text**, giữ số 0 đầu. Số 0 là giá trị, khác null/chưa nhập. required kiểm sau resolve; chuỗi trắng là thiếu. Lỗi trả key + asset + location. Schema lấy giới hạn từ metadata/registry, không hardcode giới hạn lệch trên FE.

Nguồn SYSTEM không cho POST override. SUGGESTED trả default từ dữ liệu được phép nhưng phải cho người dùng kiểm lại, lưu original + accepted/override + actor/time/reason. USER là trường nhập; không tự điền dữ liệu từ account khác. Trường custom chỉ bổ sung giá trị cho lượt xuất, không âm thầm thêm cột vào Income/User.

Không có `eval`, SQL, template include/import, hàm gọi tùy ý hay công thức thuế do người dùng viết. MVP chỉ phép format allowlist: số, tiền, ngày, uppercase/lowercase, checkbox theo font, fallback khi không required. Tổng/nhóm dữ liệu tính trong adapter đã test. Biểu thức điều kiện chỉ hiện trường theo enum/boolean đã khai, không logic tự do; phát hiện cycle khi schema có phụ thuộc.

Giới hạn đề xuất để benchmark: 100 scalar fields, 10 datasets, 200 binding/asset, giá trị scalar tối đa 4 KB, tổng input JSON 128 KB; hạ theo giới hạn model và template cụ thể. Dataset rows không đến từ client ngoài các bảng nhập tay có schema allowlist, không nhận ORM path/field name làm resolver.

### 6.2 Adapter Finance và dữ liệu chưa có

Adapter `finance_income_report_v1` trả snapshot JSON thuần từ service Finance, gồm filters normalized, subject(s), period, net_received_vnd, withheld_amount_vnd, known/unknown/unclassified counts, months, platforms, details và thời điểm chụp. Các tên này là contract mới, không khẳng định API hiện có đã trả chúng.

**Không tự map**:

- `Income.amount` sang doanh thu chịu thuế; đây là thực nhận qua ngân hàng.
- `gross_amount` sang doanh thu tính thuế chính thức khi có phí sàn/hoàn tiền/giao dịch chưa thu/khác thời điểm ghi nhận.
- `tax_amount` sang VAT hay PIT riêng: source hiện chỉ có một số thuế khấu trừ chung.
- Tỷ lệ PlatformTaxRate sang luật thuế theo năm hoặc phương pháp kê khai; không dùng tên nền tảng quyết định loại thu nhập.
- Trạng thái đã khấu trừ sang chứng minh đã nộp thay, hoặc khoản Donate sang miễn thuế mặc định.

Mẫu thuế cần các chỉ tiêu chưa có: nhập tay có nguồn/căn cứ và xác nhận; nếu required còn thiếu thì **chặn xuất bản hoàn chỉnh**. Cho tải nháp có watermark để bổ sung. Nếu sau này cần tự tính thuế/chi phí/khấu trừ theo sắc thuế, lập plan nghiệp vụ riêng; không nhét cột tùy ý vào JSON để lách việc thiếu model.

TAX_SUPPORT năm đầy đủ mặc định dùng tất cả dữ liệu hợp lệ của **một chủ thể**, bao gồm nguồn ngoài hệ thống do người dùng đối chiếu. Báo cáo một nền tảng là phụ lục/đối chiếu, không tự thành quyết toán toàn năm. ADMIN báo cáo nội bộ có thể nhiều owner; TAX_SUPPORT nhiều owner bắt buộc chia hồ sơ theo subject, không cộng thành một người nộp thuế. Không loại giao dịch UNKNOWN âm thầm; chỉ rõ số lượng và chặn tổng required chưa xác định.

Snapshot tạo một lần từ truy vấn đã scope; tổng/tháng/platform/detail dùng cùng dữ liệu, không gọi lại tổng ở thời điểm khác. Nếu cần nhiều query dùng transaction snapshot phù hợp, không giữ transaction/DB lock trong lúc render. Dữ liệu lần xuất không phụ thuộc tỷ giá/thuế suất mới sửa sau thời điểm freeze.

## 7. Hợp đồng renderer và chất lượng tài liệu

### 7.1 Word

DOCX dùng `docxtpl`, không tự replace chuỗi bằng regex trên XML. Scalar mẫu `{{ subject.full_name }}`, `{{ custom.tax_address }}`. Bảng lặp dùng cú pháp row của thư viện, ví dụ hàng mở `{%tr for row in report.platform_rows %}`, hàng dữ liệu `{{ row.platform_name }}`, hàng đóng `{%tr endfor %}`; mỗi thẻ quản lý dòng có dòng riêng. File skeleton hướng dẫn token không bị tách style/run, hỗ trợ header/footer/bảng nhưng giới hạn textbox/shape/smart-art không hỗ trợ phải báo lỗi khi inspect.

Inspector parse template, đối chiếu field-schema và AST allowlist: chỉ name/key có trong context thuần, đường dẫn dict, for dataset được cấp phép, filter được cấp phép. Không call, attr riêng, include/import/extends/macro, filesystem loader. Truyền Jinja `SandboxedEnvironment` + StrictUndefined và autoescape XML; chỉ sandbox không đủ để chống tài nguyên, vẫn cap vòng lặp/output. Dữ liệu người dùng luôn là giá trị, không được render lại như template. Spike phải xác nhận `docxtpl` tương thích môi trường sandbox; không đạt thì không mở upload DOCX tùy biến ra production.

### 7.2 Excel

`openpyxl` đã có: đọc/sửa bản copy, giữ style, merged cells, named range, khổ giấy, print area, print-title, footer. Mapping ưu tiên named range hoặc sheet+cell; token nguyên ô nhận số/date đúng kiểu, token giữa chuỗi chỉ ra text. Không điền ô con của merge. Quét placeholder cho toàn workbook nhưng chỉ sửa binding hợp lệ.

Bảng lặp chỉ trên vùng/table được khai, không tự chèn dòng vào workbook bất kỳ. MVP vùng tăng trưởng phải ở cuối sheet dữ liệu; phần tổng/bố cục cố định ở sheet riêng. Copy style/row-height/number-format, cập nhật table ref/print area; từ chối binding có merge/formula/chart phụ thuộc không hỗ trợ. Mẫu thuế ô cố định không dịch chuyển cấu trúc; tràn chi tiết sang phụ lục.

Openpyxl không tự cập nhật toàn bộ dependency khi chèn dòng; công thức cũng không được engine này tính. Vì vậy tổng chính thức ghi **giá trị Decimal đã tính server**, không phụ thuộc người tải mở Excel để recalc. Công thức mẫu chỉ cho bản đã audit, không external link/DDE/WEBSERVICE; template cá nhân MVP không nhận công thức. Giá trị user bắt đầu `=`, `+`, `-`, `@` vẫn ghi text ở field text; số âm field money vẫn là số sau validate đúng kiểu. Xem [giới hạn chèn dòng](https://openpyxl.readthedocs.io/en/stable/editing_worksheets.html) và [công thức](https://openpyxl.readthedocs.io/en/stable/simple_formulae.html).

### 7.3 PDF

PDF là một tài sản độc lập: PDF nền sạch và binding `{field, page, x, y, width, height, font_size, alignment, overflow}`. Tọa độ UI thống nhất mm từ góc trái trên; renderer đổi sang point và hệ tọa độ PDF, xét cropbox/rotation. Validate vùng nằm trong trang, trang tồn tại, vùng chồng nhau phải có chủ ý.

`reportlab` tạo overlay có font Unicode embed; `pypdf` merge vào PDF nền. Multiline wrap trong khung; không cắt chữ hoặc tự giảm font xuống không đọc được. Overflow mặc định trả lỗi chỉ vùng; mẫu cho phép phụ lục thì tự tạo phụ lục/nhân trang đã được cấu hình. Checkbox vẽ theo primitive renderer, không phụ thuộc glyph thiếu. PDF scan không tự nhận ô; phải map thủ công và kiểm chất lượng nền hoặc từ chối nếu không đạt.

Không lấy ảnh chụp màn hình HTML làm PDF hồ sơ. Không coi ghép lớp chữ là chuyển DOCX/XLSX sang PDF; ba tài sản phải được kiểm cùng số liệu và từng chỉ tiêu. PDF nền có chữ ký số bị từ chối vì overlay làm mất giá trị xác thực. Loại bỏ/từ chối JS, XFA, action/launch, embedded file, external reference và form không hỗ trợ; cap pages/objects/decompression. Mẫu không an toàn bị reject, không tuyên bố `pypdf` là antivirus. Tài liệu kỹ thuật: [ReportLab](https://www.reportlab.com/docs/reportlab-userguide.pdf), [pypdf merge](https://pypdf.readthedocs.io/en/stable/user/merging-pdfs.html), [docxtpl](https://docxtpl.readthedocs.io/en/stable/).

### 7.4 Cổng nghiệm thu mẫu

- Gói tài sản XLSX/DOCX/PDF cùng version, schema và fixture; định dạng chưa có không được hiển thị là khả dụng.
- Mở Word/Excel bằng ứng dụng phù hợp, render PDF từng trang, so với bản mẫu gốc; đủ quốc hiệu, mã chỉ tiêu, dấu tiếng Việt, khổ/lề, header/footer, trang ký, số trang, bảng dài.
- Không tự “làm đẹp” đổi bố cục biểu mẫu pháp lý; style báo cáo nội bộ được tối ưu riêng. Các bản Excel/Word dựng lại từ PDF chính thức ghi rõ là bản hỗ trợ điền, không gắn nhãn file gốc do cơ quan thuế phát hành.
- Fixture không PII thật: tên dài, địa chỉ 3 dòng, mã có số 0 đầu, số 0/null/số lớn, nhiều nền tảng, trang trắng cuối, 0/1/nhiều dòng, hàng tổng và tiền bằng chữ nếu được khai.
- Công bố cần báo cáo validate máy + người kiểm chứng; hash asset được pin. Thay file nguồn trong Thư viện không được làm thay đổi version công bố.

## 8. Kiến trúc BE, job và API

### 8.1 Lớp và chiều phụ thuộc

`url → view → service → repository → ORM`; view/task/command chỉ gọi service tạo trong `__init__`. Mỗi class một file; mọi method/helper docstring Google-style tiếng Việt. System engine chỉ nhận context JSON và registry metadata; không import Finance. Finance gọi service System để xác thực template và tạo bản xuất. Module khác tích hợp tương tự; extension registry qua descriptor nếu cần chỉ lưu spec công khai, không import repository xuyên module.

Service mới dự kiến: `DocumentTemplateService`, `DocumentTemplateVersionService`, `DocumentTemplateAssetService`, `DocumentExportService`, `DocumentExportArtifactService`, `DocumentTemplateInspectionService`, `DocumentFieldResolutionService`, `DocumentRenderService`, mỗi renderer một service/file; CRUD kế thừa CoreCrudService. `FinanceDocumentExportService` trong Finance điều phối ReportQueryService + snapshot builder + System export. Repository tương ứng chịu trách nhiệm khóa version, CAS job, prefetch asset và snapshot persistence. Không trả model/User/QuerySet vào Jinja context.

Để các endpoint System/worker kiểm lại quyền nguồn mà không import ngược Finance: định nghĩa protocol adapter và registry trung lập trong core (không model), Finance đăng ký adapter factory từ cấu hình module lúc startup. Registry resolve đúng `document_type` allowlist, không resolve class từ chuỗi client. System service nhận factory/service qua constructor và gọi hợp đồng `validate_inputs/authorize_source/render_context`; adapter không gọi ngược thao tác render đang chạy. Snapshot đã freeze không truy vấn lại Income khi render, nhưng vẫn kiểm quyền nguồn hiện tại. Kiểm dependency cycle/duplicate registration ở startup và test module registry.

### 8.2 Job hữu hạn và idempotency

1. Transaction kiểm quyền, template hash, expected draft revision, tạo QUEUED + snapshot/outbox trạng thái cùng bản ghi; commit xong publish QStash chỉ job ID, không PII.
2. Callback verify chữ ký QStash trước đọc job; service khóa ngắn để claim lease/token. Kiểm lại actor/chủ thể còn hoạt động và quyền nguồn trước xử lý; actor bị thu hồi quyền thì thất bại/hủy, không tiếp tục xuất.
3. Một callback xử lý tối đa **một artifact**, có lease token và deadline; render ngoài transaction. Không cố timeout bằng thread tiếp tục chạy sau response. Cap input và checkpoint theo vòng lặp; đo thời gian parser thư viện vì parser không luôn hủy được. Chỉ mở các kích thước đã benchmark đạt budget.
4. Lưu private Attachment và checksum, CAS commit kết quả nếu lease còn đúng; lease cũ không được ghi đè retry mới. Upload thành công/DB lỗi phải dọn orphan có lịch; DB thành công/notification lỗi không render lại.
5. Schedule artifact tiếp theo, retry transient tối đa 3 lần có backoff; lỗi template/validation không retry. Không dựa duy nhất dedup của QStash. Idempotency key + request hash: trùng key/cùng payload trả bản cũ, trùng key/khác payload trả 409.
6. Cron dùng lưới an toàn hiện có, cờ next_due có TTL qua CacheService để không đánh thức DB lúc rảnh; Redis down fallback DB. Không thêm cron mỗi phút. QStash không cấu hình: endpoint trả trạng thái khả dụng và hàng chờ chờ cron, UI nói rõ; local có command gọi service xử lý job, không daemon.

### 8.3 API đề xuất

Các route dưới là route **mới dự kiến**. Endpoint cũ `/finance/audit/export` giữ nguyên. Mọi input qua validates serializer, output qua responses serializer; 202/200 JSON bọc envelope, nội dung tải dùng binary, không bọc JSON.

| Method/path (sau `/api/v1`) | Quyền/contract |
| --- | --- |
| GET/POST `/system/document-templates` | READ / CREATE. filter type, purpose, scope, status, year; search name/code, ordering, phân trang |
| GET/PATCH/DELETE `/system/document-templates/{id}` | READ/UPDATE/DELETE + owner/catalog privilege; template đang dùng DELETE trả 409 |
| POST `/system/document-templates/bulk-delete`, `/bulk-update` | DELETE/UPDATE; bulk delete draft/unused; bulk is_active; tất cả hoặc rollback |
| GET `/system/document-templates/{id}/history` | READ và object scope |
| GET/POST `/system/document-template-versions` | Version READ/CREATE + quyền template tương ứng; POST tạo draft, không publish ngầm |
| GET/PATCH/DELETE `/system/document-template-versions/{id}` | READ/UPDATE/DELETE; PATCH/DELETE version đã publish từ chối với bất biến rõ ràng |
| POST `/system/document-template-versions/{id}/inspect` | UPDATE; asset IDs, expected revision; trả token/field/binding errors |
| POST `/system/document-template-versions/{id}/publish` | PUBLISH + UPDATE; catalog SYSTEM cần quyền công bố hệ thống; cá nhân không tự nâng verified pháp lý |
| POST `/system/document-template-versions/{id}/retire` | UPDATE + quyền phạm vi, retire không xóa bản xuất cũ |
| GET `/system/document-template-versions/{id}/history` | Version READ + quyền template |
| GET/POST/PATCH/DELETE `/system/document-template-assets[/{id}]` | Asset READ/CREATE/UPDATE/DELETE + quyền version; chỉ DRAFT được ghi; upload qua AttachmentPicker trước rồi bind |
| POST `/system/document-template-versions/bulk-delete`, `/system/document-template-assets/bulk-delete` | Quyền DELETE tương ứng, chỉ draft/unused; không cho bulk publish |
| GET `/system/document-template-assets/{id}/history` | READ + quyền phiên bản |
| GET `/system/document-template-fields?document_type=...` | Template READ, thêm quyền nguồn cho resolver; chỉ metadata allowlist, không dữ liệu của người khác |
| POST `/finance/document-exports/prepare` | Export CREATE + report.read + income.read + template/version READ; chuẩn hóa filter, chọn mẫu/nhập giá trị, trả draft và warnings; ADMIN cần income.manage_all |
| POST `/finance/document-exports/{id}/freeze` | Export UPDATE + quyền nguồn; expected_revision, confirmation; snapshot immutable sau thành công |
| POST `/system/document-exports/{id}/render` | Export CREATE + quyền nguồn được kiểm qua adapter, pin snapshot/version/formats; 202 + job ID, idempotency |
| GET `/system/document-exports[/{id}]` | Export READ + phạm vi, không lộ values/snapshot trong list; detail có mask trường nhạy cảm theo quyền |
| PATCH `/system/document-exports/{id}` | Export UPDATE + quyền nguồn; chỉ sửa nháp, qua adapter validate; sau freeze muốn đổi phải clone revision |
| POST `/system/document-exports/{id}/cancel` | Export UPDATE; hủy job, artifact đang chạy không được commit sau cancel |
| DELETE `/system/document-exports/{id}`, POST `/bulk-delete` | Export DELETE; rollback an toàn/hủy trước xóa; không có API sửa artifact tùy ý |
| GET `/system/document-exports/{id}/history` | Export READ + object scope; không trả snapshot PII trong journal |
| GET `/system/document-export-artifacts[/{id}]`, `/{id}/history` | Artifact READ + quyền parent; chỉ metadata, URL content attachment được kiểm quyền |
| POST `/system/document-exports/dispatch` | Không cookie/RBAC người dùng; chữ ký QStash hoặc CRON_SECRET cho nhánh cron, callback riêng có schema/job ID |

Model asset/version có DELETE thì bulk-delete được khai đầy đủ trên ViewSet; read-only artifact khai `create: DENY`, không mở write ngoài worker. Artifact không có CRUD độc lập nên bảng hiển thị trong detail export chỉ Tải/Xem trạng thái, cập nhật ngoại lệ bảng khi triển khai nếu cần. Export không có cờ boolean is_active nên không thêm bulk status giả.

Mỗi endpoint mới có serializer validate/response riêng theo action; schema values là opaque keys để apiClient không đổi `custom.tax_address` thành tên khác. `document_type`, formats và giới hạn trả bằng metadata enum OpenAPI, không chuỗi code thô trong component/hook. Query filter dùng Core*InFilter; action_permissions explicit, rate-limit StrEnum `SystemRateLimitKey`/`FinanceRateLimitKey` mở rộng đúng mẫu ModuleCode + nhóm + RateLimitAction.

Giới hạn ban đầu: inspect 5/phút/user, prepare/freeze 10/phút, render 3/phút/user, tối đa 2 job hoạt động/user; read theo limit hiện có, tải kiểm quyền tại thời điểm tải. Callback không dùng rate limit user gây nghẽn retry, giới hạn concurrency/lease phía job. Các con số là đề xuất cần benchmark trước seed setting.

Mã lỗi mới dự kiến `SYSTEM_DOCUMENT_*` cho TEMPLATE_INVALID, TEMPLATE_VERSION_CONFLICT, FIELD_REQUIRED, FIELD_UNKNOWN, FORMAT_UNAVAILABLE, UNSUPPORTED_FEATURE, FILE_TOO_LARGE, OUTPUT_OVERFLOW, JOB_CONFLICT, JOB_EXPIRED; Finance có `FINANCE_DOCUMENT_INCOMPLETE_DATA`, `FINANCE_DOCUMENT_SCOPE_INVALID`. Dùng enum code và HTTP 400/401/403/404/409/422/429/503 đúng ý nghĩa. Không trả lỗi XML/stack trace chứa PII.

ModuleDescriptor System bổ sung permission catalogs, cleanup task và notification events `document_export.ready/failed`, PERSONAL/OWNER, recipient=chủ bản xuất, icon/details/link Portal thích hợp; notify chỉ sau commit, không gửi nội dung chỉ tiêu trong email/push. Job callback khai trong descriptor webhooks với URL build_backend_url. Không thêm webhook ngoài cho PDF ở MVP.

## 9. Phân quyền và ranh giới file

| Catalog quyền mới | MEMBER dự kiến | Quản trị mở rộng |
| --- | --- | --- |
| DocumentTemplatePermission | read,create,update,delete (mẫu cá nhân) | manage_all, publish_system; mẫu SYSTEM chỉ sửa với publish_system + action |
| DocumentTemplateVersionPermission | read,create,update,delete,publish (mẫu cá nhân) | manage_all; publish không cấp quyền công bố SYSTEM hoặc đánh dấu pháp lý verified |
| DocumentTemplateAssetPermission | read,create,update,delete | manage_all; luôn kiểm quyền parent |
| DocumentExportPermission | read,create,update,delete | manage_all; không thay thế report/income scope |
| DocumentExportArtifactPermission | read | manage_all; không cấp create/update/delete công khai |

Khai MEMBER trong từng class, `module.py` gom `.member()`; không manage_all/read_private trong MEMBER. Không kiểm is_staff ở API. Admin có toàn quyền ở luồng ADMIN theo rule, vẫn không bỏ qua an toàn immutable/giới hạn file. Portal ép cá nhân trên API dedicated/flag đã validate, không chỉ tin `scope` từ FE. URL System generic không được cho Portal nâng nguồn dữ liệu lên ADMIN; finance prepare kiểm context và quyền, export.owner luôn actor; subject có thể khác chỉ ở ADMIN đủ quyền. PERSONAL sửa/xóa của người khác trả 404.

Mẫu SYSTEM là danh mục dùng chung có kiểm soát, khác dữ liệu người dùng; Portal chỉ được đọc published + active + portal_available + type được phép. Không liệt kê mẫu Admin/EmailTemplate AUTH/NOTIFICATION. Mẫu cá nhân clone từ mẫu hệ thống được gỡ nhãn “đã kiểm chứng pháp lý” khi sửa; vẫn giữ nguồn tham khảo.

**Khoảng trống Attachment phải giải quyết trước khi công bố mẫu chung**: file private do Admin upload hiện không tự đọc được bởi MEMBER. Không cấp `system.attachment.read_private` cho toàn bộ người dùng để xử lý vấn đề này.

- Mở rộng `AttachmentService` bằng API truy cập theo usage nội bộ, allowlist `DocumentTemplateAsset` đã công bố/Portal-allowed; chỉ trả byte/tải đúng asset rỗng được cấp phép, không mở mọi file của người upload. Endpoint `/attachments/{id}/content` kiểm usage bằng service trong System, cả truy cập trực tiếp lẫn URL metadata. Bản DRAFT/retired bị từ chối cho người không quản lý.
- Snapshot và output attachment thuộc owner bản xuất; worker xác thực không đổi created_by thành tài khoản kỹ thuật/subject khác. Admin manage_all export muốn xem file người khác vẫn cần chính sách artifact parent được service kiểm, không dựa việc lấy ID file.
- Dùng API ghi generated private tường minh, không chuyển visibility sau upload như hai thao tác rời. Mẫu/file đã publish không được replace_content/set_visibility/public hoặc xóa qua Thư viện nếu còn usage được bảo vệ. Pin checksum, FK và kiểm lại trước render; trả 409 khi asset bị sửa/mất, không render âm thầm.
- Không API trả URL storage riêng tư; metadata chỉ content URL chuẩn. Nội dung `private, no-store`, nosniff, filename an toàn. PDF cần stream qua endpoint có auth; không trình preview bên thứ ba. XLSX/DOCX luôn tải về.

Upload chỉ nhận OOXML/PDF đã xác minh; DOCX phải có content types và word/document.xml, không giả XLSX, không macro/OLE/active content/external rel. Từ chối doc/xls/docm/xlsm/encrypted archives, path traversal, duplicate zip members, zip bomb (tổng giải nén/số entry/tỉ lệ/độ sâu), DTD/entity trong XML. Parse XML an toàn, mọi entry có kích thước giới hạn trước khi đọc. Không tự fetch external relationships/images, không HTTP từ template, không nhúng script vào preview.

Input/giá trị nhạy cảm không ghi request log/journal nguyên văn. Check IDOR trên template, version, attachment, export, artifact, clone và batch. CSRF cho mutation, auth cho content; signed job không bỏ quyền nguồn. Dữ liệu nguồn được truy vấn server; client không gửi tổng có thẩm quyền. Tất cả upload là dữ liệu không tin cậy kể cả Admin upload.

## 10. Frontend và UX

Audit UX tĩnh: Next.js + Tailwind v4 + shadcn, token hiện có trong `globals.css`, phong cách Clean/flat/Inter theo `DESIGN.md`; không cần token màu mới. Chỉ lập bố cục và luồng, **chưa dựng/mở UI thật**.

### Các màn hình dự kiến

| Màn | Việc chính | Bố cục và trạng thái |
| --- | --- | --- |
| Mẫu tài liệu (Admin/System và Portal/cá nhân) | Tìm mẫu theo loại/năm/định dạng/trạng thái | DataTable, lọc URL đầy đủ, Xem/Sửa/Xóa theo can; bulk delete unused, bulk is_active; mẫu chung chỉ đọc ở Portal |
| Chi tiết mẫu | Quản lý thông tin và phiên bản | FormPage 2 cột theo chuẩn; tab Thông tin/Phiên bản/Lịch sử, Quay lại cố định |
| Cấu hình version nháp | Upload 3 tài sản, khai fields và binding, kiểm thử | Trang riêng có tab Tệp mẫu/Trường trộn/Ánh xạ/Áp dụng/Kiểm thử/Lịch sử. Validation ở đúng vị trí, không làm mất upload/nháp khi đổi tab |
| Xuất theo mẫu từ Báo cáo | Chọn mẫu và nhập thông tin còn thiếu | Trang từng bước Phạm vi → Mẫu → Thông tin → Đối chiếu & xuất; không CRUD trong dialog lớn |
| Bản xuất và chi tiết | Tiếp tục nháp, tải kết quả, kiểm lỗi/hạn lưu | DataTable và trang detail; artifact status riêng, retry chỉ phần lỗi, nút tải bị khóa có tooltip |

Phương án bố cục đã so sánh: A wizard toàn màn; B modal nhiều bước; C màn một trang rất dài. **Đề xuất A** vì tách rõ phạm vi, chọn mẫu và xác nhận; màn quản lý template vẫn dùng tabs/form chuẩn. B dễ chật ở 375px, C khó thấy còn thiếu trường. Đây là phân tích để review plan, không phải yêu cầu dừng chọn wireframe trước khi lưu tài liệu.

Sơ đồ nội dung trang cuối:

```text
Xuất báo cáo theo mẫu                          [Quay lại]
[Phạm vi] → [Mẫu] → [Thông tin] → [Đối chiếu & xuất]
┌────────────────────────────┬──────────────────────────┐
│ Kỳ: 2026 · Tất cả nền tảng  │ Mẫu: ... · Phiên bản: 2  │
│ Tổng thực nhận: ...        │ Căn cứ / trạng thái kiểm │
│ Giao dịch chưa rõ: ...     │ [Tải file xem thử]       │
├────────────────────────────┴──────────────────────────┤
│ Tên người nộp thuế *  [............................] │
│ Địa chỉ kê khai *     [............................] │
│ Còn thiếu 2 trường → bấm để đi tới đúng ô             │
│ [ ] Tôi đã đối chiếu các chỉ tiêu nhập tay            │
│ Định dạng: [Excel] [Word] [PDF]                       │
└─────────────────────────────────────────────────────┘
                     [Lưu nháp] [Tạo bản xuất]
```

Desktop form chính + panel tóm tắt 22rem; mobile xếp một cột, tóm tắt thu gọn, bảng mapping thành card; không chỉ scale trang A4 thành chữ nhỏ. Form controls h-10; AppTooltip cho nút disabled, keyboard focus/error summary, chọn lỗi chuyển focus tới ô. Loading/rỗng/lỗi API/403/phiên hết hạn/format chưa có/file mất/mẫu ngừng dùng/job partial đều có hành vi rõ; một toast từ mutation chịu trách nhiệm. Không đưa nội dung nhập vào URL. URL chỉ draft ID/step/tab và filters không nhạy cảm; F5 không mất nháp đã lưu, có cảnh báo thay đổi chưa lưu khi rời trang.

File dự kiến trong `modules/system`: `views/document-template/`, `components/document-template/` + `hooks/`, tương tự `document-template-version`, `document-template-asset`, `document-export`, `document-export-artifact`; mỗi component/hook một file. `services/<model>.service.ts`, `permissions/<model>-permission.ts` khớp BE, query keys từ SYSTEM_SCOPE + resource constants. Finance thêm `components/finance-report/` launcher và hook `use-prepare-document-export.ts`, không nhét logic nghiệp vụ vào View. Portal wrappers ở `modules/portal` theo pattern hiện tại, không gọi service trực tiếp trong component.

Route đề xuất: internal Admin `/admin/system/document-templates` và `/admin/system/document-exports`, vi `/quan-tri/he-thong/mau-tai-lieu` và `/quan-tri/he-thong/ban-xuat`; Portal internal `/portal/document-templates`, `/portal/document-exports`, vi `/ca-nhan/mau-tai-lieu`, `/ca-nhan/ban-xuat`. Entry xuất mới có thể `/portal/finance/reports/export` với URL vi `/ca-nhan/tai-chinh/bao-cao/xuat`; đăng ký routes/pathnames thực tế khi code, giữ tên thư mục nội bộ tiếng Anh. Admin có entry tương ứng dưới Finance.

Menu ẩn thiếu read, View ForbiddenView, detail mặc định readonly qua useEditMode/EditModeProvider. JournalTracker detail luôn có history + FormBackButton ngoài nội dung tab. Danh sách qua useTableState (search/page/pageSize/ordering/filterKeys/year), tabs qua useTabState; wizard step có validate riêng. Hết phiên lưu API lỗi giữ form tại chỗ, không giả thông báo đã lưu.

100% dữ liệu qua Client React Query → hook → service → apiClient với signal, không SSR fetch; dữ liệu schema/snapshot dùng opaque keys. Không cache dữ liệu người dùng chung; khi đổi actor xóa state/query liên quan. UI i18n vi/en + messages/global.d.ts, journal-field-prefixes/journal-value-prefixes; bản mẫu thuế VN giữ tiếng Việt đúng bản gốc kể cả UI en, không tự dịch nội dung pháp lý.

## 11. Ngân sách, giới hạn và lưu trữ

Các hạn mức dưới tham chiếu **ngân sách đã quy định trong repo**, không khẳng định bảng giá nhà cung cấp sẽ giữ nguyên khi triển khai.

| Dịch vụ | Tải giả định ban đầu | Kiểm soát |
| --- | --- | --- |
| Vercel 4h Active CPU/tháng | 100 lượt xuất/tháng × 3 định dạng × 1–3 giây CPU giả định = 300–900 giây, khoảng 2–6,3% ngân sách | Chưa đo; gate benchmark ≤3s CPU/asset bình thường, deadline hợp tác ≤10s, giới hạn thấp cho PDF; không binary Office, không streaming lâu |
| Neon 1 GB/100 CU-h | 100 snapshot × 200 KB = ~20 MB dữ liệu + metadata/index, retention 30 ngày; snapshot lớn để private file | Batch select_related, không N+1; không lưu mọi byte output trong DB; tab ẩn không polling; nhiều job liền nhau không cộng máy móc “mỗi job 5 phút” |
| R2 10 GB | 100 export × 3 × 1 MB ≈300 MB output/30 ngày; 20 version × 3 × 1 MB ≈60 MB mẫu | Private cho toàn bộ; preview 24h, output/snapshot 30 ngày mặc định, input draft 7 ngày; quota chung + quota/user; không xóa template asset còn dùng |
| Redis 500k lệnh/tháng | Cờ `system:document_export:next_due` và lock/TTL, thêm vài trăm lệnh cho job; lưới cron dùng chung | Không cache PII/snapshot/params. Có thể lưu cờ vận hành không dữ liệu cá nhân; mất cờ có bounded recheck, Redis lỗi fallback DB |
| QStash 1.000 tin/ngày | 100 job/tháng × tối đa 3 artifact, retry cap; chia theo platform có trần riêng | Một artifact/lượt; cap fanout, không dùng queue như worker daemon |

Giới hạn MVP mới đề xuất: mẫu upload ≤5 MB nén, tổng OOXML giải nén ≤30 MB, ≤1.000 zip entry, tỷ lệ nén ≤100, PDF ≤50 trang và kích thước sau xử lý ≤10 MB. Render chi tiết XLSX ≤10.000 dòng; DOCX/PDF ≤1.000 dòng và ≤50 trang, tổng hợp mẫu thuế thường nhỏ hơn. Tách nền tảng tối đa 20 phần × tối đa 3 định dạng, **tổng byte của một job ≤50 MB**, tạo ZIP tối đa 20 MB để tải qua đường hiện tại; vượt thì tải riêng các artifact hoặc thu hẹp, không nâng giới hạn endpoint cũ.

Không gửi binary lớn qua body Next rewrite/serverless; phải đo giới hạn upload/download hiện tại của deployment. Những giới hạn tệp 10 MB trong code cũ không chứng minh hạ tầng chấp nhận response/upload 10 MB. Gate trước release: thử end-to-end kích thước biên; nếu giới hạn hạ tầng thấp hơn, giảm giới hạn hoặc content endpoint redirect ký ngắn theo cơ chế private Attachment hiện có. Không trả signed storage URL trong JSON.

Đề xuất cấu hình bằng `Setting` nội bộ cho quotas/retention/caps, seed idempotent; không thêm ENV ở MVP nếu không cần. Setting không xóa. Nếu sau spike cần ENV mới: `.env.example` chú thích tiếng Việt, settings tập trung, deployment.md; bí mật nội bộ dẫn xuất DJANGO_SECRET_KEY. Không phát sinh secret riêng cho mẫu.

FE chỉ polling khi job QUEUED/RUNNING đang được xem, tối đa 10 lần với backoff 2/5/10/30 giây rồi dừng, chuyển nút kiểm tra thủ công; polling còn khiến Neon thức nên giới hạn số vòng và không chạy ở tab ẩn. Khi xong invalidate đúng query. Không có cron đọc văn bản pháp lý hằng ngày; cập nhật mẫu bằng lượt kiểm chứng chủ động.

## 12. Xử lý biên và lỗi

| Tình huống | Hành vi bắt buộc |
| --- | --- |
| Kỳ đi qua ngày thay mẫu, cùng năm nhiều version | Resolver trả ứng viên/lý do, chặn nếu không có rule chuyển tiếp đã xác minh; không tự chia một tờ khai năm thành hai nghĩa vụ |
| Xuất bổ sung năm cũ ở năm mới | Chọn version theo kỳ/loại hồ sơ + rule bổ sung, không lấy giờ xuất làm năm kê khai |
| Thiếu custom field, xóa/đổi tên key | Báo đúng key/vị trí; đổi schema chỉ trên version draft, publish validate mọi định dạng |
| Field mới chưa map vào một định dạng | Chặn công bố định dạng đó hoặc đánh optional rõ; không tự bỏ field required |
| Không có giao dịch | Báo cáo nội bộ có dòng không phát sinh, tổng 0; hồ sơ thuế theo schema cho phép hoặc chặn; không giả “không phải nộp” |
| Null/chưa rõ số tiền, chưa có nền tảng, tỷ giá thiếu | Cảnh báo có số lượng; không biến thành 0; hồ sơ cần tổng đầy đủ phải chặn |
| Nhiều tiền tệ | Tách số gốc theo tiền tệ; chỉ cộng VND snapshot đã xác định; không cộng USD với VND |
| Search/filter chọn không đủ năm | Hiện nhãn phạm vi; template pháp lý yêu cầu full year từ chối filter thu hẹp hoặc chỉ cho bản nháp/phụ lục |
| Nền tảng đổi tên/xóa sau xuất | Snapshot giữ ID/nhãn tại lúc freeze; retry/tải lại không lấy nhãn mới |
| Mẫu retire/xóa, asset mất/đổi hash sau prepare | Render mới kiểm lại, trả conflict; artifact cũ giữ nguyên; không chuyển sang template khác ngầm |
| Hai người sửa một version hoặc double-submit | expected_revision/CAS + idempotency; không ghi đè thay đổi mới |
| Một định dạng lỗi | PARTIAL, tải phần thành công; retry phần lỗi từ snapshot cũ, không gửi notification ready đầy đủ khi thiếu |
| Tràn vùng PDF/bảng Word quá dài | Lỗi vị trí hoặc phụ lục theo rule, không cắt dữ liệu/thu nhỏ quá mức |
| Job chết sau upload, timeout, QStash duplicate | Lease token, checksum, unique artifact, dọn orphan; cron phục hồi job hết lease |
| Hủy/xóa trong lúc callback đang chạy | CAS chặn commit, dọn file vừa tạo; không hồi sinh bản xuất |
| Hết retention/thu hồi quyền/khóa tài khoản | Download kiểm lại, trả 404 hoặc 410 theo policy đã khai; không còn link private dùng lại vô thời hạn |
| Lệch timezone/đồng hồ máy | Năm/ngày mặc định từ server common, kiểm UTC+7; xuất cùng snapshot cho cùng kết quả bất kể thiết bị |

## 13. Kế hoạch kiểm thử và bằng chứng

Lần này **chỉ tạo tài liệu**, không chạy migration/DB/server/browser hay suite ứng dụng. Khi code, chỉ chạy file liên quan theo từng phase; full suite/full E2E cần yêu cầu riêng.

### Backend

- Mỗi action API ở §8.3 có đúng một file riêng, ví dụ `system/tests/test_document_template_list_api.py`, `..._create_api.py`, `..._retrieve_api.py`, `..._update_api.py`, `..._delete_api.py`, `..._bulk_delete_api.py`, `..._bulk_update_api.py`, `..._history_api.py`; cùng quy tắc cho version/asset/export/artifact. Các action đặc biệt: `test_document_template_version_inspect_api.py`, `..._publish_api.py`, `..._retire_api.py`, `test_document_template_fields_list_api.py`, `test_document_export_render_api.py`, `..._cancel_api.py`, `..._dispatch_api.py`; Finance `test_document_export_prepare_api.py`, `test_document_export_freeze_api.py`.
- Mỗi endpoint bao phủ đủ/min input, field lỗi, 401/403/404 owner, ADMIN vs Portal kể cả superuser, status/envelope, filter/search/order/page; binary test đúng MIME/header/filename. Quyền nguồn và template phải giao nhau, không chỉ một quyền export.
- Service/unit: `test_document_field_resolution.py`, `test_document_template_applicability.py`, `test_document_template_version_immutability.py`, `test_document_export_idempotency.py`, `test_document_export_worker_lease.py`, `test_document_export_cleanup.py`, `test_document_export_snapshot.py`, `test_document_docx_renderer.py`, `test_document_xlsx_renderer.py`, `test_document_pdf_renderer.py`.
- Xác minh 3 renderer cùng số liệu, Decimal rounding có quy định, gộp/tách platform cùng tổng, snapshot không thay khi sửa Income, PII không vào Journal. Mẫu thiếu giá trị/không đủ nguồn doanh thu trả lỗi; không lấy tax_amount làm PIT/VAT.
- Bảo mật file: tests trong endpoint upload/content có DOCX giả XLSX, ZIP bomb/duplicate/path/XXE, Jinja escape/call/import/loop lớn, external relationship, macro/OLE, PDF JS/XFA/embedded files, cross-user asset/preview/download, shared template chỉ mở đúng attachment được cấp phép. Mutation set_visibility/replace/delete không làm hỏng published assets.
- `core/tests/test_endpoint_access.py`, `test_list_query_count.py`, `test_module_conventions.py`, `test_openapi_schema.py` cập nhật đúng endpoint. Mục tiêu query list cố định không tăng theo số dòng, đo số query snapshot/partition và RAM/CPU/file size; không tuyên bố hiệu năng chỉ vì dùng thư viện.
- Hồi quy `finance/tests/test_report_export_api.py`, `test_finance_report_summary_api.py`, `test_income_export_api.py` để giữ endpoint cũ; test attachment liên quan và QStash verify/retry dùng mock, không dịch vụ thật.
- PostgreSQL local đúng DATABASE_URL, `uv run pytest --reuse-db <file...>`; ruff format/check, mypy đúng source thay đổi; `python scripts/check-code-docs.py --files <source...>`, đọc chất lượng docstring; `spectacular --validate --fail-on-warn` và `pnpm api:types` sau thay đổi schema.

### Frontend và tài liệu đầu ra

- Vitest mới đề xuất: `document-template-schema.test.ts`, `document-template-binding.test.ts`, `document-export-form.test.tsx`, `document-export-url-state.test.ts`, `document-export-job.test.tsx`, `document-export-permissions.test.tsx`, `document-export-download.test.ts`; mock đúng API camel/snake opaque keys, schema response chậm/refetch không mất nháp/focus, double-click, retry/partial/expired/cancel.
- Các test quy ước liên quan: one-unit-per-file, module-structure, table-conventions, module-registry, theme-tokens, messages, api-contract, code-conventions, form-page-header, toast-ownership. Chỉ chọn file cần chạy, không mặc định toàn bộ frontend tests.
- Playwright spec mới `tests/e2e/document-template-export.spec.ts`: Admin upload→mapping→publish; MEMBER xuất PERSONAL; Portal superuser không nâng owner; custom required; F5 nháp/tab/filter; all/selected/split; tải đủ 3 file, lỗi một định dạng, bàn phím, history/Quay lại. Dùng dữ liệu local/E2E, không production.
- `playwright-cli` khi triển khai: mở UI thật desktop/mobile 375px, vi/en, light/dark, VIEWER/MEMBER/MANAGER, xem ảnh screenshot, console và network. UX tokens giữ brand. Không đánh đạt từ source/unit test.
- Artifact QA: inspect XLSX bằng openpyxl để kiểm kiểu/merge/style/print/formula safety; mở Excel/LibreOffice, Word/LibreOffice bằng môi trường QA; render PDF **mọi trang** và xem ảnh, kiểm chữ tiếng Việt, trang ký, dài/ngắn và mẫu gốc. Dùng skills documents/spreadsheets/pdf khi thực sự tạo/kiểm file. So sánh visual dùng fixture ổn định, loại timestamp biến thiên. Không chấp nhận chỉ test MIME/zip mở được.

## 14. Lộ trình triển khai và cổng hoàn thành

| Phase | Công việc | Điều kiện qua phase |
| --- | --- | --- |
| P0 — spike kỹ thuật/pháp lý | Chốt D1–D8; benchmark 3 mẫu/3 định dạng; docxtpl sandbox; PDF fonts/overflow; giới hạn Vercel upload/download; kiểm nguồn và chuyển tiếp | Có bằng chứng artifact mở/in tốt + budget; chưa đạt không công bố template tùy biến |
| P1 — model và file boundary | Migration 5 model, constraints/index; IAM; DOCX upload; usage-bound private access và generated-private; immutable asset | sqlmigrate + migrate local, test rollback/IDOR/attachment boundary; không sửa schema Income |
| P2 — schema/renderer/catalog | Resolver/bindings, inspection/publish/versioning, báo cáo nội bộ đủ XLSX/DOCX/PDF; seed manifest có hash và fixtures | 3 định dạng cùng snapshot, mẫu nội bộ dùng được; danh mục persisted DB, không append enum làm record giả |
| P3 — Finance/export job | Snapshot adapter, prepare/freeze/idempotency/outbox/lease/cleanup, notification/callback | Giữ endpoint cũ, job duplicate/partial/cancel/purge đạt; schema và api:types cập nhật |
| P4 — UI Admin/Portal | Trang templates/version/export, wizard, URL state/i18n/history, cập nhật nút báo cáo | Kiểm UI thật và luồng local; không rò Admin resources/owner |
| P5 — mẫu thuế có kiểm chứng | Tải bản gốc, dựng 3 assets, map từng chỉ tiêu, khai missing inputs, xác minh áp dụng + rollout, golden fixtures | Chỉ mẫu có chứng cứ mới VERIFIED/PUBLISHED; mẫu chưa xác minh vẫn DRAFT không xuất như hồ sơ hoàn chỉnh |
| P6 — phát hành có kiểm soát | Quota/retention, telemetry không PII, hướng dẫn upload và thêm năm mới, rollback flags | Feature flag/Setting tắt luồng mới được, export cũ còn hoạt động; có runbook job và phục hồi |

Migration chỉ thêm model/index, không backfill/xóa dữ liệu cũ. Không chạy seed file nặng trong schema migration/post_migrate; post_migrate chỉ sync IAM/metadata nhẹ nếu phù hợp pattern. Seed command gọi service, idempotent theo seed_key/hash, không ghi đè bản người dùng sửa, không phục hồi template bị xóa và không tự publish file chưa test. File mẫu có manifest nằm trong thư mục tài sản được quản lý ở §phụ lục; kiểm kích thước deploy trước khi đóng gói binary vào backend.

Tài liệu cập nhật cùng lần code: `docs/modules/system/README.md`, `docs/modules/finance/README.md`, `docs/features/document-template-export.md` mới, `docs/features/portal-public-pages-and-reports.md`, `docs/features/attachment-visibility.md`, `docs/features/table-actions.md` nếu có ngoại lệ, `docs/common-catalog.md`, `docs/README.md`, `docs/architecture/infrastructure.md`, `docs/architecture/external-api-inventory.md` nếu thêm converter ngoài, `.env.example`/deployment.md khi thật sự thêm ENV. Knowledge Portal `backend/app/workspace/knowledge/client_portal/tai-chinh-thu-nhap.md` bổ sung cách xuất, giới hạn và phân biệt hồ sơ/nộp thuế; tool AI không được tự publish mẫu hoặc bỏ qua xác nhận trường người dùng quyết định. Chưa mở tool xuất tự động ở MVP, chỉ hướng dẫn/link màn hình.

### Tự kiểm plan và giới hạn xác minh

- Đã đối chiếu khung/checklist `tnx-create-plan`: hiện trạng/source, model, constraints, adapter, IAM ba tầng, private files, dependency, free-tier, API, UI/i18n/history, lỗi biên, tests theo endpoint và tài liệu.
- Tên hiện có và tên đề xuất phân biệt ở §3/§5/§8. Không khẳng định code/DB/job/template mới đã tồn tại.
- Nghiên cứu thuế có nguồn chính thức và trạng thái xác minh trong phụ lục. Chưa đủ điều kiện khẳng định tất cả mẫu pháp lý tại 04/12/2026 đã được rà đầy đủ; còn gate bản gốc/rollout và đối chiếu chỉ tiêu trước seed.
- Chưa tạo file mẫu Office/PDF, chưa cài dependency, chạy migration, benchmark hoặc kiểm UI thật. Các việc đó là deliverable triển khai được định nghĩa rõ trong P0–P5, không nằm trong kết quả lần lập plan.
- Khi thông qua nội dung, chạy `tnx-review-plan` để phản biện kế hoạch trước `tnx-start-task`. Không thao tác Git.
