"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { type Control, type UseFormSetValue, useWatch } from "react-hook-form";

import { FormSection } from "@/shares/components/common/form-section";
import { SelectField } from "@/shares/components/common/select-field";
import { Checkbox } from "@/shares/components/ui/checkbox";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";

import type { PageFormValues } from "../../schemas/page.schema";

const HEADER_LAYOUTS = ["centered", "banner_overlap", "hero_card", "editorial_left"] as const;
const AVATAR_SHAPES = ["circle", "squircle", "square"] as const;
const SIZES = ["sm", "md", "lg"] as const;
const AVATAR_RINGS = ["none", "solid", "gradient_glow"] as const;
const SOCIAL_POSITIONS = ["top", "bottom", "hidden"] as const;

/**
 * Trình biên tập Đầu trang & Thương hiệu (Layout header, Avatar, Cover, Status pill, nút chia sẻ).
 *
 * @param props - Control form, setValue và cờ khóa.
 * @param props.control - Đối tượng React Hook Form dùng kết nối giá trị và lỗi trường.
 * @param props.setValue - Hàm cập nhật trạng thái `value` của caller.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @returns Khu vực cấu hình đầu trang.
 */
export function PageHeaderStyleEditor({
  control,
  setValue,
  disabled = false,
}: {
  control: Control<PageFormValues>;
  setValue: UseFormSetValue<PageFormValues>;
  disabled?: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages.appearance.header");
  const id = useId();
  const styleConfig = (useWatch({ control, name: "styleConfig" }) ?? {}) as Record<string, unknown>;

  const headerLayout = (styleConfig.headerLayout as string) ?? "centered";
  const avatarShape = (styleConfig.avatarShape as string) ?? "circle";
  const avatarSize = (styleConfig.avatarSize as string) ?? "md";
  const avatarRing = (styleConfig.avatarRing as string) ?? "solid";
  const coverHeight = (styleConfig.coverHeight as string) ?? "md";
  const socialPosition = (styleConfig.socialPosition as string) ?? "top";
  const statusPill = (styleConfig.statusPill as string) ?? "";
  const showVerifiedBadge = styleConfig.showVerifiedBadge !== false;
  const coverFade = styleConfig.coverFade !== false;
  const showShareButton = styleConfig.showShareButton !== false;

  /**
   * Hợp nhất các thuộc tính giao diện vào cấu hình style của trang.
   *
   * @param patch - Các trường cần cập nhật lên trạng thái hoặc bản ghi hiện tại.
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
            <Label htmlFor={`${id}-layout`}>{t("layout")}</Label>
            <SelectField
              id={`${id}-layout`}
              value={headerLayout}
              onValueChange={(val) => patchStyle({ headerLayout: val })}
              disabled={disabled}
              options={HEADER_LAYOUTS.map((item) => ({
                value: item,
                label: t(`layouts.${item}`),
              }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${id}-statusPill`}>{t("statusPill")}</Label>
            <Input
              id={`${id}-statusPill`}
              value={statusPill}
              maxLength={60}
              placeholder={t("statusPillPlaceholder")}
              onChange={(e) => patchStyle({ statusPill: e.target.value })}
              disabled={disabled}
            />
          </div>
        </div>

        <div className="grid gap-4 @2xl:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor={`${id}-avatarShape`}>{t("avatarShape")}</Label>
            <SelectField
              id={`${id}-avatarShape`}
              value={avatarShape}
              onValueChange={(val) => patchStyle({ avatarShape: val })}
              disabled={disabled}
              options={AVATAR_SHAPES.map((item) => ({
                value: item,
                label: t(`avatarShapes.${item}`),
              }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-avatarSize`}>{t("avatarSize")}</Label>
            <SelectField
              id={`${id}-avatarSize`}
              value={avatarSize}
              onValueChange={(val) => patchStyle({ avatarSize: val })}
              disabled={disabled}
              options={SIZES.map((item) => ({
                value: item,
                label: t(`sizes.${item}`),
              }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-avatarRing`}>{t("avatarRing")}</Label>
            <SelectField
              id={`${id}-avatarRing`}
              value={avatarRing}
              onValueChange={(val) => patchStyle({ avatarRing: val })}
              disabled={disabled}
              options={AVATAR_RINGS.map((item) => ({
                value: item,
                label: t(`avatarRings.${item}`),
              }))}
            />
          </div>
        </div>

        <div className="grid gap-4 @lg:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${id}-coverHeight`}>{t("coverHeight")}</Label>
            <SelectField
              id={`${id}-coverHeight`}
              value={coverHeight}
              onValueChange={(val) => patchStyle({ coverHeight: val })}
              disabled={disabled}
              options={SIZES.map((item) => ({
                value: item,
                label: t(`sizes.${item}`),
              }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-socialPosition`}>{t("socialPosition")}</Label>
            <SelectField
              id={`${id}-socialPosition`}
              value={socialPosition}
              onValueChange={(val) => patchStyle({ socialPosition: val })}
              disabled={disabled}
              options={SOCIAL_POSITIONS.map((item) => ({
                value: item,
                label: t(`socialPositions.${item}`),
              }))}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-1">
          <div className="flex items-center gap-2">
            <Checkbox
              id="header-verified-badge"
              checked={showVerifiedBadge}
              onCheckedChange={(checked) => patchStyle({ showVerifiedBadge: Boolean(checked) })}
              disabled={disabled}
            />
            <Label htmlFor="header-verified-badge" className="cursor-pointer text-xs font-medium">
              {t("showVerifiedBadge")}
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="header-cover-fade"
              checked={coverFade}
              onCheckedChange={(checked) => patchStyle({ coverFade: Boolean(checked) })}
              disabled={disabled}
            />
            <Label htmlFor="header-cover-fade" className="cursor-pointer text-xs font-medium">
              {t("coverFade")}
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="header-share-button"
              checked={showShareButton}
              onCheckedChange={(checked) => patchStyle({ showShareButton: Boolean(checked) })}
              disabled={disabled}
            />
            <Label htmlFor="header-share-button" className="cursor-pointer text-xs font-medium">
              {t("showShareButton")}
            </Label>
          </div>
        </div>
      </div>
    </FormSection>
  );
}
