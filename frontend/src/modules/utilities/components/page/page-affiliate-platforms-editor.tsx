"use client";

import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, type KeyboardEvent } from "react";

import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { ConfirmDialog } from "@/shares/components/common/confirm-dialog";
import { SortableList } from "@/shares/components/common/sortable-list";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shares/components/ui/accordion";
import { Button } from "@/shares/components/ui/button";
import { Checkbox } from "@/shares/components/ui/checkbox";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { cn } from "cn";

import {
  getAffiliatePlatformName,
  matchAffiliatePlatformByUrl,
} from "../../constants/affiliate-platforms";
import type { AffiliatePlatformConfig, AffiliatePlatformDraft } from "../../types/page.types";
import { AffiliatePlatformBadge } from "./affiliate-platform-badge";
import { usePageAffiliatePlatformsEditor } from "./hooks/use-page-affiliate-platforms-editor";
import { PageAffiliatePlatformFields } from "./page-affiliate-platform-fields";

/**
 * Danh sách nền tảng riêng của trang; thêm và sửa dùng cùng một form nháp.
 *
 * @param props - Dữ liệu và callback của component, gồm `platforms`, `onAddPlatform`, `onUpdatePlatform`,
 * `onRemovePlatform`, `onReorderPlatforms`, `disabled` = false.
 * @param props.platforms - Các nền tảng cần biểu diễn hoặc dùng làm lựa chọn.
 * @param props.onAddPlatform - Callback cho tương tác `onAddPlatform`, do component cha cung cấp.
 * @param props.onUpdatePlatform - Callback cho tương tác `onUpdatePlatform`, do component cha cung cấp.
 * @param props.onRemovePlatform - Callback cho tương tác `onRemovePlatform`, do component cha cung cấp.
 * @param props.onReorderPlatforms - Callback cho tương tác `onReorderPlatforms`, do component cha cung cấp.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export function PageAffiliatePlatformsEditor({
  platforms,
  onAddPlatform,
  onUpdatePlatform,
  onRemovePlatform,
  onReorderPlatforms,
  disabled = false,
}: {
  platforms: AffiliatePlatformConfig[];
  onAddPlatform: (input: AffiliatePlatformDraft) => void;
  onUpdatePlatform: (
    id: string,
    patch: Partial<AffiliatePlatformDraft & Pick<AffiliatePlatformConfig, "isVisible">>,
  ) => void;
  onRemovePlatform: (id: string) => void;
  onReorderPlatforms: (platforms: AffiliatePlatformConfig[]) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages.platformsEditor");
  const actions = useTranslations("common.actions");
  const table = useTranslations("common.table");
  const quick = useTranslations("utilities.customPages.quickAdd");
  const id = useId();
  const {
    adding,
    editingId,
    draft,
    error,
    patch,
    save,
    cancel,
    start,
    deleting,
    setDeleting,
    testUrl,
    setTestUrl,
    formRef,
    editButtons,
    addButtonRef,
  } = usePageAffiliatePlatformsEditor({
    platforms,
    onAdd: onAddPlatform,
    onUpdate: onUpdatePlatform,
    disabled,
  });
  const matched = testUrl.trim() ? matchAffiliatePlatformByUrl(testUrl, platforms) : "";
  /**
   * Xử lý sự kiện `keys` trong thao tác tương tác của trang tùy chỉnh.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  const handleKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      save();
    }
  };
  const fields = (
    <>
      <PageAffiliatePlatformFields draft={draft} onChange={patch} disabled={disabled} />
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {t(error)}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={cancel} disabled={disabled}>
          <X />
          {actions("cancel")}
        </Button>
        <Button type="button" onClick={save} disabled={disabled}>
          <Check />
          {actions("save")}
        </Button>
      </div>
    </>
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{t("title")}</h3>
          <p className="text-muted-foreground mt-1 text-sm">{t("description")}</p>
        </div>
        <Button
          ref={addButtonRef}
          type="button"
          size="icon"
          variant="outline"
          aria-label={t("add")}
          disabled={disabled || adding || Boolean(editingId)}
          onClick={() => start()}
        >
          <Plus />
        </Button>
      </div>
      {adding ? (
        <div
          ref={formRef}
          data-platform-form
          className="border-primary/40 bg-primary/5 space-y-4 rounded-xl border p-4"
          onKeyDown={handleKeys}
        >
          {fields}
        </div>
      ) : null}
      {platforms.length ? (
        <SortableList
          items={platforms}
          onReorder={onReorderPlatforms}
          disabled={disabled || adding || Boolean(editingId)}
          className="space-y-3"
          renderItem={(platform) => {
            const editing = editingId === platform.id;
            return (
              <div
                data-page-platform={platform.id}
                className={cn(
                  "border-border bg-card min-w-0 rounded-xl border p-3",
                  editing && "border-primary/40 bg-primary/5 p-4",
                )}
              >
                {editing ? (
                  <div
                    ref={formRef}
                    data-platform-form
                    className="space-y-4"
                    onKeyDown={handleKeys}
                  >
                    {fields}
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={platform.isVisible !== false}
                      aria-label={t("visible", { name: platform.name })}
                      disabled={disabled || adding || Boolean(editingId)}
                      onCheckedChange={(checked) => {
                        if (!disabled)
                          onUpdatePlatform(platform.id, { isVisible: checked === true });
                      }}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <AffiliatePlatformBadge code={platform.code} config={{ platforms }} />
                      <p className="text-muted-foreground truncate text-xs">
                        {platform.websiteUrl || platform.code}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <AppTooltip content={actions("edit")}>
                        <Button
                          ref={(element) => {
                            if (element) editButtons.current.set(platform.id, element);
                            else editButtons.current.delete(platform.id);
                          }}
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={t("edit", { name: platform.name })}
                          disabled={disabled || adding || Boolean(editingId)}
                          onClick={() => start(platform)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      </AppTooltip>
                      <AppTooltip content={table("delete")}>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="text-destructive"
                          aria-label={t("delete", { name: platform.name })}
                          disabled={disabled || adding || Boolean(editingId)}
                          onClick={() => {
                            if (!disabled) setDeleting(platform);
                          }}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </AppTooltip>
                    </div>
                  </div>
                )}
              </div>
            );
          }}
        />
      ) : (
        <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
          {t("empty")}
        </p>
      )}
      <Accordion type="single" collapsible>
        <AccordionItem value="test">
          <AccordionTrigger>{t("testUrlLabel")}</AccordionTrigger>
          <AccordionContent className="space-y-3">
            <Label htmlFor={id + "-test"}>{t("testUrlPlaceholder")}</Label>
            <Input
              id={id + "-test"}
              inputMode="url"
              value={testUrl}
              onChange={(event) => setTestUrl(event.target.value)}
              placeholder="https://example.com"
            />
            {matched ? (
              <p role="status" className="text-muted-foreground text-sm">
                {t("testResult", {
                  name: getAffiliatePlatformName(matched, platforms, quick("platformCustom")),
                })}
              </p>
            ) : null}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t("delete", { name: deleting?.name ?? "" })}
        description={t("deleteHint")}
        confirmLabel={table("delete")}
        onConfirm={() => {
          if (!disabled && deleting) {
            onRemovePlatform(deleting.id);
            setDeleting(null);
          }
        }}
      />
    </div>
  );
}
