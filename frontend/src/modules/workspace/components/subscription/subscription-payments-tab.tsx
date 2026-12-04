"use client";

import { SubscriptionPaymentTable } from "../subscription-payment/subscription-payment-table";

/**
 * Tab Lịch sử gia hạn bên trong trang Chi tiết Dịch vụ định kỳ:
 * tái sử dụng `SubscriptionPaymentTable` (tìm kiếm, sắp xếp, xóa, xóa hàng loạt) khóa theo dịch vụ.
 *
 * @param props - ID dịch vụ định kỳ và quyền xóa bản ghi gia hạn.
 * @param props.subscriptionId - Khóa chính gói định kỳ liên quan.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @returns Bảng các kỳ thanh toán đã ghi nhận của dịch vụ.
 */
export function SubscriptionPaymentsTab({
  subscriptionId,
  canDelete = false,
}: {
  subscriptionId: string;
  canDelete?: boolean;
}) {
  return <SubscriptionPaymentTable subscriptionId={subscriptionId} canDelete={canDelete} />;
}
