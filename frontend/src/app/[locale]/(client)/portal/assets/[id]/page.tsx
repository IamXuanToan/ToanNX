import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { WORKSPACE_API_ENDPOINTS } from "@/modules/workspace/constants/api-endpoints";
import { AssetDetailView } from "@/modules/workspace/views/asset/asset-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.assets.editTitle`.
 */
export const generateMetadata = createPageMetadata({ title: "workspace.assets.editTitle" });

/**
 * Chi tiết Thiết bị cá nhân kèm phiếu bảo hành và lịch sử thay đổi.
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function AssetDetailPage({
  params,
}: PageProps<"/[locale]/portal/assets/[id]">) {
  const { id } = await params;
  return (
    <AssetDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${WORKSPACE_API_ENDPOINTS.assets}/${id}/history`}
          fieldPrefix="workspace.assets.fields"
        />
      }
    />
  );
}
