"use client";

import { useTranslations } from "next-intl";
import { ErrorState } from "@/shares/components/errors/error-state";

import { InlineLookupActions } from "./inline-lookup-actions";
import { FormActionsHiddenContext } from "./form-actions-hidden-context";
import { InlineLookupListItem } from "./inline-lookup-list-item";
import { FormDialog } from "./form-dialog";
import { useInlineLookupManager } from "./hooks/use-inline-lookup-manager";
import type { InlineLookupManagerProps } from "./inline-lookup-manager.types";

/**
 * Common một nút cộng → danh sách, sửa trực tiếp trong dòng với ✓ lưu và × hủy.
 *
 * @param props - Quyền, danh mục, callback thao tác và form đầy đủ được ghép vào popup.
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
 * @returns Nút cộng và popup Thêm/Danh sách có khôi phục focus.
 */
export function InlineLookupManager(props: InlineLookupManagerProps) {
  const t = useTranslations("common.inlineLookup");
  const { triggerRef, bodyRef, open, edit, save, restoreFocus, onEditorKeyDown } =
    useInlineLookupManager(props);
  return (
    <>
      <div ref={triggerRef} className="shrink-0">
        <InlineLookupActions
          label={props.label}
          disabled={props.disabled || props.pending || !(props.can.read || props.can.create)}
          onOpen={open}
          testId={props.triggerTestId}
        />
      </div>
      <FormDialog
        testId={props.dialogTestId}
        open={props.open}
        fixedHeight
        title={`${t("manage")} · ${props.label}`}
        onOpenChange={(open) => {
          if (!props.pending) props.onOpenChange(open);
        }}
        onCloseAutoFocus={restoreFocus}
        onEscapeKeyDown={(event) => {
          if (props.editingId) {
            event.preventDefault();
            if (!props.pending) props.onCreate();
          }
        }}
      >
        <div
          ref={bodyRef}
          onKeyDown={onEditorKeyDown}
          className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto p-1"
        >
          {!props.editingId && props.can.create ? (
            <div className="shrink-0 border-b pb-4">{props.children}</div>
          ) : null}
          <div className="min-h-0 flex-1">
            {props.isLoading ? (
              <p role="status">{t("loading")}</p>
            ) : props.loadError ? (
              <ErrorState title={t("loadError")} onRetry={props.onRetry} />
            ) : props.entries.length ? (
              props.entries.map((entry) => (
                <InlineLookupListItem
                  key={entry.id}
                  entry={entry}
                  selected={entry.id === props.selectedId}
                  canUpdate={props.can.update}
                  canDelete={props.can.delete}
                  pending={props.pending}
                  editor={
                    entry.id === props.editingId ? (
                      <FormActionsHiddenContext.Provider value={true}>
                        {props.children}
                      </FormActionsHiddenContext.Provider>
                    ) : undefined
                  }
                  onSave={save}
                  onCancel={props.onCreate}
                  onEdit={() => edit(entry)}
                  onDelete={() => props.onDelete(entry)}
                  onSelect={
                    props.onSelect
                      ? () => {
                          props.onSelect?.(entry);
                          props.onOpenChange(false);
                        }
                      : undefined
                  }
                />
              ))
            ) : (
              <p className="text-muted-foreground py-6 text-center">{t("empty")}</p>
            )}
          </div>
        </div>
      </FormDialog>
    </>
  );
}
