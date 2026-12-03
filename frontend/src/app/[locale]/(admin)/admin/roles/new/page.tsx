import { RoleCreateView } from "@/modules/system/views/role/role-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.iam.roles.create`.
 */
export const generateMetadata = createPageMetadata({ title: "system.iam.roles.create" });

/**
 * Trang tạo mới; `?copyFrom=<id>` để sao chép từ bản ghi có sẵn.
 *
 * @param props - Tham số route và query.
 * @param props.searchParams - Các tham số query của URL hiện tại.
 * @returns View tạo mới.
 */
export default async function RoleCreatePage({
  searchParams,
}: PageProps<"/[locale]/admin/roles/new">) {
  const { copyFrom } = await searchParams;
  return <RoleCreateView copyFrom={typeof copyFrom === "string" ? copyFrom : undefined} />;
}
