import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { UTILITIES_API_ENDPOINTS } from "@/modules/utilities/constants/api-endpoints";
import { PageDetailView } from "@/modules/utilities/views/page/page-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.nav.pages`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.nav.pages" });

/**
 * Trang soạn trang tùy chỉnh (module Tiện ích) + lịch sử thay đổi (Journal) qua slot `history`.
 *
 * @param props - Tham số route.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns PageDetailView.
 */
export default async function CustomPageDetailPage({
  params,
}: PageProps<"/[locale]/admin/pages/[id]">) {
  const { id } = await params;
  return (
    <PageDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${UTILITIES_API_ENDPOINTS.pages}/${id}/history`}
          fieldPrefix="utilities.customPages.pages.fields"
        />
      }
    />
  );
}
