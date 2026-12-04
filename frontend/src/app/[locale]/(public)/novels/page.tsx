import { NovelListView } from "@/modules/novel/views/novel/novel-list-view";

/**
 * Ghép View `NovelListView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function NovelListPage() {
  return <NovelListView />;
}
