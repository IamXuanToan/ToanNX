import { AnnouncementCreateView } from "@/modules/system/views/announcement/announcement-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.notifications.announcements.title`.
 */
export const generateMetadata = createPageMetadata({
  title: "system.notifications.announcements.title",
});

/**
 * Ghép View `AnnouncementCreateView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <AnnouncementCreateView />;
}
