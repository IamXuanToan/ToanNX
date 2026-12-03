import { PortalPageListView } from "@/modules/portal/views/page/portal-page-list-view";

/**
 * Ghép View `PortalPageListView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function PortalPagesPage() {
  return <PortalPageListView />;
}
