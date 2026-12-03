import { UTILITIES_API_ENDPOINTS } from "@/modules/utilities/constants/api-endpoints";
import { PagePathDetailView } from "@/modules/utilities/views/page-path/page-path-detail-view";
import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.nav.pagePaths`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.nav.pagePaths" });

/**
 * Trang chi tiết đường dẫn giữa + lịch sử thay đổi (Journal) qua slot `history`.
 *
 * @param props - Tham số route.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns PagePathDetailView.
 */
export default async function PagePathDetailPage({
  params,
}: PageProps<"/[locale]/admin/page-paths/[id]">) {
  const { id } = await params;
  return (
    <PagePathDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${UTILITIES_API_ENDPOINTS.pagePaths}/${id}/history`}
          fieldPrefix="utilities.customPages.paths.fields"
        />
      }
    />
  );
}
