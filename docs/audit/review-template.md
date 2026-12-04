# Review — tên trục / phạm vi

Review plan ghi plan mục tiêu và ma trận case đầy đủ, không phân loại Git/global. Các trục khác ghi phạm vi git-diff hoặc global theo workflow được gọi.

## Phạm vi và chuẩn bị

- Thời điểm Asia/Saigon, Git HEAD/base SHA, mode và yêu cầu giới hạn của người dùng.
- File staged/unstaged/untracked/rename/delete hoặc inventory global; các caller/common kéo theo và lý do.
- Môi trường, công cụ, DB, tài khoản/vai trò và dữ liệu mẫu (không ghi secret).
- Báo cáo/finding cũ đã đọc và các điều kiện còn thiếu.

## Inventory và tiến độ

| Đối tượng/file/màn | Tab/biến thể/caller | Trong phạm vi vì | Đã đọc/kiểm tĩnh | Test/UI/đo thực tế | Trạng thái | Bằng chứng/lý do chưa kiểm |
| --- | --- | --- | --- | --- | --- | --- |

Global: ghi tổng và đủ hàng, không lấy mẫu thay inventory. Diff: ghi ranh giới tác động và phần ngoài phạm vi. UI: từng màn/tab/tab lồng và các locale/quyền/viewport/theme cần kiểm phải có hàng hoặc nêu thiếu rõ ràng.

## Finding và tái kiểm

| ID / liên kết finding cũ | Mức tác động | File:dòng hoặc màn/tab | Bước tái hiện, kỳ vọng và thực tế | Nguyên nhân/cách sửa | Trạng thái | Bằng chứng tái kiểm mới |
| --- | --- | --- | --- | --- | --- | --- |

## Lệnh đã chạy và kết quả

Ghi đúng lệnh, phạm vi, mã thoát/số test và bằng chứng. Phân biệt API thật/mocks; phân biệt kiểm tĩnh và thao tác UI/đo thực. Không suy ra “đạt” từ lệnh chưa chạy hoặc lệnh đã fail.

## Bao phủ, việc còn lại và kết luận

- Tổng đối tượng, đã kiểm/đạt/có lỗi/đã sửa/chưa kiểm/không áp dụng.
- Finding còn mở, phần chưa kiểm, nguyên nhân và cách chuẩn bị để tiếp tục.
- Dữ liệu kiểm thử đã dọn hoặc bản ghi còn cần xử lý.
- Kết luận trong đúng phạm vi, link báo cáo và ghi nhận lượt này vào `docs/audit/README.md`.

Điều kiện hoàn tất: inventory đã kiểm đủ, không còn lỗi xác nhận được chưa sửa và mọi bản sửa tái kiểm đạt. Nếu có chặn thực tế, báo cáo này chỉ là tiến độ CHƯA HOÀN TẤT; ghi bằng chứng chặn, phần độc lập đã xử lý và điều kiện cần gỡ, không chấp nhận lỗi còn lại làm bàn giao cuối.
