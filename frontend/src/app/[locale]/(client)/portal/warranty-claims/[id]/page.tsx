import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { WORKSPACE_API_ENDPOINTS } from "@/modules/workspace/constants/api-endpoints";
import { WarrantyClaimDetailView } from "@/modules/workspace/views/asset-warranty-claim/warranty-claim-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.warrantyClaims.editTitle`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.warrantyClaims.editTitle",
});

/**
 * Chi tiết Phiếu bảo hành / sửa chữa thiết bị.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function WarrantyClaimDetailPage({
  params,
}: PageProps<"/[locale]/portal/warranty-claims/[id]">) {
  const { id } = await params;
  return (
    <WarrantyClaimDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${WORKSPACE_API_ENDPOINTS.warrantyClaims}/${id}/history`}
          fieldPrefix="workspace.warrantyClaims.fields"
        />
      }
    />
  );
}
