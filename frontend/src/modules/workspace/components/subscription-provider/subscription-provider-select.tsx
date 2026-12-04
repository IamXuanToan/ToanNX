"use client";

import { InlineLookupSelect } from "@/shares/components/common/inline-lookup-select";
import type { SubscriptionProviderSelectProps } from "../../types/subscription-provider.types";
import { useSubscriptionProviderSelect } from "./hooks/use-subscription-provider-select";

/**
 * Ghép danh mục nhà cung cấp với common CRUD theo quyền danh mục dùng chung.
 *
 * @param props - FK/snapshot và callback cập nhật lựa chọn của form dịch vụ.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.onSelectionChange - Callback cho tương tác `onSelectionChange`, do component cha cung cấp.
 * @param props.referenceId - Khóa chính mục danh mục đang được tham chiếu.
 * @param props.legacyValue - Giá trị snapshot cũ cần giữ nhãn khi chưa có tham chiếu danh mục tương ứng.
 * @param props.currentReference - Thông tin mục danh mục đang được bản ghi hiện tại tham chiếu.
 * @param props.legacyOptions - Các lựa chọn dự phòng để vẫn hiển thị được dữ liệu cũ.
 * @returns Ô chọn nhà cung cấp và popup quản lý.
 */
export function SubscriptionProviderSelect(props: SubscriptionProviderSelectProps) {
  const state = useSubscriptionProviderSelect(props);
  return <InlineLookupSelect {...state} />;
}
