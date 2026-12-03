import { NotificationDeliveryView } from "@/modules/system/views/notification-delivery/notification-delivery-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.notifications.deliveries.title`.
 */
export const generateMetadata = createPageMetadata({
  title: "system.notifications.deliveries.title",
});

/**
 * Ghép View `NotificationDeliveryView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <NotificationDeliveryView />;
}
