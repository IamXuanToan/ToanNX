import { PortalProfileView } from "@/modules/portal/views/profile/portal-profile-view";

/**
 * Ghép View `PortalProfileView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function PortalProfilePage() {
  return <PortalProfileView />;
}
