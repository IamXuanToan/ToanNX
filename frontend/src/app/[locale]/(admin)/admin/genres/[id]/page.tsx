import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { NOVEL_API_ENDPOINTS } from "@/modules/novel/constants/api-endpoints";
import { GenreDetailView } from "@/modules/novel/views/genre/genre-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.genres`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.genres" });

/**
 * Ghép View `GenreDetailView` với tham số route của trang.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function AdminGenreDetailPage({
  params,
}: PageProps<"/[locale]/admin/genres/[id]">) {
  const { id } = await params;
  return (
    <GenreDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${NOVEL_API_ENDPOINTS.genres}/${id}/history`}
          fieldPrefix="novel.genres.fields"
        />
      }
    />
  );
}
