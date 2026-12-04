# Review bộ skill — global — 01/12/2026

## Phạm vi và chuẩn bị

Người dùng yêu cầu chuẩn hóa toàn bộ skill nội bộ và commit/push sau khi đạt. Inventory gồm 20 entrypoint (12 review trong 6 cặp, 8 skill triển khai/hỗ trợ), 6 quy trình chuyên môn dùng chung, reference/script phụ, mirror Claude, rule, registry và kho báo cáo. Skill ngoài giữ tên/nội dung upstream. Đây là review bộ skill, không phải thực hiện global audit code/UI/security toàn ứng dụng.

Chuẩn bị: đọc skill-creator, tnx-commit-push, rule/docs/Git/CI, kiểm nhánh develop và hook .githooks. Không thêm dependency. Test backend chỉ PostgreSQL local --reuse-db; không full E2E, không ghi production.

## Inventory

| Skill | Phạm vi | Đã đối chiếu | Kết quả/giới hạn |
| --- | --- | --- | --- |
| `tnx-start-task` | theo task | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-fix` | theo task | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-review-code-global` | global | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-review-code-git-diff` | git-diff | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-review-ui-global` | global | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-review-ui-git-diff` | git-diff | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-review-security-global` | global | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-review-security-git-diff` | git-diff | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-i18n-audit-global` | global | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-i18n-audit-git-diff` | git-diff | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-permission-audit-global` | global | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-permission-audit-git-diff` | git-diff | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-review-plan-global` | global | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-review-plan-git-diff` | git-diff | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-create-plan` | theo task | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-test` | theo task | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-refactor` | theo task | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-db-migration` | theo task | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-commit-demo` | theo task | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |
| `tnx-commit-push` | theo task | Metadata, routing, tài nguyên/link, mirror và ranh giới hành động | Đạt cấu trúc; không chạy audit ứng dụng qua skill |

## Finding và tái kiểm

| ID | Vấn đề trước sửa | Cách sửa và bằng chứng | Trạng thái |
| --- | --- | --- | --- |
| SKL-001 | Tên review không phân biệt kiểm toàn bộ với diff | 6 cặp tên canonical, metadata review-axis/review-scope; registry/routing kiểm đủ 20 skill | Đã sửa và kiểm lại |
| SKL-002 | Git diff sạch tự chuyển global gây mở rộng ngoài ý muốn | Diff sạch lưu Không có thay đổi và dừng; global gọi riêng | Đã sửa, đối chiếu entrypoint/quy trình/rule |
| SKL-003 | Tracker pending và ngoại lệ toàn bộ shortcode làm sai scope diff | Tracker chỉ là lịch sử; diff kiểm thay đổi và caller/common, global inventory đầy đủ kể cả PASS | Đã sửa, đối chiếu rule và checklist |
| SKL-004 | Báo cáo rải ở docs/reports, một số workflow chỉ trả chat | Chuyển 26 tài liệu cũ sang docs/audit, giữ 2 audit sẵn có; mọi review có báo cáo theo trục/mode, index/mẫu chung | Đã sửa và kiểm đường dẫn |
| SKL-005 | Review plan có ví dụ --source mà audit_tracker không hỗ trợ | Bỏ cờ sai, giữ --files/--note hợp lệ | Đã sửa và đối chiếu parser |
| SKL-006 | Review cần đọc kết quả cũ, điều kiện môi trường và tiến độ nhưng chưa đồng nhất | Bắt buộc chuẩn bị công cụ/DB/quyền/dữ liệu, đọc case cũ, inventory và báo cáo Chưa kiểm/tái kiểm theo từng nhóm | Đã sửa; quy trình đã đối chiếu |
| SKL-007 | Di chuyển quy trình có thể làm link references/cross-skill sai | Một engine tại global/references, hai entrypoint dùng chung; kiểm tất cả Markdown link skill đều tồn tại | Đã kiểm lại, không còn link lỗi |
| SKL-008 | Parity chỉ kiểm toàn cây của nhóm hỗ trợ, chưa bao hết workflow | Kiểm mọi tài nguyên của cả 20 skill, canonical namespace/registry, metadata scope và mirror | Đã sửa; test âm bắt scope sai và tên sai |
| SKL-010 | Tracker giữ cả file đã xóa chưa commit sau đổi thư mục | Lọc file thực sự tồn tại, thêm regression test giữ file untracked mới và bỏ file đã xóa; default tracker/exclude trỏ docs/audit | Đã sửa và kiểm lại |
| SKL-009 | Hứa tìm hết mọi lỗi trong một lượt review plan, security yêu cầu chạy lại case ngoài scope | Chuyển sang inventory/tiến độ/bằng chứng, case bảo mật tái chạy trong phạm vi; không suy ra toàn hệ thống từ ít test | Đã sửa, đối chiếu quy trình |

## Lệnh kiểm và kết quả

- check-workflow-skills.py: 20 skill khớp Codex/Claude, registry và routing.
- sync-ai-rules.py --check: 16 rule khớp; kiểm metadata bằng quick_validate của skill-creator và link tài nguyên.
- Python tool unit tests: 13 đạt; ruff/mypy/docstring cho script thay đổi.
- CI backend: format/lint/mypy/OpenAPI/migration đạt; 1.681 test PostgreSQL local đạt.
- API types: sinh lại từ OpenAPI, không có diff kiểu API.
- CI frontend: lint/format/typecheck đạt; 1.108 test trong 114 file đạt; production build đạt (215 trang tĩnh), không có diff tsconfig.
- Một lượt format CI đầu tiên phát hiện file OpenAPI tạm .ci-schema.yaml do kiểm tra local tạo trong frontend; đã xóa output tạm và chạy lại format đạt. Không nới gate.

## Giới hạn và việc còn lại

Không thực thi từng skill để audit toàn ứng dụng hoặc thực hiện thao tác phá dữ liệu. Không đánh PASS các trục ứng dụng chỉ vì CI hoặc cấu trúc skill đạt. Báo cáo kiểm tra ở các lượt trước được chuyển nơi lưu, giữ nội dung/lịch sử, không diễn giải như đã tái kiểm hiện tại. Tracker còn backlog riêng; không tự đóng dấu hàng loạt. Production build đã đạt. Kết quả push được ghi nhận trong báo cáo commit/push của lượt này và câu trả lời cuối.
