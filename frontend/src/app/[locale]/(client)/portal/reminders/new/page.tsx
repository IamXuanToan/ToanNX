import { ReminderCreateView } from "@/modules/workspace/views/reminder/reminder-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.reminders.createTitle`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.reminders.createTitle",
});

/**
 * Trang tạo Nhắc việc cá nhân mới.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function ReminderCreatePage() {
  return <ReminderCreateView />;
}
