import type { ApiModel } from "@/shares/types/api-schema";
import type { ListParams } from "@/shares/types/api.types";

import type { BILLING_CYCLES, SUBSCRIPTION_CATEGORIES } from "../constants/defaults";

/** Mã nhóm dịch vụ tương thích snapshot nghiệp vụ. */
export type SubscriptionCategory = (typeof SUBSCRIPTION_CATEGORIES)[number];
/** Mã chu kỳ tính ngày gia hạn theo API. */
export type BillingCycle = (typeof BILLING_CYCLES)[number];
/** Mốc bắt đầu kỳ gia hạn: kỳ hiện tại hoặc ngày thanh toán. */
export type AdvanceFrom = "cycle" | "today";

/** Dịch vụ định kỳ (khớp `SubscriptionResponse`). */
export type Subscription = {
  paymentMethodRef?: ApiModel<"WorkspaceOptionResponse"> | null;
  categoryRef?: ApiModel<"WorkspaceOptionResponse"> | null;
  providerRef?: ApiModel<"SubscriptionProviderResponse"> | null;
  id: string;
  ownerId: string;
  ownerEmail: string;
  ownerName: string;
  ownerUsername: string | null;
  name: string;
  provider: string;
  category: SubscriptionCategory;
  billingCycle: BillingCycle;
  customCycleDays: number | null;
  anchorDay: number;
  amount: string;
  currencyId: string;
  currencyCode: string;
  currencySymbol: string;
  currencyDecimalPlaces: number;
  exchangeRate: string;
  amountVnd: string;
  renewDate: string;
  autoRenew: boolean;
  paymentMethod: string;
  manageUrl: string;
  reminderDaysBefore: number[];
  isActive: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

/** Đầu vào tạo/cập nhật Dịch vụ định kỳ. */
export type SubscriptionInput = {
  paymentMethodRefId?: string | null;
  categoryRefId?: string | null;
  providerRefId?: string | null;
  name: string;
  provider?: string;
  category?: SubscriptionCategory;
  billingCycle?: BillingCycle;
  customCycleDays?: number | null;
  anchorDay?: number | null;
  amount: string;
  currencyId: string;
  exchangeRate?: string | null;
  renewDate: string;
  autoRenew?: boolean;
  paymentMethod?: string;
  manageUrl?: string;
  reminderDaysBefore?: number[];
  isActive?: boolean;
  notes?: string;
};

/** Đầu vào gia hạn dịch vụ định kỳ. */
export type SubscriptionRenewInput = {
  paidOn?: string | null;
  amount?: string | null;
  exchangeRate?: string | null;
  paymentMethod?: string;
  receiptAttachmentId?: string | null;
  note?: string;
  advanceFrom?: AdvanceFrom;
};

/** Bộ lọc danh sách Dịch vụ định kỳ. */
export type SubscriptionFilters = ListParams & {
  providerRef?: string;
  category?: readonly string[];
  billingCycle?: readonly string[];
  isActive?: boolean;
  autoRenew?: boolean;
  owner?: string;
};
