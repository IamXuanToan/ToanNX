# Kiểm tra trước commit/push — 01/12/2026

## Phạm vi

Worktree develop gồm ba nhóm độc lập đã được yêu cầu qua hội thoại: sửa danh mục dùng chung, tùy chỉnh Donate, chuẩn hóa skill/rule/audit. Tách commit theo nhóm; không thêm dependency, secret, output build hoặc trailer nguồn AI. Hook .githooks/commit-msg và pre-push được giữ nguyên và sử dụng. Remote origin/develop đồng bộ trước khi tạo commit (ahead/behind 0/0).

## Bằng chứng CI

| Cổng | Kết quả |
| --- | --- |
| Rule parity | 16 rule khớp |
| Skill registry/metadata/mirror | 20 skill canonical khớp, 6 cặp scope, link tài nguyên tồn tại |
| Script tool tests | 13 đạt; lint/format/mypy/docstring đạt |
| Backend format/lint/mypy | 1.501 file format sạch; 1.093 source mypy sạch |
| OpenAPI | Validate --fail-on-warn với DJANGO_DEBUG=False đạt |
| Migration | makemigrations --check --dry-run: No changes detected |
| PostgreSQL local tests | 1.681 đạt, --reuse-db |
| API types | Sinh lại, không có diff api-schema.gen.ts |
| Frontend lint/format/typecheck | Đạt, không nới warning hoặc bỏ gate |
| Frontend unit tests | 114 file, 1.108 test đạt |
| Production build | Đạt, 215 trang tĩnh; tsconfig không đổi |

Một output OpenAPI tạm trong frontend từng làm format báo lỗi; đã xóa và format chạy lại đạt. Không chạy toàn bộ E2E vì không thuộc CI được gọi; E2E Donate liên quan đã chạy 2 luồng đạt ở lượt triển khai trước, UI desktop/mobile đã xem ảnh. Các audit ứng dụng toàn hệ thống chưa được chạy; không lấy CI thay global review.

## Chuẩn bị push

Hai commit tính năng/sửa lỗi được tạo trước commit skill/audit. Tại thời điểm ghi báo cáo này, push chưa thực hiện; chỉ push sau khi stage/check hook xong, sau đó xác nhận origin/develop bằng Git và thông báo kết quả thực tế trong câu trả lời. Không tự đóng backlog tracker chỉ vì CI đạt. Báo cáo review bộ skill: [skills/global](../../skills/global/2026-12-01-review-skills.md).
