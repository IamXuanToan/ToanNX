import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { NOVEL_API_ENDPOINTS } from "@/modules/novel/constants/api-endpoints";
import { TagDetailView } from "@/modules/novel/views/tag/tag-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.tags`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.tags" });

/**
 * Ghép View `TagDetailView` với tham số route của trang.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function AdminTagDetailPage({
  params,
}: PageProps<"/[locale]/admin/tags/[id]">) {
  const { id } = await params;
  return (
    <TagDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${NOVEL_API_ENDPOINTS.tags}/${id}/history`}
          fieldPrefix="novel.tags.fields"
        />
      }
    />
  );
}
