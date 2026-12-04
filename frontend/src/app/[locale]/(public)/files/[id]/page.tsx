import { FileAccessView } from "@/modules/system/views/attachment/file-access-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.fileAccess.title`.
 */
export const generateMetadata = createPageMetadata({
  title: "system.fileAccess.title",
  index: false,
});

/**
 * Link chia sẻ của file riêng tư (`/tep/{id}`): có quyền thì mở file, không thì báo không có quyền.
 *
 * @param props - Tham số route.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns FileAccessView.
 */
export default async function FileAccessPage({ params }: PageProps<"/[locale]/files/[id]">) {
  const { id } = await params;
  return <FileAccessView id={id} />;
}
