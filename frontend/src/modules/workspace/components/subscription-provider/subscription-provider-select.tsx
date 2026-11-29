"use client";

import { InlineLookupSelect } from "@/shares/components/common/inline-lookup-select";
import type { SubscriptionProviderSelectProps } from "../../types/subscription-provider.types";
import { useSubscriptionProviderSelect } from "./hooks/use-subscription-provider-select";

/** Ô chọn SubscriptionProvider dùng common CRUD và quyền riêng của danh mục. */
export function SubscriptionProviderSelect(props: SubscriptionProviderSelectProps) {
  const state = useSubscriptionProviderSelect(props);
  return <InlineLookupSelect {...state} />;
}
