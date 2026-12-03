import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { NOVEL_API_ENDPOINTS } from "@/modules/novel/constants/api-endpoints";
import { ChapterDetailView } from "@/modules/novel/views/chapter/chapter-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.chapters`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.chapters" });

/**
 * Ghép View `ChapterDetailView` với tham số route của trang.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function AdminChapterDetailPage({
  params,
}: PageProps<"/[locale]/admin/chapters/[id]">) {
  const { id } = await params;
  return (
    <ChapterDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${NOVEL_API_ENDPOINTS.chapters}/${id}/history`}
          fieldPrefix="novel.chapters.fields"
        />
      }
    />
  );
}
