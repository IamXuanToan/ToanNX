"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/shares/components/ui/button";
import { AppTooltip } from "./app-tooltip";
import type { InlineLookupEntry } from "./inline-lookup-select.types";

/**
 * Một dòng danh mục: chọn, sửa và xóa theo quyền riêng của dòng.
 *
 * @param props - Dữ liệu dòng, trạng thái chọn, quyền và callback Sửa/Xóa.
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
}: {
  entry: InlineLookupEntry;
  selected: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  pending?: boolean;
  onSelect?: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("common.inlineLookup");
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
    <div className="flex items-center gap-2 border-b py-2 last:border-0">
      {onSelect ? (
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
      {(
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
            >
              <Icon className="size-4" aria-hidden />
            </Button>
          </span>
        </AppTooltip>
      ))}
    </div>
  );
}
