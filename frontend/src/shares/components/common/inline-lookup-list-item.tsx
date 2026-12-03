"use client";

import { Check, Pencil, Trash2, X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/shares/components/ui/button";
import { AppTooltip } from "./app-tooltip";
import type { InlineLookupEntry } from "./inline-lookup-select.types";

/**
 * Một dòng danh mục: chọn, sửa và xóa theo quyền riêng của dòng.
 *
 * @param props - Dữ liệu dòng, trạng thái chọn, quyền và callback Sửa/Xóa.
 * @param props.entry - Bản ghi lịch sử hoặc phần tử dữ liệu đang xét.
 * @param props.selected - Tập giá trị hoặc bản ghi đang được chọn.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.pending - Cờ thao tác đang chờ hoàn tất để khóa tương tác phù hợp.
 * @param props.onSelect - Callback nhận phần tử người dùng chọn.
 * @param props.onEdit - Callback mở chế độ sửa bản ghi đã chọn.
 * @param props.onDelete - Callback yêu cầu xóa bản ghi đã chọn.
 * @param props.editor - Đối tượng editor Tiptap hiện tại.
 * @param props.onSave - Callback lưu dữ liệu hiện tại.
 * @param props.onCancel - Callback: hủy thao tác hiện tại và khôi phục trạng thái giao diện liên quan.
 * @returns Dòng danh mục có nhãn truy cập và nút theo quyền.
 */
export function InlineLookupListItem({
  entry,
  selected,
  canUpdate,
  canDelete,
  pending,
  onSelect,
  onEdit,
  onDelete,
  editor,
  onSave,
  onCancel,
}: {
  entry: InlineLookupEntry;
  selected: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  pending?: boolean;
  onSelect?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  editor?: ReactNode;
  onSave?: () => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("common.inlineLookup");
  const ta = useTranslations("common.actions");
  const content = (
    <>
      {entry.color ? (
        <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
      ) : null}
      <span className="min-w-0 flex-1 break-words">
        <span className="block">{entry.name}</span>
        {entry.description ? (
          <span className="text-muted-foreground block text-xs break-all">{entry.description}</span>
        ) : null}
      </span>
      {!entry.isActive ? (
        <span className="text-muted-foreground text-xs">{t("inactive")}</span>
      ) : null}
    </>
  );
  return (
    <div
      data-lookup-id={entry.id}
      data-lookup-editing={editor ? "true" : undefined}
      aria-busy={editor && pending ? true : undefined}
      className={
        editor
          ? "bg-primary-light border-primary/30 flex flex-wrap items-start gap-2 rounded-xl border p-3"
          : "flex items-center gap-2 border-b py-2 last:border-0"
      }
      onKeyDown={(event) => {
        if (
          editor &&
          event.key === "Escape" &&
          event.currentTarget.contains(event.target as Node)
        ) {
          event.preventDefault();
          event.stopPropagation();
          if (!pending) onCancel?.();
        }
      }}
    >
      {editor ? (
        <div className="min-w-0 flex-1 basis-full sm:basis-0">{editor}</div>
      ) : onSelect ? (
        <Button
          type="button"
          variant={selected ? "secondary" : "ghost"}
          className="h-auto min-h-10 min-w-0 flex-1 justify-start text-left whitespace-normal"
          disabled={pending || (!entry.isActive && !selected)}
          onClick={onSelect}
          aria-pressed={selected}
        >
          {content}
        </Button>
      ) : (
        <div className="flex min-h-10 min-w-0 flex-1 items-center gap-2 px-3">{content}</div>
      )}
      {editor ? (
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:pt-5">
          <AppTooltip content={ta("save")}>
            <Button
              type="button"
              size="icon"
              className="size-10"
              aria-label={`${ta("save")} · ${entry.name}`}
              disabled={pending || !canUpdate || entry.canUpdate === false}
              onClick={onSave}
            >
              <Check className="size-4" aria-hidden />
            </Button>
          </AppTooltip>
          <AppTooltip content={ta("cancel")}>
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="size-10"
              aria-label={`${ta("cancel")} · ${entry.name}`}
              disabled={pending}
              onClick={onCancel}
            >
              <X className="size-4" aria-hidden />
            </Button>
          </AppTooltip>
        </div>
      ) : (
        (
          [
            {
              key: "edit",
              Icon: Pencil,
              allowed: canUpdate && entry.canUpdate !== false,
              action: onEdit,
            },
            {
              key: "delete",
              Icon: Trash2,
              allowed: canDelete && entry.canDelete !== false,
              action: onDelete,
            },
          ] as const
        ).map(({ key, Icon, allowed, action }) => (
          <AppTooltip key={key} content={allowed ? t(key) : t("unavailable")}>
            <span className="inline-flex" tabIndex={allowed ? undefined : 0}>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-10 shrink-0"
                aria-label={`${t(key)} · ${entry.name}`}
                disabled={pending || !allowed}
                onClick={action}
                data-lookup-edit={key === "edit" ? "" : undefined}
              >
                <Icon className="size-4" aria-hidden />
              </Button>
            </span>
          </AppTooltip>
        ))
      )}
    </div>
  );
}
