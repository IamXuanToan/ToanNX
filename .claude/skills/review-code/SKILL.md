---
name: review-code
description: "Review code và tự sửa lỗi xác nhận được trong repo ToanNX: reviewcode, review code cuối, soát trước commit hoặc review toàn hệ thống khi được yêu cầu rõ. Kiểm kiến trúc, docstring Python/JSDoc, comment, DRY, route, i18n, UI, bảo mật, hiệu năng, test, docs và shortcode/danh mục dùng chung. Mặc định theo tracker/phạm vi task; không tự quét cả repo sau mỗi sửa nhỏ."
---

# Review code cuối và tự sửa

Skill này tự đủ cho lượt rà cuối: `/review-code` trong Claude Code hoặc `$review-code` trong Codex, không cần dán `prompt.md`. Khi lệnh không có đối số, lấy phạm vi từ task đang làm trong hội thoại; nếu không có, dùng thay đổi staged, unstaged và untracked của worktree cùng caller/contract/test liên quan. Không mặc nhiên nhận mọi thay đổi cũ là của mình. Nếu worktree có nhiều mục đích độc lập, rà theo nhóm, giữ ranh giới mỗi nhóm; không soạn commit khi chưa được yêu cầu. Chỉ hỏi khi không thể xác định phạm vi nào một cách an toàn.

Đây là lượt rà cuối **có quyền sửa** trong phạm vi được giao: tìm lỗi bằng chứng rõ, sửa, rồi kiểm lại. Không chỉ đưa danh sách khuyến nghị. `docs/rules/` quyết định chuẩn; phân biệt lỗi đã xác nhận với rủi ro cần đo thêm.

## 1. Chốt phạm vi và đọc ngữ cảnh

1. **Chốt phạm vi từ sổ theo dõi `docs/reports/code-audit-tracker.md` trước khi quét**: chạy `uv run --no-project python scripts/audit_tracker.py list-pending --axis code --format paths` (lệnh tự đồng bộ file mới/file vừa sửa từ Git và working tree). Mặc định **chỉ rà các file đang `NEEDS_CHECK` ở trục `code` cùng caller/contract/test liên quan**, không rà lại các file đã `PASS` trừ khi người dùng yêu cầu review toàn bộ repo; ngoại lệ bắt buộc là toàn bộ shortcode/danh mục dùng chung theo mục 2.1 bên dưới.
2. Đọc `AGENTS.md`, `SYSTEM_CONTEXT.md`, `docs/README.md`, `docs/rules/common.md`, `docs/rules/git.md`, `docs/common-catalog.md`, rule `always_on`. Đọc `backend.md`/`frontend.md` và rule `glob` theo file liên quan; full-stack đọc cả hai. Đọc `docs/modules/<module>/README.md`, các `docs/features/` liên quan và `docs/architecture/`/`docs/guides/` khi chức năng đụng nền hoặc dịch vụ ngoài.
3. Kết hợp danh sách từ tracker với phạm vi người dùng nêu (nếu có) và `git status`/diff (staged, unstaged, untracked) để không sửa tràn sang việc độc lập. Nếu không xác định được ranh giới task, nêu giả định phạm vi trước khi tiếp tục.
4. Có graph thì `graphify query` để định vị, sau đó **đọc source thật** theo luồng `entrypoint → xử lý → dữ liệu → output`, cùng test và tài liệu. Không kết luận chỉ từ tên file, diff hoặc graph cũ. Đọc [bảng kiểm theo thay đổi](references/review-matrix.md); áp đúng các mục liên quan.

Trước khi phán đoán, đọc file nguồn hoàn chỉnh ở điểm đổi, caller/callee và base/common bị ảnh hưởng, test hiện có và doc mô tả hành vi. Phân biệt ba loại: vi phạm rule/bug chứng minh được, rủi ro cần thử/đo thêm, và sở thích thiết kế. Chỉ tự sửa vi phạm/bug đã xác nhận; nếu đo/thử xác nhận rủi ro là lỗi, sửa và kiểm lại. Rủi ro chưa xác minh phải được báo đúng mức.

## 2. Review có bằng chứng

### Cổng docstring/comment/DRY

Đọc và thực hiện [checklist tài liệu code và DRY](references/documentation-dry-checklist.md) trước khi đánh dấu file đã review. Bắt buộc đối chiếu signature với Google-style/JSDoc, cả helper private/named handler, comment cho logic khó và các gốc route/key/config bị lặp. Chạy AST checker đúng phạm vi; lint xanh hoặc có `/**`/triple quote không chứng minh tài liệu đúng. Ghi phát hiện theo symbol/file:dòng và kiểm lại sau sửa.

### Chế độ review toàn hệ thống (chỉ khi yêu cầu rõ)

- Các câu “review code toàn hệ thống/toàn repo” mở rộng inventory tới toàn bộ source và caller/contract liên quan, kể cả file đã PASS hoặc ngoài diff. Tracker là sổ kết quả, không được dùng danh sách pending để thu hẹp yêu cầu toàn hệ thống.
- Lập inventory BE/FE theo module và common, ghi tổng file, phần đã kiểm/chưa kiểm, báo cáo phát hiện và thứ tự xử lý. Có thể dùng `python scripts/check-code-docs.py --all --report docs/reports/<ngày>-code-docs.json` cho phần cấu trúc tài liệu; vẫn phải đọc source và rà các trục của review-matrix.
- Xử lý từng nhóm/module, ưu tiên ranh giới tin cậy và dữ liệu rồi docstring/comment/DRY, UI/i18n/hiệu năng; lưu tiến độ vào tracker/báo cáo, không đánh PASS cả module khi chỉ kiểm vài mẫu. Phần chưa đọc hoặc chưa kiểm động ghi rõ **Chưa kiểm**.
- Yêu cầu review toàn bộ source không mặc nhiên cho phép chạy full test suite, đổi contract hay thao tác production/Git. Test từng nhóm vừa sửa, tiếp tục tự sửa vi phạm đã được yêu cầu; chỉ chạy full suite nếu người dùng yêu cầu riêng.
- Yêu cầu chuẩn bị/cập nhật rule hoặc skill cho review tương lai không phải lệnh bắt đầu review toàn repo ngay lúc đó.

- Kiểm correctness, contract API/OpenAPI, kiến trúc, quyền/owner, ranh giới tin cậy, đầu vào, lỗi và dữ liệu bí mật. Với Django kiểm ORM chỉ trong repository, N+1/query-count, index/cache/chi phí free tier khi đường nóng bị chạm.
- Với Next/React kiểm dữ liệu Client qua React Query và `signal`, i18n vi/en, `Image`/`Link`, primitive shadcn, Tailwind token, responsive, bàn phím, aria, trạng thái loading/empty/error/forbidden, số request, render/bundle khi có dấu hiệu.
- Chọn skill chuyên môn theo phần review: `security-best-practices` cho đánh giá bảo mật Python/TS/JS trong phạm vi; `django-perf-review` cho nghi vấn Django; `vercel-react-best-practices` cho React/Next; `web-design-guidelines` cho UI/accessibility; `vitest`/`playwright-best-practices` khi sửa test; `playwright-cli` khi cần xem UI thật. `web-perf` chỉ khi có URL/môi trường để đo. Skill ngoài không ghi đè rule repo.
- Nạp skill chuyên môn **trước** phần rà tương ứng; mở `SKILL.md` đã cài và đọc tài liệu tham chiếu cần thiết. Nếu skill cần dùng chưa có trong project, cài vào `.agents/skills/` và `.claude/skills/`, kiểm tên/trigger; không thêm dependency ứng dụng chỉ để cài skill. Mỗi lượt review đều rà bảo mật theo rule repo; khi file Python/TS/JS chạm ranh giới tin cậy, nạp `security-best-practices` để review bảo mật chuyên sâu. Đọc `sepay` trước khi rà SePay, webhook thanh toán hoặc hóa đơn.
- Ghi file:dòng, hành vi sai, cách tái hiện hoặc bằng chứng, tác động. Không gán mức nghiêm trọng từ suy đoán; không gọi một cải thiện là đã đo nếu chỉ đọc code.


### 2.1. Cổng bắt buộc: toàn bộ shortcode/danh mục dùng chung

Mỗi lần gọi `reviewcode` / `review-code`, luôn lập inventory và rà toàn bộ shortcode/danh mục dùng chung theo `docs/rules/frontend.md` mục **Rà soát shortcode và danh mục khi reviewcode**, kể cả caller ngoài diff hoặc đã PASS. Không chỉ kiểm màn vừa sửa hay riêng `WorkspaceOptionSelect`. Người dùng giới hạn phạm vi rõ thì tuân theo và ghi phần chưa rà.

Đi đủ checklist nguồn DB/seed/FK, CRUD inline check/X, quyền, validate đúng field, focus/giữ nháp, request/cache/race, một toast, search select/chip và UI thật. Xem các hàng shortcode trong `references/review-matrix.md`. Lập bảng mỗi nơi: module/màn/field, caller/common/API, test hoặc bước tái hiện, kết quả **Đạt / Đã sửa / Chưa kiểm**. Không đóng dấu PASS chỉ vì static scan hoặc test common xanh; kiểm wiring từng caller, lưu/reload và nhánh lỗi/quyền liên quan. Chỉ chạy test liên quan, không suy ra quyền chạy full suite. Ghi rõ giới hạn trình duyệt/DB nếu chưa kiểm được.

## 3. Tự sửa, kiểm lại, bàn giao

### Thứ tự rà và điểm dừng

1. Dựng bản đồ thay đổi: file, mục đích, đường đi thực thi, quyền, contract và test. Ưu tiên lỗi có tác động cao: lộ dữ liệu/permission/secret, sai dữ liệu hoặc contract, crash, rồi UI/accessibility/i18n và hiệu năng. Áp từng hàng trong `references/review-matrix.md` có liên quan; ghi *không áp dụng* trong ghi chú nội bộ thay vì báo thành lỗi.
2. Với BE, kiểm endpoint và mọi điểm vào có đúng lớp, owner, bulk, OpenAPI, query count/N+1. Với FE, kiểm Client-only React Query + `signal`, route/vi-en, quyền ba tầng, shadcn/ui, Tailwind token, Image/Link/SVG, loading/empty/error/forbidden, keyboard/mobile. Kiểm tài liệu và `.env.example` khi contract đổi. Kiểm cả file đã mở theo rule file đó.
3. Khi review UI, dùng `web-design-guidelines`; dùng `ui-ux` nếu cần sửa luồng/bố cục; dùng `playwright-cli` để thấy UI thật khi có môi trường. Khi sửa unit/E2E test, dùng `vitest`/`playwright-best-practices`. Khi nghi chậm BE/FE, dùng `django-perf-review`/`vercel-react-best-practices`; chỉ dùng `web-perf` nếu có URL đo. Nêu rõ kết luận tĩnh và kết quả đo thực.
4. Mỗi phát hiện cần file:dòng, điều kiện tái hiện hoặc lập luận từ source, tác động và hướng sửa. Sửa lỗi xác nhận được, test đúng hành vi bị lỗi, kiểm lại chính phát hiện đó. Lặp đến khi không còn lỗi xác nhận được trong phạm vi; không sửa việc độc lập chỉ để làm đẹp repo. Nếu sửa lan sang contract/migration hoặc khoảng 10 file trở lên, thông báo tác động sớm.

Sửa từng nhóm lỗi xác nhận được trong phạm vi, kể cả test và tài liệu kéo theo. Nếu đổi contract API/migration hoặc lan khoảng 10 file trở lên, báo trước với tác động; tiếp tục phần sửa đã được yêu cầu và có thể hoàn tác. Không thêm dependency, thao tác production hoặc thay đổi không thể đảo ngược nếu chưa được cho phép. Không làm sạch thay đổi người dùng không liên quan.

Sau mỗi nhóm sửa, chạy format/lint/typecheck/test **đúng phần đã sửa** và tái kiểm vấn đề ban đầu. Backend test chỉ trên PostgreSQL local với `--reuse-db`; không chạy full suite chỉ vì đây là review cuối. Đổi OpenAPI thì chạy `pnpm api:types`; UI thì kiểm giao diện thật, responsive, console, Network nếu môi trường cho phép. Dừng khi không còn lỗi xác nhận được trong phạm vi hoặc chỉ còn việc cần thông tin/quyền từ bên ngoài; ghi rõ điều chưa xác minh.

Cuối cùng chạy `.agents/rules/90-done-checklist.md`. Sau khi sửa xong và kiểm tra lại đều đạt, đóng dấu các file vừa rà vào `docs/reports/code-audit-tracker.md` qua `uv run --no-project python scripts/audit_tracker.py mark-checked --axis code --files <files...> --status <PASS|FIXED> --note "<tóm tắt>"` (dùng `FIXED` cho file có tự sửa trong lượt này, `PASS` cho file đạt). Nếu trong lượt review người dùng đặt ra rule hoặc quy chuẩn mới chưa có trong `docs/rules/`, tự động cập nhật đồng bộ ngay vào `docs/rules/`, `.agents/rules/`, `AGENTS.md`, `CLAUDE.md`, `prompt.md` (kèm test quy ước nếu kiểm được) và chạy `python scripts/sync-ai-rules.py` (`--check`) trong cùng lượt. Báo phạm vi đã rà, lỗi đã sửa (file:dòng và bằng chứng) hoặc không có phát hiện, lỗi còn lại và lý do, kiểm tra đã chạy, phần UI/hiệu năng/bảo mật mới kiểm tĩnh, tài liệu/contract đã đồng bộ. Không ghi “đạt” cho phần chưa kiểm. Không tự thao tác Git và không tự gợi ý nội dung commit; chỉ soạn commit demo (`commit-demo`) hoặc thực hiện commit/push (`commit-push`) khi người dùng yêu cầu riêng, và tuyệt đối không thêm `Co-Authored-By:` hay nguồn bên ngoài.

Trước khi kiểm shortcut, đối chiếu giới hạn 2–3 trường cơ bản tại `docs/rules/frontend.md`: tài nguyên nhiều cấu hình phải dùng trang riêng, không ẩn bớt trường để ép vào popup. `Platform` trên form Thu nhập chỉ là search select, không có shortcut CRUD.
