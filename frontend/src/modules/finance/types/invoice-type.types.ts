import type { ApiModel } from "@/shares/types/api-schema";
import type { ListParams } from "@/shares/types/api.types";

/** Danh mục cá nhân có API contract sinh từ backend. */
export type InvoiceType = ApiModel<"InvoiceTypeResponse">;
export type InvoiceTypeInput = ApiModel<"InvoiceTypeCreateValidateRequest">;
export type InvoiceTypePatch = ApiModel<"PatchedInvoiceTypeUpdateValidateRequest">;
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
