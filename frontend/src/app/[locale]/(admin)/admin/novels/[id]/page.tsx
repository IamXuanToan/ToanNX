import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { NOVEL_API_ENDPOINTS } from "@/modules/novel/constants/api-endpoints";
import { NovelEditView } from "@/modules/novel/views/novel/novel-edit-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.novels`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.novels" });

/**
 * Ghép View `NovelEditView` với tham số route của trang.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function AdminNovelDetailPage({
  params,
}: PageProps<"/[locale]/admin/novels/[id]">) {
  const { id } = await params;
  return (
    <NovelEditView
      id={id}
      history={
        <RecordHistoryView
          path={`${NOVEL_API_ENDPOINTS.novels}/${id}/history`}
          fieldPrefix="novel.novelForm.fields"
        />
      }
    />
  );
}
