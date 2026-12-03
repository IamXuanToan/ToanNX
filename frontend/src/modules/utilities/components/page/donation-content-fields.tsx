"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";

import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { Textarea } from "@/shares/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shares/components/ui/accordion";
import { DEFAULT_DONATION_PREFIX, DONATION_TEXT_KEYS } from "../../constants/donation-content";
import type { DonationContentConfig } from "../../types/page.types";

/**
 * Cấu hình nội dung Donate dùng chung khi tạo mới và sửa trang.
 *
 * @param props - Nội dung hiện tại, hàm cập nhật và trạng thái chỉ xem.
 * @param props.config - Cấu hình của biểu đồ hoặc phần giao diện hiện tại.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @returns Các trường lời ngỏ, chuyển khoản và chữ hiển thị công khai.
 */
export function DonationContentFields({
  config,
  onChange,
  disabled = false,
}: {
  config: DonationContentConfig;
  onChange: (config: DonationContentConfig) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages.donationEditor");
  const publicText = useTranslations("utilities.customPages.donation");
  const id = useId();
  const creator = config.creator ?? { name: "", message: "" };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-message`}>{t("message")}</Label>
        <Textarea
          id={`${id}-message`}
          value={creator.message}
          disabled={disabled}
          rows={3}
          placeholder={publicText("defaultMessage")}
          maxLength={5000}
          onChange={(event) =>
            onChange({ ...config, creator: { ...creator, message: event.target.value } })
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-thanks`}>{t("thankYouMessage")}</Label>
        <Textarea
          id={`${id}-thanks`}
          value={creator.thankYouMessage ?? ""}
          disabled={disabled}
          rows={2}
          maxLength={5000}
          placeholder={t("thankYouMessagePlaceholder")}
          onChange={(event) =>
            onChange({ ...config, creator: { ...creator, thankYouMessage: event.target.value } })
          }
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-prefix`}>{t("transferPrefix")}</Label>
          <Input
            id={`${id}-prefix`}
            value={config.transferNotePrefix ?? DEFAULT_DONATION_PREFIX}
            maxLength={30}
            disabled={disabled}
            onChange={(event) => onChange({ ...config, transferNotePrefix: event.target.value })}
          />
          <p className="text-muted-foreground text-xs">{t("transferPrefixHelp")}</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-note`}>{t("defaultTransferNote")}</Label>
          <Input
            id={`${id}-note`}
            value={config.defaultTransferNote ?? ""}
            maxLength={60}
            disabled={disabled}
            onChange={(event) => onChange({ ...config, defaultTransferNote: event.target.value })}
          />
          <p className="text-muted-foreground text-xs">{t("defaultTransferNoteHelp")}</p>
        </div>
      </div>
      <Accordion type="single" collapsible>
        <AccordionItem value="public-text">
          <AccordionTrigger>{t("publicTextTitle")}</AccordionTrigger>
          <AccordionContent className="space-y-4">
            <p className="text-muted-foreground text-xs">{t("publicTextHelp")}</p>
            {DONATION_TEXT_KEYS.map((key) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`${id}-${key}`}>{publicText(key)}</Label>
                <Textarea
                  id={`${id}-${key}`}
                  rows={2}
                  value={config.textOverrides?.[key] ?? ""}
                  placeholder={publicText(key)}
                  disabled={disabled}
                  maxLength={1000}
                  onChange={(event) =>
                    onChange({
                      ...config,
                      textOverrides: {
                        ...config.textOverrides,
                        [key]: event.target.value,
                      },
                    })
                  }
                />
              </div>
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
