import { AdminNovelListView } from "@/modules/novel/views/novel/admin-novel-list-view";

/**
 * Ghép View `AdminNovelListView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminNovelPage() {
  return <AdminNovelListView />;
}
