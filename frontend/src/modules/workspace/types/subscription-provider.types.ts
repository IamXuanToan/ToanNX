import type { ApiModel } from "@/shares/types/api-schema";
import type { ListParams } from "@/shares/types/api.types";

/** Danh mục cá nhân có API contract sinh từ backend. */
export type SubscriptionProvider = ApiModel<"SubscriptionProviderResponse">;
export type SubscriptionProviderInput = ApiModel<"SubscriptionProviderCreateValidateRequest">;
export type SubscriptionProviderPatch =
  ApiModel<"PatchedSubscriptionProviderUpdateValidateRequest">;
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
