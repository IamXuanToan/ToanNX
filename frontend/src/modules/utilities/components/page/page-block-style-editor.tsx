"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { type Control, type UseFormSetValue, useWatch } from "react-hook-form";

import { FormSection } from "@/shares/components/common/form-section";
import { SelectField } from "@/shares/components/common/select-field";
import { Checkbox } from "@/shares/components/ui/checkbox";
import { Label } from "@/shares/components/ui/label";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shares/components/ui/accordion";

import { PAGE_TYPE } from "../../constants/page-constants";
import { PRODUCT_BADGE_EFFECTS } from "../../constants/product-badge-effects";
import { resolveProductBadgeEffect } from "../../lib/product-badge-effect";
import type { PageFormValues } from "../../schemas/page.schema";

const SURFACE_STYLES = ["solid", "outline", "soft", "glass", "elevated", "hard_shadow"] as const;
const CARD_RADII = ["0px", "4px", "8px", "12px", "20px"] as const;
const HOVER_EFFECTS = ["none", "lift", "scale", "glow", "shine", "hard_push"] as const;
const ENTRANCE_ANIMATIONS = ["none", "fade_up", "scale_in", "blur_in"] as const;
const HIGHLIGHT_EFFECTS = ["none", "pulse_ring", "wiggle", "shimmer"] as const;
const LINK_LAYOUTS = [
  "classic_bar",
  "thumbnail_card",
  "featured_hero",
  "grid_2col",
  "bento_grid",
  "compact_pills",
] as const;
const AFFILIATE_LAYOUTS = ["grid", "list", "links", "carousel_featured"] as const;

/**
 * Trình biên tập Bề mặt thẻ, Hiệu ứng Hover/Xuất hiện và Bố cục khối nội dung.
 *
 * @param props - Control form, setValue, loại trang và cờ khóa.
 * @param props.control - Đối tượng React Hook Form dùng kết nối giá trị và lỗi trường.
 * @param props.setValue - Hàm cập nhật trạng thái `value` của caller.
 * @param props.pageType - Giá trị loại trang của phần giao diện hiện tại.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @returns Khu vực cấu hình thẻ & hiệu ứng.
 */
export function PageBlockStyleEditor({
  control,
  setValue,
  pageType,
  disabled = false,
}: {
  control: Control<PageFormValues>;
  setValue: UseFormSetValue<PageFormValues>;
  pageType: string;
  disabled?: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages.appearance.blocks");
  const effectT = useTranslations("utilities.customPages.badgeEffects");
  const id = useId();
  const styleConfig = (useWatch({ control, name: "styleConfig" }) ?? {}) as Record<string, unknown>;

  const responsiveConfig = (useWatch({ control, name: "responsiveConfig" }) ?? {}) as Record<
    string,
    unknown
  >;
  const mobileColumns = Number(
    responsiveConfig.mobileColumns ?? responsiveConfig.mobile_columns ?? 2,
  );

  const surfaceStyle = (styleConfig.surfaceStyle as string) ?? "solid";
  const rawCardRadius = (styleConfig.cardRadius as string) ?? "12px";
  const cardRadius = (CARD_RADII as readonly string[]).includes(rawCardRadius)
    ? rawCardRadius
    : "12px";
  const hoverEffect = (styleConfig.hoverEffect as string) ?? "lift";
  const entranceAnimation = (styleConfig.entranceAnimation as string) ?? "none";
  const highlightEffect = (styleConfig.highlightEffect as string) ?? "none";
  const linkLayout = (styleConfig.linkLayout as string) ?? "classic_bar";
  const affiliateLayout = (styleConfig.layout as string) ?? "grid";
  const stickyFilterBar = styleConfig.stickyFilterBar !== false;

  const isBio = pageType === PAGE_TYPE.BIO || pageType === PAGE_TYPE.PORTFOLIO;
  const isAffiliate = pageType === PAGE_TYPE.AFFILIATE || pageType === PAGE_TYPE.PRODUCT_CATALOG;

  /**
   * Gộp các token giao diện vừa đổi vào cấu hình và thông báo cho form cha.
   *
   * @param patch - Các token giao diện cần gộp, giữ nguyên token khác.
   */
  const patchStyle = (patch: Record<string, unknown>) => {
    setValue(
      "styleConfig",
      {
        ...styleConfig,
        ...patch,
      },
      { shouldDirty: true },
    );
  };

  return (
    <FormSection title={t("title")}>
      <div className="space-y-4">
        <div className="grid gap-4 @lg:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${id}-surfaceStyle`}>{t("surfaceStyle")}</Label>
            <SelectField
              id={`${id}-surfaceStyle`}
              value={surfaceStyle}
              onValueChange={(val) => patchStyle({ surfaceStyle: val })}
              disabled={disabled}
              options={SURFACE_STYLES.map((item) => ({
                value: item,
                label: t(`surfaces.${item}`),
              }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-cardRadius`}>{t("cardRadius")}</Label>
            <SelectField
              id={`${id}-cardRadius`}
              value={cardRadius}
              onValueChange={(val) => patchStyle({ cardRadius: val })}
              disabled={disabled}
              options={CARD_RADII.map((item) => ({
                value: item,
                label: t(`radii.${item}`),
              }))}
            />
          </div>
        </div>

        <div className="grid items-end gap-4 @2xl:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor={`${id}-hoverEffect`}>{t("hoverEffect")}</Label>
            <SelectField
              id={`${id}-hoverEffect`}
              value={hoverEffect}
              onValueChange={(val) => patchStyle({ hoverEffect: val })}
              disabled={disabled}
              options={HOVER_EFFECTS.map((item) => ({
                value: item,
                label: t(`hovers.${item}`),
              }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-entranceAnimation`}>{t("entranceAnimation")}</Label>
            <SelectField
              id={`${id}-entranceAnimation`}
              value={entranceAnimation}
              onValueChange={(val) => patchStyle({ entranceAnimation: val })}
              disabled={disabled}
              options={ENTRANCE_ANIMATIONS.map((item) => ({
                value: item,
                label: t(`entrances.${item}`),
              }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-highlightEffect`}>
              {t(isAffiliate ? "badgeEffect" : "highlightEffect")}
            </Label>
            <SelectField
              id={`${id}-highlightEffect`}
              value={
                isAffiliate
                  ? resolveProductBadgeEffect(styleConfig.badgeEffect, styleConfig.highlightEffect)
                  : highlightEffect
              }
              onValueChange={(val) =>
                patchStyle(isAffiliate ? { badgeEffect: val } : { highlightEffect: val })
              }
              disabled={disabled}
              options={
                isAffiliate
                  ? PRODUCT_BADGE_EFFECTS.map((value) => ({ value, label: effectT(value) }))
                  : HIGHLIGHT_EFFECTS.map((item) => ({
                      value: item,
                      label: t(`highlights.${item}`),
                    }))
              }
            />
          </div>
        </div>

        {isBio ? (
          <div className="space-y-2">
            <Label htmlFor={`${id}-linkLayout`}>{t("linkLayout")}</Label>
            <SelectField
              id={`${id}-linkLayout`}
              value={linkLayout}
              onValueChange={(val) => patchStyle({ linkLayout: val })}
              disabled={disabled}
              options={LINK_LAYOUTS.map((item) => ({
                value: item,
                label: t(`linkLayouts.${item}`),
              }))}
            />
          </div>
        ) : null}

        {isAffiliate ? (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor={`${id}-affiliateLayout`}>{t("affiliateLayout")}</Label>
              <SelectField
                id={`${id}-affiliateLayout`}
                value={affiliateLayout}
                onValueChange={(val) => patchStyle({ layout: val })}
                disabled={disabled}
                options={AFFILIATE_LAYOUTS.map((item) => ({
                  value: item,
                  label: t(`affiliateLayouts.${item}`),
                }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={id + "-mobileColumns"}>{t("mobileColumns")}</Label>
              <SelectField
                id={id + "-mobileColumns"}
                value={String(mobileColumns)}
                disabled={disabled}
                onValueChange={(value) =>
                  setValue(
                    "responsiveConfig",
                    { ...responsiveConfig, mobileColumns: Number(value) },
                    { shouldDirty: true },
                  )
                }
                options={(["1", "2"] as const).map((value) => ({
                  value,
                  label: t(
                    ("mobileColumnOptions." + value) as
                      "mobileColumnOptions.1" | "mobileColumnOptions.2",
                  ),
                }))}
              />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="affiliate-sticky-filter"
                checked={stickyFilterBar}
                onCheckedChange={(checked) => patchStyle({ stickyFilterBar: Boolean(checked) })}
                disabled={disabled}
              />
              <Label
                htmlFor="affiliate-sticky-filter"
                className="cursor-pointer text-xs font-medium"
              >
                {t("stickyFilterBar")}
              </Label>
            </div>
            <Accordion type="single" collapsible>
              <AccordionItem value="product-details" className="border-0">
                <AccordionTrigger>{t("displayOptions")}</AccordionTrigger>
                <AccordionContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor={`${id}-imageAspectRatio`}>{t("imageAspectRatio")}</Label>
                    <SelectField
                      id={`${id}-imageAspectRatio`}
                      value={String(styleConfig.imageAspectRatio ?? "1:1")}
                      disabled={disabled}
                      onValueChange={(value) => patchStyle({ imageAspectRatio: value })}
                      options={["1:1", "4:3", "16:9", "4:5"].map((value) => ({
                        value,
                        label: value,
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`${id}-platformBadgeEffect`}>{t("platformBadgeEffect")}</Label>
                    <SelectField
                      id={`${id}-platformBadgeEffect`}
                      value={resolveProductBadgeEffect(styleConfig.platformBadgeEffect ?? "shine")}
                      disabled={disabled}
                      onValueChange={(value) => patchStyle({ platformBadgeEffect: value })}
                      options={PRODUCT_BADGE_EFFECTS.map((value) => ({
                        value,
                        label: effectT(value),
                      }))}
                    />
                  </div>
                  {(["showPlatformBadge", "showDiscountBadge", "showOriginalPrice"] as const).map(
                    (key) => (
                      <div key={key} className="flex items-center gap-2">
                        <Checkbox
                          id={`${id}-${key}`}
                          disabled={disabled}
                          checked={
                            key === "showPlatformBadge"
                              ? styleConfig[key] !== false
                              : styleConfig[key] === true
                          }
                          onCheckedChange={(checked) => patchStyle({ [key]: checked === true })}
                        />
                        <Label htmlFor={`${id}-${key}`}>{t(key)}</Label>
                      </div>
                    ),
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        ) : null}
      </div>
    </FormSection>
  );
}
