"use client";

import { Languages } from "lucide-react";
import { useTranslations } from "next-intl";

import { LOCALES } from "@/i18n/routing";
import { Button } from "@/shares/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shares/components/ui/dropdown-menu";

import { useLanguageSwitcher } from "./hooks/use-language-switcher";

/**
 * Chuyển ngôn ngữ, giữ nguyên trang tương ứng (pathname đã dịch), tham số động và query.
 * Phiên đăng nhập nằm trong cookie nên không bị mất.
 *
 * @param props - Lớp CSS tùy chọn cho nút mở menu.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Nút chọn ngôn ngữ.
 */
export function LanguageSwitcher({ className }: { className?: string } = {}) {
  const t = useTranslations("common.language");
  const { locale, isPending, changeLocale } = useLanguageSwitcher();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={className}
          aria-label={t("label")}
          disabled={isPending}
          data-testid="language-switcher"
        >
          <Languages />
          <span className="uppercase">{locale}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={locale} onValueChange={changeLocale}>
          {LOCALES.map((item) => (
            <DropdownMenuRadioItem key={item} value={item} data-testid={`locale-${item}`}>
              {t(item)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
