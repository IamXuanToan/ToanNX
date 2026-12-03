import { PortalShortLinkListView } from "@/modules/portal/views/short-link/portal-short-link-list-view";

/**
 * Ghép View `PortalShortLinkListView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function PortalShortLinksPage() {
  return <PortalShortLinkListView />;
}
