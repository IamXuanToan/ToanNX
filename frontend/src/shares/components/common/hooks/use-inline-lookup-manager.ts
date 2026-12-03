"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import type { InlineLookupManagerProps } from "../inline-lookup-manager.types";
import type { InlineLookupEntry } from "../inline-lookup-select.types";

/**
 * Gửi form tại dòng đang sửa và khôi phục focus sau khi sửa hoặc đóng popup.
 *
 * @param props - Contract điều khiển popup quản lý danh mục.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param props.triggerTestId - Định danh kiểm thử của phần tử mở hộp thoại.
 * @param props.onOpenChange - Callback cập nhật trạng thái mở của hộp thoại hoặc menu.
 * @param props.can - Các quyền cập nhật/xóa dùng để khóa nút thao tác theo bản ghi.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.pending - Cờ thao tác đang chờ hoàn tất để khóa tương tác phù hợp.
 * @param props.isLoading - Cờ truy vấn dữ liệu đang tải.
 * @param props.onRetry - Tải lại danh sách tại chỗ sau lỗi; giữ form và dòng đang sửa.
 * @param props.onCreate - Callback: đồng bộ trạng thái khi editor được khởi tạo.
 * @param props.onEdit - Callback mở chế độ sửa bản ghi đã chọn.
 * @param props.onDelete - Callback yêu cầu xóa bản ghi đã chọn.
 * @param props.onSelect - Callback nhận phần tử người dùng chọn.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.editingId - Khóa chính phần tử hiện đang được chỉnh sửa.
 * @param props.dialogTestId - Định danh kiểm thử của hộp thoại.
 * @param props.entries - Các mục danh mục hoặc bản ghi cần hiển thị trong danh sách hiện tại.
 * @param props.selectedId - Khóa chính mục hiện được chọn.
 * @param props.loadError - Cờ tải dữ liệu danh mục thất bại để hiển thị trạng thái lỗi.
 * @returns Ref nội dung, thao tác mở/sửa/lưu và callback trả focus.
 */
export function useInlineLookupManager(props: InlineLookupManagerProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const previousEditingId = useRef<string | undefined>(undefined);
  const previousPending = useRef(false);
  useEffect(() => {
    const previous = previousEditingId.current;
    const wasPending = previousPending.current;
    previousPending.current = Boolean(props.pending);
    if (!props.open) {
      previousEditingId.current = undefined;
      return;
    }
    if (props.pending) return;
    previousEditingId.current = props.editingId;
    if (props.editingId && props.editingId !== previous) {
      const input = bodyRef.current?.querySelector<HTMLInputElement>(
        '[data-lookup-editing="true"] input:not([type="hidden"])',
      );
      input?.focus();
      input?.select();
    } else if (!props.editingId && previous) {
      const row = Array.from(
        bodyRef.current?.querySelectorAll<HTMLElement>("[data-lookup-id]") ?? [],
      ).find((element) => element.dataset.lookupId === previous);
      row?.querySelector<HTMLButtonElement>("[data-lookup-edit]")?.focus();
    } else if (!props.editingId && wasPending) {
      bodyRef.current?.querySelector<HTMLInputElement>('input:not([type="hidden"])')?.focus();
    }
  }, [props.editingId, props.open, props.pending]);
  /** Gửi form đang sửa qua nút ✓, chỉ khi quyền của cả danh mục và dòng đều cho phép. */
  const save = () => {
    const entry = props.entries.find((entry) => entry.id === props.editingId);
    if (!props.pending && props.can.update && entry?.canUpdate !== false) {
      const form = bodyRef.current?.querySelector<HTMLFormElement>(
        '[data-lookup-editing="true"] form',
      );
      form?.querySelector<HTMLInputElement>('input:not([type="hidden"])')?.focus();
      form?.requestSubmit();
    }
  };
  /**
   * Gửi form sửa bằng Enter khi trình duyệt không có nút submit trong form nhiều ô nhập.
   *
   * @param event - Sự kiện bàn phím từ vùng popup; bỏ qua IME, textarea và form con khác.
   */
  const onEditorKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      !props.editingId ||
      event.key !== "Enter" ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.repeat ||
      !(event.target instanceof HTMLInputElement) ||
      !["text", "url", "email", "search", "tel", "password", "number"].includes(event.target.type)
    )
      return;
    const form = bodyRef.current?.querySelector<HTMLFormElement>(
      '[data-lookup-editing="true"] form',
    );
    if (!form || event.target.form !== form) return;
    // Hai trường text/url làm HTML implicit submit không hoạt động khi nút ✓ ở ngoài form.
    event.preventDefault();
    event.stopPropagation();
    save();
  };
  /** Khởi tạo nháp thêm rồi mở popup danh mục. */
  const open = () => {
    props.onCreate();
    props.onOpenChange(true);
  };
  /**
   * Chuyển đúng dòng danh mục sang chế độ sửa.
   *
   * @param entry - Dòng danh mục được người dùng chọn sửa.
   */
  const edit = (entry: InlineLookupEntry) => {
    props.onEdit(entry);
  };
  /**
   * Ngăn focus mặc định của dialog và trả về nút mở danh mục.
   *
   * @param event - Sự kiện đóng dialog từ primitive Radix.
   */
  const restoreFocus = (event: Event) => {
    event.preventDefault();
    triggerRef.current?.querySelector("button")?.focus();
  };
  return { triggerRef, bodyRef, open, edit, save, restoreFocus, onEditorKeyDown };
}
