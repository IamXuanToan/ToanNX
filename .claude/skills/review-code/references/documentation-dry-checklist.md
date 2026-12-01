# Cổng docstring, comment và DRY

Nguồn chuẩn: `docs/rules/common.md` §4, `backend.md` mục **Docstring Python**, `frontend.md` §2. Áp dụng cho từng file trong phạm vi, gồm helper private, không chỉ phần diff hoặc export mới.

## Kiểm tự động cấu trúc

- Phạm vi thường: `python scripts/check-code-docs.py --files <source.py> <source.ts> <source.tsx>`.
- Chỉ khi người dùng yêu cầu toàn hệ thống: `python scripts/check-code-docs.py --all --report docs/reports/<ngày>-code-docs.json`.
- Công cụ dùng Python AST và TypeScript AST/type checker; không import/thực thi ứng dụng, không tự sửa source. Nó kiểm class/hàm/helper có tên, signature, phần trả về và lỗi chủ động; callback ẩn danh ngắn được bỏ qua. Test/migration/file sinh có chuẩn riêng, không nằm trong lượt quét này.
- Báo cáo JSON giữ danh sách file đã quét và phát hiện. AST không xác minh tiếng Việt tự nhiên, mô tả đúng nghiệp vụ, chất lượng comment hay DRY theo ý nghĩa. **Không đánh PASS chỉ vì công cụ, lint hoặc grep xanh.**

## Đọc source và đối chiếu bằng tay

1. Lập danh sách symbol: class, hàm/method, helper `_private`, hook, service method, exported type/constant. So signature với tài liệu: tên tham số, keyword-only/options/props, callback, mặc định, kết quả, lỗi và side effect.
2. Python Google-style: `Args` (trừ self/cls), `Returns` hoặc `Yields`, `Raises` cho lỗi caller cần xử lý. Đọc cả thân hàm: không lấy return/raise của helper lồng làm hợp đồng của hàm ngoài; None không cần Returns giả. Ví dụ `_validate_color` phải mô tả định dạng #RRGGBB, chuẩn hóa và lỗi validation.
3. Next.js/TypeScript: `@param` cho từng tham số; object options/props có mô tả field/callback/mặc định qua kiểu hoặc tag con; `@returns` giải thích state/ref/handler và điều kiện sẵn sàng. Hàm quá bốn tham số vị trí chuyển sang object options. Type/hằng không dùng tag hàm giả.
4. Comment tại logic không hiển nhiên: vì sao kiểm origin **và** source, thứ tự bắt tay, đồng bộ query không reload, retry/cleanup, quyền/owner, cache/fallback. Comment phải khớp code và giải thích ràng buộc, không nhắc lại phép gán hoặc dùng làm vỏ che một hàm quá dài.
5. DRY: tra caller và catalog trước khi tạo common. So route root/segment/key/config có cùng vai trò; dẫn xuất route con từ hằng gốc, tái dùng trong bảng locale/segment khi cùng ý nghĩa. Không gom hai contract độc lập chỉ vì cùng text. Giữ URL, literal type, locale, API và hành vi cũ; test mapping trước/sau.

## Bằng chứng và sửa

- Mỗi phát hiện: file:dòng, symbol/nhóm chuỗi, điều còn thiếu hoặc mô tả sai, tác động đến người dùng/caller, sửa và kiểm lại.
- Chỉ sửa comment không đổi hành vi: lint/format và kiểm AST liên quan. Đổi signature/route/common thì typecheck và test caller/route; không tự chạy toàn bộ suite.
- Docstring view/method HTTP đi vào OpenAPI: chạy `pnpm api:types`. Docstring helper validator thuần không yêu cầu sinh lại schema khi contract không đổi.
- Khi review toàn hệ thống, giữ inventory và số file đã kiểm/chưa kiểm theo module. Thiếu thời gian/môi trường thì để **Chưa kiểm**, không bỏ helper private hay chỉ đọc file vừa sửa rồi kết luận cả hệ thống đạt.
