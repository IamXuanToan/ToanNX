# Rà Sonner toàn frontend — 30/11/2026

## Nguyên nhân và sửa

Hệ thống chỉ render một `Toaster` tại `AppProviders`. `useResourceMutation` tự báo thành công, nhưng một số form còn gọi `toast.success` sau `mutateAsync`, tạo hai thông báo khác nội dung cho cùng request.

Đã bỏ thông báo lặp tại 13 caller: tạo trang, QR Portal, cài đặt JSON/OAuth, cấu hình Trợ lý, nhắc việc/chủ đề, tài sản/bảo hành, dịch vụ/gia hạn, két sắt và quy tắc nền tảng. Mutation chung giữ thông báo chuẩn. Nhánh quy tắc nháp có thông báo riêng vì không gọi API; nhánh xóa API để mutation báo lỗi/thành công.

Rà các lời gọi Sonner còn lại trên source: thông báo sao chép, phiên đăng nhập, mutation tự quản lý, bulk tự quản lý và các hook có `success:false` được giữ. Không thêm ID dùng chung, debounce hay giới hạn số toast để che lỗi.

## Ngăn tái diễn

- `tests/unit/toast-ownership.test.ts`: quét source frontend bằng TypeScript AST, phát hiện caller báo thành công sau hook mutation tự báo, catch báo lỗi lặp và render nhiều `Toaster`. Tách nhánh return sớm để không nhầm thao tác nháp với thao tác API. Đây là kiểm tra quy ước cho hook import trực tiếp; callback động và chuỗi wrapper phức tạp vẫn cần review caller.
- `tests/unit/resource-mutation-toast.test.tsx`: một thành công → một toast; một lỗi → một toast lỗi; `success:false`/`toastError:false` không tự báo; hai thao tác độc lập nhận hai thông báo riêng.
- Rule nguồn `docs/rules/frontend.md` và các bản AGENTS/CLAUDE/prompt/AI đã đồng bộ: mỗi kết quả chỉ một nơi chịu trách nhiệm báo.

## Kiểm chứng

- 13 test thuộc quy ước toast, mutation chung, form nhắc việc và quy tắc nền tảng đạt; lint các file sửa và typecheck đạt.
- Trình duyệt thật: lưu nguyên tên/màu chủ đề có sẵn, PATCH trả 200, chỉ một toast “Đã lưu.” ở desktop; ảnh `.playwright-cli/single-toast-desktop.png` đã xem. Kiểm thêm mobile trong cùng luồng.
- Không thử ghi dữ liệu ở mọi màn toàn hệ thống; phạm vi toàn hệ thống được rà bằng source và test quy ước, kiểm giao diện thực tế ở luồng đã tái hiện. Không đổi API/backend hoặc chạy toàn bộ suite.
