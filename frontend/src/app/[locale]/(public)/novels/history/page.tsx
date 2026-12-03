import { ReadingHistoryView } from "@/modules/novel/views/reading-history/reading-history-view";

/**
 * Ghép View `ReadingHistoryView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function ReadingHistoryPage() {
  return <ReadingHistoryView />;
}
