"use client";

import { usePermission } from "@/modules/system/hooks/use-permission";
import type {
  InlineLookupEntry,
  InlineLookupInput,
  InlineLookupSelectProps,
} from "@/shares/components/common/inline-lookup-select.types";
import { useInvoiceTypes } from "../../../hooks/use-invoice-types";
import { useSaveInvoiceType } from "../../../hooks/use-save-invoice-type";
import { useReplaceInvoiceType } from "../../../hooks/use-replace-invoice-type";
import { useDeleteInvoiceType } from "../../../hooks/use-delete-invoice-type";
import { INVOICE_TYPE_PERMISSIONS } from "../../../permissions/invoice-type-permission";
import type { InvoiceTypeInput, InvoiceTypeSelectProps } from "../../../types/invoice-type.types";

/**
 * Chỉ đưa loại hóa đơn đã lưu DB vào danh sách, giữ snapshot cũ ở nhãn giữ chỗ.
 *
 * @param props - Tham chiếu hiện tại, snapshot cũ và callback chọn loại hóa đơn.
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
 * @returns Contract danh mục dùng chung và CRUD theo quyền, không tạo lựa chọn từ enum.
 */
export function useInvoiceTypeSelect(props: InvoiceTypeSelectProps): InlineLookupSelectProps {
  const canRead = usePermission(INVOICE_TYPE_PERMISSIONS.read);
  const canCreate = usePermission(INVOICE_TYPE_PERMISSIONS.create);
  const canUpdate = usePermission(INVOICE_TYPE_PERMISSIONS.update);
  const canDelete = usePermission(INVOICE_TYPE_PERMISSIONS.delete);
  const query = useInvoiceTypes({ ordering: "sort_order,name" }, canRead);
  const save = useSaveInvoiceType();
  const remove = useDeleteInvoiceType();
  const replace = useReplaceInvoiceType();
  const entries = [...(query.data ?? [])];
  if (props.currentReference && !entries.some((entry) => entry.id === props.currentReference!.id))
    entries.push(props.currentReference);
  const selected = entries.find((entry) => entry.id === props.referenceId);
  const legacyOptions = props.legacyOptions ?? [];
  const options = entries.map((entry) => ({
    value: `ref:${entry.id}`,
    label: entry.name,
    disabled: !entry.isActive && entry.id !== props.referenceId,
  }));
  /**
   * Chọn bản ghi DB còn hoạt động hoặc loại hóa đơn đang được tham chiếu.
   *
   * @param entry - Loại hóa đơn đã được API trả về.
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
    semanticOptions: legacyOptions,
    defaultSemanticCode: legacyOptions.some((entry) => entry.value === "OTHER")
      ? "OTHER"
      : props.legacyValue,
    showManageUrl: false,
    /**
     * Chỉ chấp nhận UUID có trong danh mục DB đã tải.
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
     * Lưu loại hóa đơn qua API; khi sửa giữ nguyên semanticCode.
     *
     * @param input - Nháp tên, trạng thái và mã ngữ nghĩa cho mục mới.
     * @param id - UUID khi sửa; bỏ trống để tạo loại hóa đơn mới.
     * @returns Bản ghi loại hóa đơn đã được API xác nhận lưu.
     */
    onSave: async (input: InlineLookupInput, id?: string) => {
      const payload = id
        ? { name: input.name, isActive: input.isActive }
        : {
            name: input.name,
            isActive: input.isActive,
            semanticCode: input.semanticCode as InvoiceTypeInput["semanticCode"],
          };
      return save.mutateAsync({ id, input: payload as InvoiceTypeInput });
    },
    replacementOptions: entries
      .filter((entry) => entry.isActive)
      .map((entry) => ({ value: entry.id, label: entry.name })),
    /**
     * Thay thế loại hóa đơn nguồn và xóa trong transaction phía API.
     *
     * @param sourceId - UUID loại hóa đơn cần thay thế.
     * @param replacementId - UUID loại hóa đơn đích còn hoạt động.
     */
    onReplace: async (sourceId, replacementId) => {
      await replace.mutateAsync({ id: sourceId, replacementId });
    },
    /**
     * Đồng bộ lựa chọn khi form đang tham chiếu loại hóa đơn vừa thay thế.
     *
     * @param sourceId - UUID loại hóa đơn đã được thay thế.
     * @param id - UUID loại hóa đơn đích đã lưu.
     */
    onReplaced: (sourceId, id) => {
      if (sourceId !== props.referenceId) return;
      const entry = entries.find((entry) => entry.id === id);
      if (entry) choose(entry);
    },
    /**
     * Xóa đúng dòng danh mục đã chọn trong xác nhận.
     *
     * @param id - UUID loại hóa đơn cần xóa.
     */
    onDelete: (id) => remove.mutateAsync(id),
    /**
     * Chọn mục mới hoặc cập nhật mục đang chọn, giữ lựa chọn khi sửa dòng khác.
     *
     * @param entry - Loại hóa đơn đã lưu thành công.
     * @param editedId - UUID dòng vừa sửa; bỏ trống khi tạo mới.
     */
    onSaved: (entry, editedId) => {
      if (!editedId || editedId === props.referenceId) choose(entry);
    },
    /**
     * Gỡ FK đã xóa khỏi form nhưng giữ snapshot cũ ở nhãn giữ chỗ.
     *
     * @param id - UUID loại hóa đơn đã được API xác nhận xóa.
     */
    onDeleted: (id) => {
      if (id === props.referenceId) props.onSelectionChange(null, props.legacyValue);
    },
  };
}
