"use client";

import { useTranslations } from "next-intl";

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
              <p role="alert" className="text-destructive">
                {t("loadError")}
              </p>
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
