# Rút gọn tên skill và phạm vi review plan — 01/12/2026

## Phạm vi

Theo yêu cầu người dùng: xóa tnx-commit-demo; bỏ hậu tố -git-diff ở 5 review mặc định, giữ -global cho kiểm toàn hệ thống; gộp hai review plan thành tnx-review-plan kiểm đủ case của plan được giao. Không chạy các workflow audit ứng dụng trong lượt này; chỉ chỉnh và kiểm bộ skill/rule/registry.

Worktree sạch trên develop tại HEAD a043ec0 khi bắt đầu. Bao gồm source/mirror, link gọi/reference, docs/rules, AGENTS/CLAUDE/prompt, mục lục và test registry. Báo cáo cũ trong docs/audit được giữ như lịch sử, không đổi kết quả cũ.

## Inventory và kết quả

| Nhóm | Thay đổi | Kết quả |
| --- | --- | --- |
| Commit demo | Xóa thư mục nguồn/mirror và bỏ khỏi registry/routing | Không còn entrypoint hoặc lời gọi hiện hành |
| Code/UI/security/i18n/permission | 5 tên mặc định không hậu tố; 5 tên -global | Metadata giữ đúng scope git-diff/global; default sạch thì báo Không có thay đổi và dừng |
| Review plan | Một tnx-review-plan, scope plan | Đọc toàn bộ plan mục tiêu và kiểm mọi case; không phụ thuộc Git, không tự quét mọi plan |
| Tài nguyên dùng chung | Giữ engine/matrix, sửa link sau đổi thư mục | Kiểm tất cả link Markdown nội bộ skill tồn tại |
| Rule và index | Đồng bộ 3 thay đổi trên ở nguồn/bản sinh | Mục lục audit ghi plan riêng, không đặt trong cột global/diff |
| Regression | Tên đã bỏ bị chặn; plan không chấp nhận scope global/git-diff | 16 test công cụ đạt |

## Kiểm tra

- 18 skill metadata/registry/Codex-Claude parity và 16 rule sync.
- Ruff format/lint, mypy, docstring checker cho script registry; 16 unittest công cụ đạt.
- CI backend: format/lint/mypy/migration/OpenAPI đạt; 1.681 test PostgreSQL local --reuse-db đạt.
- CI frontend/API types: lint/format/typecheck và 1.108 test đạt, không có diff API types/tsconfig; đang chờ production build trước commit/push.

## Giới hạn

Không chạy full E2E hoặc audit UI toàn hệ thống vì đây là thay đổi skill/rule. Quy trình review plan được kiểm về phạm vi, link và metadata, không đánh PASS các plan ứng dụng. Chỉ push sau khi tất cả cổng CI được gọi đã đạt, không bỏ hook và không thêm trailer AI.
