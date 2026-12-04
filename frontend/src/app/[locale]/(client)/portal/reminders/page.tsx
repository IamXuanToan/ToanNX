import { ReminderListView } from "@/modules/workspace/views/reminder/reminder-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.reminders.title`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.reminders.title",
});

/**
 * Trang danh sách Nhắc việc cá nhân.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function RemindersPage() {
  return <ReminderListView />;
}
