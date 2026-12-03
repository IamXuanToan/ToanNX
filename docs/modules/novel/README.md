# Module Novel (`novel`)

Quản lý và đọc truyện tiểu thuyết. Phụ thuộc `system`.

- BE: `backend/app/novel/` · FE: `frontend/src/modules/novel/`
- URL quản trị: `/quan-tri/truyen/...` · nhóm `novel`

## Model

`Novel`, `Chapter`, `Author`, `Genre`, `Tag`; dữ liệu người đọc: `Favorite`, `ReadingHistory`.

## Quyền

| Class | Tài nguyên | `MEMBER` |
| --- | --- | --- |
| `NovelPermission` | `novel` (+ `manage_all`, `import`) | read, create, update, delete |
| `ChapterPermission` | `chapter` | read, create, update, delete |
| `AuthorPermission` | `author` | read |
| `GenrePermission` | `genre` | read |
| `TagPermission` | `tag` | read |

Tác giả, thể loại, tag là danh mục dùng chung: thành viên chỉ chọn, không tạo/sửa.

## Màn quản trị

| Cụm | Màn | Route |
| --- | --- | --- |
| Nội dung | Truyện · Chương | `tac-pham`, `chuong-truyen` |
| Danh mục | Tác giả · Thể loại · Tag | `tac-gia`, `the-loai`, `the` |

## Trang công khai

Danh mục truyện, chi tiết truyện, trang đọc chương, truyện yêu thích, lịch sử đọc.

Các màn danh sách, chi tiết, yêu thích và lịch sử dùng khung căn giữa có khoảng đệm ở cả desktop/mobile.
Gốc URL `novels`/`truyen` được dành riêng cho module, bao gồm các trang con lịch sử và yêu thích;
không dùng làm đoạn đường dẫn trang tùy chỉnh.

Tab lịch sử của tác giả, thể loại, tag và chương gọi `GET /api/v1/novel/<resource>/<id>/history`
với quyền `read` tương ứng. Endpoint dùng lịch sử `JournalTracker` và kiểm phạm vi của bản ghi.
Lần đọc chương đầu tiên dùng `get_or_create` theo người đọc/chương để nhiều thiết bị đọc đồng thời
không tạo bản ghi trùng hoặc làm API trả 409; những lần sau cập nhật thời điểm đọc.

## Sự kiện, webhook, callback

Không có.

### Kho Truyện: lỗi, phân trang và URL

Kho Truyện dùng useNovels/khóa cache chung với quản trị, SearchInput và DataPagination; tìm kiếm chỉ gửi khi Enter. Search, status, page, pageSize và ordering đồng bộ URL qua useTableState, tải lại vẫn giữ bộ lọc/trang. View kiểm novel.read ngoài cờ nhóm nghiệp vụ Novel. Lỗi API có QueryErrorState và nút thử lại, không hiển thị thành danh sách rỗng. Bộ đếm chương tiếng Anh dùng số ít/số nhiều ICU; thống kê trên thẻ tự xuống dòng khi giá trị dài.
