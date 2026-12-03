import type { ApiModel } from "@/shares/types/api-schema";
import type { ListParams } from "@/shares/types/api.types";

/** Danh mục dùng chung có API contract sinh từ backend. */
export type SubscriptionProvider = ApiModel<"SubscriptionProviderResponse">;
/** Payload thêm nhà cung cấp theo serializer API. */
export type SubscriptionProviderInput = ApiModel<"SubscriptionProviderCreateValidateRequest">;
/** Payload cập nhật từng phần nhà cung cấp. */
export type SubscriptionProviderPatch =
  ApiModel<"PatchedSubscriptionProviderUpdateValidateRequest">;
/** Bộ lọc và phân trang API nhà cung cấp; adapter shortcut không lọc owner. */
export type SubscriptionProviderFilters = ListParams & {
  owner?: string;
  isActive?: boolean;
  kind?: string;
};

/** Props ô chọn kèm thao tác CRUD tại chỗ. */
export type SubscriptionProviderSelectProps = {
  id?: string;
  label: string;
  referenceId?: string;
  legacyValue: string;
  ownerId?: string;
  currentReference?: SubscriptionProvider | null;
  legacyOptions?: import("@/shares/components/common/select-field").SelectOption[];
  disabled?: boolean;
  invalid?: boolean;
  onSelectionChange: (
    entry: import("@/shares/components/common/inline-lookup-select.types").InlineLookupEntry | null,
    legacyValue: string,
  ) => void;
};
