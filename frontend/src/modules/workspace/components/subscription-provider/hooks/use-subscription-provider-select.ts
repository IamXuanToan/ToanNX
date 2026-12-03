"use client";

import { usePermission } from "@/modules/system/hooks/use-permission";
import type {
  InlineLookupEntry,
  InlineLookupInput,
  InlineLookupSelectProps,
} from "@/shares/components/common/inline-lookup-select.types";
import { useSubscriptionProviders } from "../../../hooks/use-subscription-providers";
import { useSaveSubscriptionProvider } from "../../../hooks/use-save-subscription-provider";
import { useReplaceSubscriptionProvider } from "../../../hooks/use-replace-subscription-provider";
import { useDeleteSubscriptionProvider } from "../../../hooks/use-delete-subscription-provider";
import { SUBSCRIPTION_PROVIDER_PERMISSIONS } from "../../../permissions/subscription-provider-permission";
import type {
  SubscriptionProviderInput,
  SubscriptionProviderSelectProps,
} from "../../../types/subscription-provider.types";

/**
 * Chỉ đưa nhà cung cấp đã lưu DB vào danh sách, giữ snapshot cũ ở nhãn giữ chỗ.
 *
 * @param props - Tham chiếu hiện tại, snapshot cũ, quyền hiển thị và callback chọn nhà cung cấp.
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
 * @returns Contract danh mục dùng chung, thao tác CRUD và nhãn giữ chỗ cho dữ liệu cũ.
 */
export function useSubscriptionProviderSelect(
  props: SubscriptionProviderSelectProps,
): InlineLookupSelectProps {
  const canRead = usePermission(SUBSCRIPTION_PROVIDER_PERMISSIONS.read);
  const canCreate = usePermission(SUBSCRIPTION_PROVIDER_PERMISSIONS.create);
  const canUpdate = usePermission(SUBSCRIPTION_PROVIDER_PERMISSIONS.update);
  const canDelete = usePermission(SUBSCRIPTION_PROVIDER_PERMISSIONS.delete);
  const query = useSubscriptionProviders({ ordering: "sort_order,name" }, canRead);
  const save = useSaveSubscriptionProvider();
  const remove = useDeleteSubscriptionProvider();
  const replace = useReplaceSubscriptionProvider();
  const entries = [...(query.data ?? [])];
  if (props.currentReference && !entries.some((entry) => entry.id === props.currentReference!.id))
    entries.push(props.currentReference);
  const selected = entries.find((entry) => entry.id === props.referenceId);
  const legacyOptions = props.legacyOptions ?? [];
  const options = entries.map((entry) => ({
    value: `ref:${entry.id}`,
    label: entry.name,
    description: entry.defaultManageUrl,
    disabled: !entry.isActive && entry.id !== props.referenceId,
  }));
  /**
   * Chọn bản ghi DB còn hoạt động hoặc bản ghi đang được tham chiếu.
   *
   * @param entry - Nhà cung cấp đã được API trả về.
   */
  const choose = (entry: InlineLookupEntry) => {
    if (entry.isActive || entry.id === props.referenceId)
      props.onSelectionChange(entry, entry.semanticCode ?? entry.name);
  };
  return {
    id: props.id,
    nameMaxLength: 150,
    label: props.label,
    value: selected ? `ref:${selected.id}` : "",
    placeholder: props.legacyValue
      ? (legacyOptions.find((option) => option.value === props.legacyValue)?.label ??
        props.legacyValue)
      : undefined,
    options,
    selected,
    entries,
    disabled: props.disabled,
    invalid: props.invalid,
    isLoading: query.isLoading && canRead,
    loadError: query.isError,
    /** Tải lại danh mục mà không thay đổi nháp của form cha. */
    onRetry: () => void query.refetch(),
    can: {
      read: canRead,
      create: canCreate,
      update: canUpdate,
      delete: canDelete,
    },
    semanticOptions: undefined,
    defaultSemanticCode: legacyOptions.some((entry) => entry.value === "OTHER")
      ? "OTHER"
      : props.legacyValue,
    showManageUrl: true,
    /**
     * Chỉ chấp nhận lựa chọn mang UUID của bản ghi đã tải từ DB.
     *
     * @param value - Giá trị ref:UUID từ ô chọn; bỏ qua snapshot/enum cũ.
     */
    onValueChange: (value) => {
      if (value.startsWith("ref:")) {
        const entry = entries.find((entry) => entry.id === value.slice(4));
        if (entry) choose(entry);
      }
    },
    /**
     * Lưu tên/URL nhà cung cấp qua mutation trước khi chọn ID trong form cha.
     *
     * @param input - Nháp tên, trạng thái và URL quản lý đã nhập.
     * @param id - UUID khi sửa; bỏ trống để tạo nhà cung cấp mới.
     * @returns Nhà cung cấp đã được API xác nhận lưu thành công.
     */
    onSave: async (input: InlineLookupInput, id?: string) => {
      const payload = id
        ? { name: input.name, isActive: input.isActive, defaultManageUrl: input.defaultManageUrl }
        : {
            name: input.name,
            isActive: input.isActive,
            defaultManageUrl: input.defaultManageUrl,
          };
      return save.mutateAsync({ id, input: payload as SubscriptionProviderInput });
    },
    replacementOptions: entries
      .filter((entry) => entry.isActive)
      .map((entry) => ({ value: entry.id, label: entry.name })),
    /**
     * Thay thế tham chiếu rồi xóa nhà cung cấp nguồn trong transaction phía API.
     *
     * @param sourceId - UUID nhà cung cấp đang được sử dụng cần thay thế.
     * @param replacementId - UUID nhà cung cấp đích còn hoạt động.
     */
    onReplace: async (sourceId, replacementId) => {
      await replace.mutateAsync({ id: sourceId, replacementId });
    },
    /**
     * Cập nhật form cha nếu mục vừa được thay thế là mục đang chọn.
     *
     * @param sourceId - UUID nhà cung cấp đã được thay thế.
     * @param id - UUID nhà cung cấp đích đã lưu.
     */
    onReplaced: (sourceId, id) => {
      if (sourceId !== props.referenceId) return;
      const entry = entries.find((entry) => entry.id === id);
      if (entry) choose(entry);
    },
    /**
     * Gửi yêu cầu xóa đúng dòng danh mục đang thao tác.
     *
     * @param id - UUID nhà cung cấp cần xóa.
     */
    onDelete: (id) => remove.mutateAsync(id),
    /**
     * Chọn mục mới hoặc cập nhật mục đang chọn, giữ lựa chọn khi sửa dòng khác.
     *
     * @param entry - Nhà cung cấp đã lưu thành công.
     * @param editedId - UUID dòng vừa sửa; bỏ trống khi tạo mới.
     */
    onSaved: (entry, editedId) => {
      if (!editedId || editedId === props.referenceId) choose(entry);
    },
    /**
     * Gỡ FK vừa xóa, giữ snapshot cũ để hiển thị nhãn giữ chỗ.
     *
     * @param id - UUID nhà cung cấp đã được API xác nhận xóa.
     */
    onDeleted: (id) => {
      if (id === props.referenceId) props.onSelectionChange(null, props.legacyValue);
    },
  };
}
