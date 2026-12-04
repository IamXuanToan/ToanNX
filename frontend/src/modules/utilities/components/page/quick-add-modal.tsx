"use client";

import {
  Ban,
  ImageIcon,
  Link2,
  Loader2,
  PackagePlus,
  Pencil,
  Sparkles,
  Upload,
} from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { WorkspaceOptionSelect } from "@/modules/workspace/components/workspace-option/workspace-option-select";
import { AttachmentImageUploadView } from "@/modules/system/views/attachment/attachment-image-upload-view";
import { ColorInput } from "@/shares/components/common/color-input";
import { SelectField } from "@/shares/components/common/select-field";
import { NumberInput } from "@/shares/components/common/number-input";
import { Button } from "@/shares/components/ui/button";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/shares/components/ui/accordion";
import { Checkbox } from "@/shares/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shares/components/ui/dialog";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { Textarea } from "@/shares/components/ui/textarea";
import { CURRENCY_CODES, CURRENCY_SYMBOLS } from "@/shares/constants/currency";
import { toSafeImageSrc } from "@/shares/lib/safe-url";

import { DEFAULT_AFFILIATE_PLATFORMS } from "../../constants/affiliate-platforms";
import {
  AFFILIATE_BADGE_COLOR_PRESETS,
  DEFAULT_AFFILIATE_BADGE_COLORS,
} from "../../constants/affiliate-badge-colors";
import {
  AFFILIATE_BUTTON_LABEL_MAX_LENGTH,
  QUICK_ADD_MODE,
  type QuickAddMode,
} from "../../constants/page-constants";
import {
  DEFAULT_PRODUCT_BADGE_EFFECT,
  PRODUCT_BADGE_EFFECTS,
} from "../../constants/product-badge-effects";
import { resolveProductBadgeEffect } from "../../lib/product-badge-effect";
import { AffiliateProductLabel } from "./affiliate-product-label";
import type {
  AffiliateCategory,
  AffiliateItem,
  AffiliatePlatformConfig,
  ProductBadgeEffect,
} from "../../types/page.types";
import { useQuickAddModal } from "./hooks/use-quick-add-modal";

/**
 * Modal thêm mới và chỉnh sửa sản phẩm Affiliate to rộng, hỗ trợ lấy thông tin tự động từ URL,
 * tùy chọn tải ảnh lên từ thư viện hoặc dán link ảnh trực tiếp, và điền đầy đủ giá, danh mục, nhãn.
 *
 * @param props - Trạng thái mở, danh mục hiện có, item đang sửa, callback thêm/lưu và đóng.
 * @param props.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param props.categories - Các danh mục dùng để nhóm hoặc chọn phần tử.
 * @param props.platforms - Các nền tảng cần biểu diễn hoặc dùng làm lựa chọn. Mặc định `DEFAULT_AFFILIATE_PLATFORMS`.
 * @param props.editingItem - Phần tử đang được chỉnh sửa.
 * @param props.initialMode - Chế độ ban đầu khi mở hộp thoại biên tập AI.
 * @param props.onAdd - Callback cho tương tác `onAdd`, do component cha cung cấp.
 * @param props.onSave - Callback lưu dữ liệu hiện tại.
 * @param props.defaultBadgeEffect - Hiệu ứng nhãn dùng khi phần tử chưa cấu hình riêng. Mặc định `DEFAULT_PRODUCT_BADGE_EFFECT`.
 * @param props.onClose - Callback đóng giao diện hiện tại.
 * @returns Dialog modal quản lý sản phẩm.
 */
export function QuickAddModal({
  open,
  categories,
  platforms = DEFAULT_AFFILIATE_PLATFORMS,
  editingItem,
  initialMode,
  onAdd,
  onSave,
  defaultBadgeEffect = DEFAULT_PRODUCT_BADGE_EFFECT,
  onClose,
}: {
  open: boolean;
  categories: AffiliateCategory[];
  platforms?: AffiliatePlatformConfig[];
  editingItem?: AffiliateItem | null;
  initialMode?: QuickAddMode;
  onAdd?: (item: AffiliateItem) => void;
  onSave?: (item: AffiliateItem) => void;
  defaultBadgeEffect?: ProductBadgeEffect;
  onClose: () => void;
}) {
  const t = useTranslations("utilities.customPages.quickAdd");
  const effectT = useTranslations("utilities.customPages.badgeEffects");
  const {
    currentMode,
    setCurrentMode,
    itemKind,
    setItemKind,
    url,
    setUrl,
    loading,
    title,
    setTitle,
    description,
    setDescription,
    buttonLabel,
    setButtonLabel,
    suggestedButtonLabel,
    buttonLabelRef,
    resetButtonLabel,
    openInNewTab,
    setOpenInNewTab,
    isVisible,
    setIsVisible,
    imageUrl,
    setImageUrl,
    price,
    setPrice,
    currency,
    setCurrency,
    originalPrice,
    setOriginalPrice,
    showPrice,
    setShowPrice,
    badgeText,
    setBadgeText,
    badgeBgColor,
    setBadgeBgColor,
    badgeTextColor,
    setBadgeTextColor,
    badgeEffect,
    setBadgeEffect,
    categoryId,
    setCategoryId,
    platform,
    setPlatform,
    imageTab,
    setImageTab,
    uploadedFile,
    handleUploadedFileChange,
    handleFetch,
    handleConfirm,
    isEditing,
  } = useQuickAddModal({ onAdd, onSave, onClose, editingItem, platforms, open, initialMode });

  const platformOptions = [
    ...platforms
      .filter(
        (p) => p.code !== "custom" && p.code && (p.isVisible !== false || p.code === platform),
      )
      .map((p) => ({ value: p.code, label: p.name })),
    { value: "custom", label: t("platformCustom") },
  ];

  const categoryOptions = [
    { value: "", label: t("selectCategory") },
    ...categories.map((cat) => ({ value: cat.id, label: cat.name })),
  ];

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="flex h-[90svh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl md:max-w-3xl">
        <DialogHeader className="shrink-0 border-b p-4 pr-12">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            {isEditing ? (
              <>
                <Pencil className="text-primary size-4.5" />
                <span>{t("editTitle")}</span>
              </>
            ) : currentMode === QUICK_ADD_MODE.QUICK ? (
              <>
                <Sparkles className="text-primary size-4.5" />
                <span>{t("addQuickTitle")}</span>
              </>
            ) : (
              <>
                <PackagePlus className="text-primary size-4.5" />
                <span>{t("addTitle")}</span>
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <div className="space-y-2">
            <Label htmlFor="quick-add-kind">{t("kindLabel")}</Label>
            <SelectField
              id="quick-add-kind"
              value={itemKind}
              onValueChange={(value) => setItemKind(value as typeof itemKind)}
              options={(["product", "website", "shop"] as const).map((value) => ({
                value,
                label: t(`kinds.${value}`),
              }))}
            />
          </div>
          {/* Bộ chuyển đổi chế độ Thêm thường vs Thêm nhanh khi thêm mới */}
          {!isEditing ? (
            <div className="bg-muted/50 border-border grid grid-cols-2 items-center rounded-xl border p-1">
              <Button
                type="button"
                variant={currentMode === QUICK_ADD_MODE.MANUAL ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setCurrentMode(QUICK_ADD_MODE.MANUAL)}
                aria-pressed={currentMode === QUICK_ADD_MODE.MANUAL}
                className={cn(
                  "h-10 min-w-0 gap-1.5 px-2 py-1 text-xs leading-4 font-semibold whitespace-normal sm:text-sm",
                  currentMode === QUICK_ADD_MODE.MANUAL && "shadow-xs",
                )}
              >
                <PackagePlus className="size-3.5" />
                <span>{t("addManual")}</span>
              </Button>
              <Button
                type="button"
                variant={currentMode === QUICK_ADD_MODE.QUICK ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setCurrentMode(QUICK_ADD_MODE.QUICK)}
                aria-pressed={currentMode === QUICK_ADD_MODE.QUICK}
                className={cn(
                  "h-10 min-w-0 gap-1.5 px-2 py-1 text-xs leading-4 font-semibold whitespace-normal sm:text-sm",
                  currentMode === QUICK_ADD_MODE.QUICK && "shadow-xs",
                )}
              >
                <Sparkles className="text-primary size-3.5" />
                <span>{t("addQuick")}</span>
              </Button>
            </div>
          ) : null}

          {/* 1. Nhập URL và Lấy thông tin tự động */}
          <div className="border-border bg-muted/20 space-y-2 rounded-xl border p-3.5">
            <Label
              htmlFor="quick-add-url"
              className="flex items-center gap-1 text-sm font-semibold"
            >
              <span>
                {currentMode === QUICK_ADD_MODE.QUICK ? t("urlLabel") : t("manualUrlLabel")}
              </span>
              <span aria-hidden className="text-destructive text-sm leading-none font-medium">
                *
              </span>
            </Label>
            <div className="flex gap-2">
              <Input
                id="quick-add-url"
                placeholder={
                  currentMode === QUICK_ADD_MODE.QUICK
                    ? t("urlPlaceholder")
                    : t("manualUrlPlaceholder")
                }
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="h-10 text-sm"
              />
              <Button
                type="button"
                onClick={handleFetch}
                disabled={loading || !url.trim()}
                className="h-10 shrink-0 gap-1.5 px-3 text-sm font-medium"
              >
                {loading ? (
                  <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" />
                ) : (
                  <Sparkles className="size-3.5" />
                )}
                <span>
                  {loading
                    ? t("fetching")
                    : currentMode === QUICK_ADD_MODE.QUICK
                      ? t("fetchButton")
                      : t("fetchManual")}
                </span>
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              {currentMode === QUICK_ADD_MODE.QUICK ? t("quickUrlHint") : t("manualUrlHint")}
            </p>
          </div>

          {/* 2. Cấu hình chi tiết sản phẩm */}
          <div className="space-y-4">
            {/* Tên sản phẩm */}
            <div className="space-y-1.5">
              <Label
                htmlFor="quick-add-title"
                className="flex items-center gap-1 text-sm font-medium"
              >
                <span>{t("titleLabel")}</span>
                <span aria-hidden className="text-destructive text-sm leading-none font-medium">
                  *
                </span>
              </Label>
              <Input
                id="quick-add-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t("titlePlaceholder")}
                className="h-10 text-sm font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quick-add-description">{t("descriptionLabel")}</Label>
              <Textarea
                id="quick-add-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={4000}
              />
            </div>

            {/* Hình ảnh sản phẩm (Hỗ trợ URL hoặc Tải từ thư viện) */}
            <div className="border-border bg-muted/20 space-y-3 rounded-xl border p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label
                  htmlFor={imageTab === "url" ? "quick-add-image-url" : undefined}
                  className="text-sm font-semibold"
                >
                  {t("imageSection")}
                </Label>
                <div className="border-border bg-background grid w-full grid-cols-2 items-center rounded-lg border p-0.5 sm:flex sm:w-auto">
                  <Button
                    type="button"
                    size="sm"
                    variant={imageTab === "url" ? "secondary" : "ghost"}
                    onClick={() => setImageTab("url")}
                    aria-pressed={imageTab === "url"}
                    className="h-10 min-w-0 gap-1 px-2 py-1 text-xs leading-4 whitespace-normal"
                  >
                    <Link2 className="size-3" />
                    <span>{t("imageTabUrl")}</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={imageTab === "upload" ? "secondary" : "ghost"}
                    onClick={() => setImageTab("upload")}
                    aria-pressed={imageTab === "upload"}
                    className="h-10 min-w-0 gap-1 px-2 py-1 text-xs leading-4 whitespace-normal"
                  >
                    <Upload className="size-3" />
                    <span>{t("imageTabUpload")}</span>
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
                {/* Khung xem trước ảnh */}
                <div className="border-border bg-muted/60 relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border shadow-inner sm:size-24">
                  {toSafeImageSrc(imageUrl) ? (
                    <Image
                      src={toSafeImageSrc(imageUrl)}
                      alt={title || t("imagePreviewAlt")}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="text-muted-foreground flex flex-col items-center justify-center gap-1 p-2 text-center text-xs">
                      <ImageIcon className="size-5 opacity-40" />
                      <span>{t("noImage")}</span>
                    </div>
                  )}
                </div>

                {/* Nhập URL hoặc Chọn từ thư viện */}
                <div className="flex-1 space-y-2">
                  {imageTab === "url" ? (
                    <div className="space-y-1">
                      <Input
                        id="quick-add-image-url"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder={t("imageUrlPlaceholder")}
                        className="h-10 text-sm"
                      />
                      <p className="text-muted-foreground text-xs">{t("imageUrlHint")}</p>
                    </div>
                  ) : (
                    <AttachmentImageUploadView
                      value={uploadedFile}
                      onChange={handleUploadedFileChange}
                      shape="square"
                      hideHint
                      aria-label={t("imageSection")}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Giá bán & Giá gốc niêm yết */}
            {itemKind === "product" ? (
              <div className="border-border bg-muted/20 space-y-3 rounded-xl border p-3.5">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="quick-add-show-price"
                    className="cursor-pointer text-sm font-semibold"
                  >
                    {t("priceConfigTitle")}
                  </Label>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="quick-add-show-price"
                      checked={showPrice}
                      onCheckedChange={(checked) => setShowPrice(Boolean(checked))}
                    />
                    <Label
                      htmlFor="quick-add-show-price"
                      className="cursor-pointer text-sm font-medium"
                    >
                      {t("showPriceCheckbox")}
                    </Label>
                  </div>
                </div>

                {showPrice ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="quick-add-currency">{t("currencyLabel")}</Label>
                      <SelectField
                        id="quick-add-currency"
                        value={currency}
                        onValueChange={(value) => {
                          if (value === CURRENCY_CODES.VND || value === CURRENCY_CODES.USD)
                            setCurrency(value);
                        }}
                        options={Object.values(CURRENCY_CODES).map((value) => ({
                          value,
                          label: value,
                        }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="quick-add-price" className="text-sm font-medium">
                        {t("priceLabel")}
                      </Label>
                      <div className="relative flex items-center">
                        <NumberInput
                          id="quick-add-price"
                          value={price}
                          min={0}
                          integer={currency === CURRENCY_CODES.VND}
                          onChange={(value) => setPrice(String(value))}
                          placeholder={t("pricePlaceholder")}
                          className="h-10 pr-8 text-sm font-medium"
                        />
                        <span className="text-muted-foreground pointer-events-none absolute right-2.5 text-sm font-semibold">
                          {CURRENCY_SYMBOLS[currency]}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="quick-add-original-price" className="text-sm font-medium">
                        {t("originalPriceLabel")}
                      </Label>
                      <div className="relative flex items-center">
                        <NumberInput
                          id="quick-add-original-price"
                          value={originalPrice}
                          min={0}
                          integer={currency === CURRENCY_CODES.VND}
                          onChange={(value) => setOriginalPrice(String(value))}
                          placeholder={t("originalPricePlaceholder")}
                          className="h-10 pr-8 text-sm font-medium"
                        />
                        <span className="text-muted-foreground pointer-events-none absolute right-2.5 text-sm font-semibold">
                          {CURRENCY_SYMBOLS[currency]}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm italic">{t("priceDisabledHint")}</p>
                )}
              </div>
            ) : null}
            {/* Danh mục & Nền tảng */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="quick-add-cat" className="text-sm font-medium">
                  {t("categoryLabel")}
                </Label>
                <SelectField
                  id="quick-add-cat"
                  value={categoryId}
                  onValueChange={setCategoryId}
                  options={categoryOptions}
                  searchable={true}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="quick-add-platform" className="text-sm font-medium">
                  {t("platformLabel")}
                </Label>
                <SelectField
                  id="quick-add-platform"
                  value={platform}
                  onValueChange={setPlatform}
                  options={platformOptions}
                  searchable={true}
                />
              </div>
            </div>

            {/* Cho phép nhập nhãn riêng hoặc chọn gợi ý có sẵn. */}
            <div className="border-border bg-muted/20 space-y-3 rounded-xl border p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label className="text-sm font-semibold">{t("badgeLabel")}</Label>
                  <p className="text-muted-foreground text-xs">{t("badgeHint")}</p>
                </div>
                {badgeText.trim() ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground text-xs">{t("preview")}</span>
                    <AffiliateProductLabel
                      text={badgeText.trim()}
                      bgColor={badgeBgColor}
                      textColor={badgeTextColor}
                      effect={badgeEffect === "inherit" ? defaultBadgeEffect : badgeEffect}
                    />
                  </div>
                ) : null}
              </div>

              <Label htmlFor="quick-add-badge" className="sr-only">
                {t("badgeLabel")}
              </Label>
              <Input
                id="quick-add-badge"
                value={badgeText}
                maxLength={40}
                onChange={(event) => setBadgeText(event.target.value)}
                placeholder={t("customBadgePlaceholder")}
              />

              <Label htmlFor="quick-add-badge-catalog">{t("badgeCatalog")}</Label>
              <WorkspaceOptionSelect
                id="quick-add-badge-catalog"
                kind="PAGE_BADGE"
                label={t("badgeCatalog")}
                legacyValue={badgeText}
                nameMaxLength={40}
                onSelectionChange={(_entry, text) => setBadgeText(text)}
              />
              {/* Bỏ nhãn khỏi sản phẩm đang biên tập. */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={!badgeText.trim() ? "secondary" : "outline"}
                  aria-pressed={!badgeText.trim()}
                  onClick={() => setBadgeText("")}
                  className={cn(
                    "h-10 gap-1 rounded-full px-3 text-sm font-medium transition-all",
                    !badgeText.trim() && "border-primary/40 bg-muted font-semibold",
                  )}
                >
                  <Ban className="size-3" />
                  <span>{t("noBadge")}</span>
                </Button>
              </div>

              {/* Tùy chỉnh màu sắc riêng cho Nhãn nổi bật (Màu nền & Màu chữ) */}
              {badgeText.trim() ? (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="quick-add-badge-effect">{t("badgeEffect")}</Label>
                    <SelectField
                      id="quick-add-badge-effect"
                      value={badgeEffect}
                      onValueChange={(value) =>
                        setBadgeEffect(
                          value === "inherit" ? "inherit" : resolveProductBadgeEffect(value),
                        )
                      }
                      options={[
                        { value: "inherit", label: effectT("inherit") },
                        ...PRODUCT_BADGE_EFFECTS.map((value) => ({ value, label: effectT(value) })),
                      ]}
                    />
                  </div>
                  <Accordion type="single" collapsible>
                    <AccordionItem value="badge-colors" className="border-0">
                      <AccordionTrigger className="py-2 text-xs">
                        {t("badgeAdvanced")}
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-3 pt-2">
                          <div className="space-y-1.5">
                            <span className="text-muted-foreground block text-xs font-medium">
                              {t("paletteFor", { badge: badgeText })}
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {AFFILIATE_BADGE_COLOR_PRESETS.map((p) => {
                                const isSelected =
                                  badgeBgColor.toLowerCase() === p.bg.toLowerCase() &&
                                  badgeTextColor.toLowerCase() === p.text.toLowerCase();

                                return (
                                  <Button
                                    key={p.key}
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setBadgeBgColor(p.bg);
                                      setBadgeTextColor(p.text);
                                    }}
                                    className={cn(
                                      "h-10 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-all",
                                      isSelected
                                        ? "ring-primary ring-2 ring-offset-1"
                                        : "opacity-85 hover:opacity-100",
                                    )}
                                    style={{
                                      backgroundColor: p.bg,
                                      color: p.text,
                                      borderColor: p.bg,
                                    }}
                                  >
                                    <span>{t(`colorPresets.${p.key}`)}</span>
                                  </Button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                              <Label className="text-xs font-medium">{t("badgeBgColor")}</Label>
                              <ColorInput
                                value={badgeBgColor}
                                defaultColor={DEFAULT_AFFILIATE_BADGE_COLORS.bg}
                                pickerLabel={t("pickBadgeBg")}
                                onChange={setBadgeBgColor}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs font-medium">{t("badgeTextColor")}</Label>
                              <ColorInput
                                value={badgeTextColor}
                                defaultColor={DEFAULT_AFFILIATE_BADGE_COLORS.text}
                                pickerLabel={t("pickBadgeText")}
                                onChange={setBadgeTextColor}
                              />
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </div>
              ) : null}
            </div>
            <div className="space-y-3">
              <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
                <Label htmlFor="quick-add-button-label">{t("buttonLabel")}</Label>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={resetButtonLabel}
                  className="gap-1.5 px-2 text-xs"
                >
                  <Sparkles aria-hidden="true" className="size-3.5" />
                  {t("useSuggestedButtonLabel")}
                </Button>
              </div>
              <Input
                ref={buttonLabelRef}
                id="quick-add-button-label"
                value={buttonLabel}
                placeholder={suggestedButtonLabel}
                aria-describedby="quick-add-button-label-hint"
                maxLength={AFFILIATE_BUTTON_LABEL_MAX_LENGTH}
                onChange={(event) => setButtonLabel(event.target.value)}
              />
              <p
                id="quick-add-button-label-hint"
                className="text-muted-foreground text-xs leading-5"
              >
                {t("buttonLabelSuggestion", { label: suggestedButtonLabel })}
              </p>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="quick-add-new-tab"
                  checked={openInNewTab}
                  onCheckedChange={(checked) => setOpenInNewTab(checked === true)}
                />
                <Label htmlFor="quick-add-new-tab">{t("openInNewTab")}</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="quick-add-visible"
                  checked={isVisible}
                  onCheckedChange={(checked) => setIsVisible(checked === true)}
                />
                <Label htmlFor="quick-add-visible">{t("isVisible")}</Label>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="mx-0 mb-0 shrink-0 gap-2 sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} className="h-10 text-sm">
            {t("cancel")}
          </Button>
          <Button
            type="button"
            disabled={!title.trim()}
            onClick={handleConfirm}
            className="h-10 text-sm font-semibold"
          >
            {isEditing ? t("save") : t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
