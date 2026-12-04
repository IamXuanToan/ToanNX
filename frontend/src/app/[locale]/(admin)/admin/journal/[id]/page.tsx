import { JournalEntryDetailView } from "@/modules/system/views/journal-entry/journal-entry-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.journal.detail.title`.
 */
export const generateMetadata = createPageMetadata({ title: "system.journal.detail.title" });

/**
 * Trang chi tiết một mục nhật ký.
 *
 * @param props - Tham số route.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns JournalEntryDetailView.
 */
export default async function JournalEntryPage({
  params,
}: PageProps<"/[locale]/admin/journal/[id]">) {
  const { id } = await params;
  return <JournalEntryDetailView id={id} />;
}
