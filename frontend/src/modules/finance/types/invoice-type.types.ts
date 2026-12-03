import type { ApiModel } from "@/shares/types/api-schema";
import type { ListParams } from "@/shares/types/api.types";

/** Loại hóa đơn dùng chung theo API sinh từ backend; ownerId lưu nguồn tạo ban đầu. */
export type InvoiceType = ApiModel<"InvoiceTypeResponse">;
/** Payload tạo loại hóa đơn với mã ngữ nghĩa cố định sau tạo. */
export type InvoiceTypeInput = ApiModel<"InvoiceTypeCreateValidateRequest">;
/** Payload sửa tên, trạng thái và thứ tự của loại hóa đơn. */
export type InvoiceTypePatch = ApiModel<"PatchedInvoiceTypeUpdateValidateRequest">;
/** Bộ lọc danh mục và phân trang; owner/kind giữ tương thích caller cũ. */
export type InvoiceTypeFilters = ListParams & { owner?: string; isActive?: boolean; kind?: string };

/** Props ô chọn kèm thao tác CRUD tại chỗ. */
export type InvoiceTypeSelectProps = {
  id?: string;
  label: string;
  referenceId?: string;
  legacyValue: string;
  ownerId?: string;
  currentReference?: InvoiceType | null;
  legacyOptions?: import("@/shares/components/common/select-field").SelectOption[];
  disabled?: boolean;
  invalid?: boolean;
  onSelectionChange: (
    entry: import("@/shares/components/common/inline-lookup-select.types").InlineLookupEntry | null,
    legacyValue: string,
  ) => void;
};
