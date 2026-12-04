import { AttachmentLibraryView } from "@/modules/system/views/attachment/attachment-library-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `common.nav.attachments`.
 */
export const generateMetadata = createPageMetadata({ title: "common.nav.attachments" });

/**
 * Trang thư viện tệp trong nhóm Hệ thống.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AttachmentsPage() {
  return <AttachmentLibraryView />;
}
