"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";

import { ColorInput } from "@/shares/components/common/color-input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shares/components/ui/accordion";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";

import type { AffiliatePlatformDraft } from "../../types/page.types";

/**
 * Một form đầy đủ cho thêm/sửa nền tảng; mã và regex nằm trong phần nhận diện nâng cao.
 *
 * @param props - Bản nháp draft, callback onChange theo khóa và cờ disabled khóa các ô nhập.
 * @param props.draft - Giá trị bản nháp / Ẩn của phần giao diện hiện tại.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @returns Các trường cấu hình nơi bán để nhúng vào biểu mẫu.
 */
export function PageAffiliatePlatformFields({
  draft,
  onChange,
  disabled,
}: {
  draft: AffiliatePlatformDraft;
  onChange: (key: keyof AffiliatePlatformDraft, value: string) => void;
  disabled: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages.platformsEditor");
  const id = useId();
  return (
    <div className="@container space-y-4">
      <div className="grid gap-4 @xl:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${id}-name`}>{t("nameLabel")}</Label>
          <Input
            id={`${id}-name`}
            value={draft.name}
            maxLength={150}
            disabled={disabled}
            onChange={(e) => onChange("name", e.target.value)}
            placeholder={t("namePlaceholder")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${id}-website`}>{t("websiteUrl")}</Label>
          <Input
            id={`${id}-website`}
            value={draft.websiteUrl ?? ""}
            maxLength={2048}
            disabled={disabled}
            onChange={(e) => onChange("websiteUrl", e.target.value)}
            placeholder="https://example.com"
            inputMode="url"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${id}-color`}>{t("color")}</Label>
          <ColorInput
            id={`${id}-color`}
            value={draft.color ?? "#3D812E"}
            pickerLabel={t("color")}
            disabled={disabled}
            onChange={(value) => onChange("color", value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${id}-icon`}>{t("iconUrl")}</Label>
          <Input
            id={`${id}-icon`}
            value={draft.iconUrl ?? ""}
            maxLength={2048}
            disabled={disabled}
            onChange={(e) => onChange("iconUrl", e.target.value)}
            placeholder={t("iconPlaceholder")}
            aria-describedby={`${id}-icon-hint`}
            inputMode="url"
          />
          <p id={`${id}-icon-hint`} className="text-muted-foreground text-xs">
            {t("iconHint")}
          </p>
        </div>
      </div>
      <Accordion type="single" collapsible>
        <AccordionItem value="recognition" className="border-0">
          <AccordionTrigger>{t("advanced")}</AccordionTrigger>
          <AccordionContent className="space-y-4">
            <p className="text-muted-foreground text-sm">{t("advancedHint")}</p>
            <div className="space-y-2">
              <Label htmlFor={`${id}-code`}>{t("codeLabel")}</Label>
              <Input
                id={`${id}-code`}
                value={draft.code}
                maxLength={64}
                disabled={disabled}
                onChange={(e) => onChange("code", e.target.value)}
                className="font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${id}-pattern`}>{t("regexLabel")}</Label>
              <Input
                id={`${id}-pattern`}
                value={draft.urlPattern}
                maxLength={500}
                disabled={disabled}
                onChange={(e) => onChange("urlPattern", e.target.value)}
                className="font-mono"
                placeholder={t("regexPlaceholder")}
              />
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
