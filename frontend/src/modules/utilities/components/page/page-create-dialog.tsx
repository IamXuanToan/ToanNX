"use client";

import { ArrowRight, Globe, Loader2, PackagePlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { SlugInput } from "@/shares/components/common/slug-input";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shares/components/ui/dialog";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";

import { PAGE_TYPE } from "../../constants/page-constants";
import type { PageDetail } from "../../types/page.types";
import { CREATE_PAGE_TYPE_OPTIONS } from "../../constants/page-create-options";
import { usePageCreateDialog } from "./hooks/use-page-create-dialog";
import { DonationContentFields } from "./donation-content-fields";
import { PagePathSelect } from "../page-path/page-path-select";

/**
 * Dialog chọn loại trang và cấu hình ban đầu (tiêu đề, slug, đường dẫn giữa)
 * hiển thị ngay khi người dùng ấn nút "+ Tạo trang" trước khi chuyển đến Workspace chỉnh sửa.
 *
 * @param props - Trạng thái đóng mở, quyền quản lý path và chế độ Portal.
 * @param props.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param props.onOpenChange - Callback cập nhật trạng thái mở của hộp thoại hoặc menu.
 * @param props.canCreatePath - Cờ quyền `canCreatePath` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canUpdatePath - Cờ quyền `canUpdatePath` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.portalMode - Cờ dùng bố cục hoặc luồng thao tác dành cho Client Portal. Mặc định `false`.
 * @param props.onSuccess - Callback sau khi thao tác hoàn tất thành công.
 * @returns Dialog tạo trang.
 */
export function PageCreateDialog({
  open,
  onOpenChange,
  canCreatePath = false,
  canUpdatePath = false,
  portalMode = false,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canCreatePath?: boolean;
  canUpdatePath?: boolean;
  portalMode?: boolean;
  onSuccess?: (created: PageDetail) => void;
}) {
  const tCreate = useTranslations("utilities.customPages.pages.createDialog");
  const tCommon = useTranslations("common.actions");
  const {
    selectedType,
    setSelectedType,
    title,
    slug,
    effectivePathId,
    pathQuery,
    setPathId,
    submitting,
    donationConfig,
    setDonationConfig,
    selectedSegment,
    handleOpenChange,
    handleTitleChange,
    handleSlugChange,
    handleCreate,
  } = usePageCreateDialog({ onOpenChange, portalMode, onSuccess });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl md:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <PackagePlus className="text-primary size-5" />
            <span>{tCreate("title")}</span>
          </DialogTitle>
          <DialogDescription className="text-xs">{tCreate("description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* 1. Chọn loại trang (4 options trực quan) */}
          <div className="space-y-2.5">
            <Label className="text-xs font-semibold">
              {tCreate("step1Title")} <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {CREATE_PAGE_TYPE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isSelected = selectedType === opt.type;
                const optLabel = tCreate(
                  `types.${opt.typeKey}.label` as Parameters<typeof tCreate>[0],
                );
                const optBadge = tCreate(
                  `types.${opt.typeKey}.badge` as Parameters<typeof tCreate>[0],
                );
                const optDesc = tCreate(
                  `types.${opt.typeKey}.description` as Parameters<typeof tCreate>[0],
                );

                return (
                  <Button
                    key={opt.type}
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedType(opt.type)}
                    disabled={submitting}
                    aria-pressed={isSelected}
                    className={cn(
                      "relative flex h-auto flex-col items-stretch justify-start rounded-xl p-3.5 text-left font-normal whitespace-normal transition-all",
                      isSelected
                        ? "border-primary bg-primary/5 ring-primary/30 shadow-xs ring-2"
                        : "border-border hover:border-primary/40 hover:bg-muted/30 bg-card",
                    )}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center rounded-lg border",
                            opt.colorClass,
                          )}
                        >
                          <Icon className="size-4.5" />
                        </div>
                        <span className="text-foreground text-sm font-bold">{optLabel}</span>
                      </div>
                      <Badge
                        variant={isSelected ? "default" : "secondary"}
                        className="h-4.5 shrink-0 px-1.5 text-[10px] font-medium"
                      >
                        {optBadge}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground line-clamp-2 text-xs leading-relaxed">
                      {optDesc}
                    </p>
                  </Button>
                );
              })}
            </div>
          </div>

          {/* 2. Cài đặt thông tin cơ bản */}
          <div className="border-border bg-muted/20 space-y-3.5 rounded-xl border p-4">
            <Label className="block text-xs font-semibold">{tCreate("step2Title")}</Label>

            {/* Tiêu đề trang */}
            <div className="space-y-1.5">
              <Label htmlFor="create-page-title" className="text-xs font-medium">
                {tCreate("pageTitle")} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="create-page-title"
                value={title}
                disabled={submitting}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder={tCreate("titlePlaceholder")}
                className="h-10 text-xs font-medium"
                autoFocus
              />
            </div>

            {/* Đường dẫn giữa và Slug */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="create-page-path" className="text-xs font-medium">
                  {tCreate("pathLabel")} <span className="text-destructive">*</span>
                </Label>
                <PagePathSelect
                  id="create-page-path"
                  value={effectivePathId}
                  onChange={setPathId}
                  paths={pathQuery.data ?? []}
                  isLoading={pathQuery.isPending}
                  loadError={pathQuery.isError}
                  onRetry={() => void pathQuery.refetch()}
                  canCreate={canCreatePath}
                  canUpdate={canUpdatePath}
                  disabled={submitting}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-page-slug" className="text-xs font-medium">
                  {tCreate("slugLabel")} <span className="text-destructive">*</span>
                </Label>
                <SlugInput
                  id="create-page-slug"
                  value={slug}
                  disabled={submitting}
                  onChange={handleSlugChange}
                  preserveCase
                  placeholder={tCreate("slugPlaceholder")}
                  className="h-10 text-xs"
                />
              </div>
            </div>

            {/* Xem trước URL công khai */}
            <div className="bg-background border-border/80 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs">
              <Globe className="text-muted-foreground size-3.5 shrink-0" />
              <span className="text-muted-foreground shrink-0 text-[11px]">
                {tCreate("publicUrl")}
              </span>
              <span className="text-primary truncate font-mono text-[11px] font-bold">
                toannx.com/{selectedSegment}/{slug || "..."}
              </span>
            </div>
          </div>
        </div>

        {selectedType === PAGE_TYPE.DONATION && (
          <DonationContentFields
            config={donationConfig}
            onChange={setDonationConfig}
            disabled={submitting}
          />
        )}
        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={submitting}
            className="h-10 text-xs"
          >
            {tCommon("cancel")}
          </Button>
          <Button
            type="button"
            disabled={submitting || !title.trim() || !slug.trim() || !effectivePathId}
            onClick={handleCreate}
            className="h-10 gap-1.5 text-xs font-semibold"
          >
            {submitting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ArrowRight className="size-3.5" />
            )}
            <span>{tCreate("startEditing")}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
