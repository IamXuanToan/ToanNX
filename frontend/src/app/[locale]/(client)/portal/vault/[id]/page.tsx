import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { WORKSPACE_API_ENDPOINTS } from "@/modules/workspace/constants/api-endpoints";
import { VaultItemDetailView } from "@/modules/workspace/views/vault-item/vault-item-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.vault.editTitle`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.vault.editTitle",
});

/**
 * Chi tiết mục Két sắt bí mật (hỗ trợ giải mã nếu có quyền `reveal`).
 *
 * @param props - Dữ liệu và callback của component, gồm `params`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default async function VaultDetailPage({
  params,
}: PageProps<"/[locale]/portal/vault/[id]">) {
  const { id } = await params;
  return (
    <VaultItemDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${WORKSPACE_API_ENDPOINTS.vaultItems}/${id}/history`}
          fieldPrefix="workspace.vault.fields"
        />
      }
    />
  );
}
