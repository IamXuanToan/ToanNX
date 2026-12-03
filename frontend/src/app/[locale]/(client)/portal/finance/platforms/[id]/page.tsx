import { FINANCE_API_ENDPOINTS } from "@/modules/finance/constants/api-endpoints";
import { PlatformDetailView } from "@/modules/finance/views/platform/platform-detail-view";
import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `finance.nav.platforms`.
 */
export const generateMetadata = createPageMetadata({ title: "finance.nav.platforms" });

/**
 * Chi tiết nền tảng cá nhân.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <PlatformDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${FINANCE_API_ENDPOINTS.platforms}/${id}/history`}
          fieldPrefix="finance.history.fields"
        />
      }
    />
  );
}
