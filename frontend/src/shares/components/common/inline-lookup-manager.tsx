"use client";

import { useTranslations } from "next-intl";

import { InlineLookupActions } from "./inline-lookup-actions";
import { InlineLookupListItem } from "./inline-lookup-list-item";
import { FormDialog } from "./form-dialog";
import { useInlineLookupManager } from "./hooks/use-inline-lookup-manager";
import type { InlineLookupManagerProps } from "./inline-lookup-manager.types";

/**
 * Common một nút cộng → tab Thêm/Danh sách, dùng cho mọi shortcut CRUD cạnh ô chọn.
 *
 * @param props - Quyền, danh mục, callback thao tác và form đầy đủ được ghép vào popup.
 * @returns Nút cộng và popup Thêm/Danh sách có khôi phục focus.
 */
export function InlineLookupManager(props: InlineLookupManagerProps) {
  const t = useTranslations("common.inlineLookup");
  const { triggerRef, open, edit, restoreFocus } = useInlineLookupManager(props);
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
      >
        <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto">
          {props.can.create || props.can.update ? (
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
