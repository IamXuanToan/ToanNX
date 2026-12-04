import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { UTILITIES_API_ENDPOINTS } from "@/modules/utilities/constants/api-endpoints";
import { PageFeedbackDetailView } from "@/modules/utilities/views/page-feedback/page-feedback-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.feedbacks.detailTitle`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.feedbacks.detailTitle" });

/**
 * Trang chi tiết góp ý / báo lỗi trong Client Portal kèm tab lịch sử thay đổi.
 *
 * @param props - Tham số route chứa `id`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns PageFeedbackDetailView ở chế độ Portal.
 */
export default async function PortalFeedbackDetailPage({
  params,
}: PageProps<"/[locale]/portal/feedbacks/[id]">) {
  const { id } = await params;
  return (
    <PageFeedbackDetailView
      id={id}
      routeContext="portal"
      history={
        <RecordHistoryView
          path={`${UTILITIES_API_ENDPOINTS.pageFeedbacks}/${id}/history`}
          fieldPrefix="utilities.feedbacks.fields"
        />
      }
    />
  );
}
