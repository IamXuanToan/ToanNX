"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Link } from "@/i18n/navigation";
import { LogoMark } from "@/shares/components/layout/logo-mark";

/**
 * Chân trang chung cho trang công khai và liên kết rút gọn.
 *
 * @param props - Kiểu chân trang variant: minimal mặc định, pill có nền/viền, hidden để ẩn.
 * @param props.variant - Biến thể giao diện trong tập giá trị mà primitive hoặc component hỗ trợ. Mặc định `"minimal"`.
 * @returns Chân trang có thương hiệu, liên kết trang chủ và năm hiện tại; null khi hidden.
 */
export function PublicPageFooter({
  variant = "minimal",
}: {
  variant?: "minimal" | "pill" | "hidden";
}) {
  const t = useTranslations("utilities.customPages");
  if (variant === "hidden") return null;
  return (
    <footer className="relative z-10 mt-auto w-full px-4 pt-4 pb-2 text-center">
      <div
        className={cn(
          "text-muted-foreground inline-flex min-h-10 items-center gap-2 text-sm leading-5 whitespace-nowrap",
          variant === "pill" && "bg-card/90 border-border rounded-full border px-3",
        )}
      >
        <Link
          href="/"
          className="hover:text-primary focus-visible:ring-ring inline-flex min-h-10 items-center gap-1.5 rounded-md font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <LogoMark className="size-4" />
          <span>{t("poweredBy")}</span>
        </Link>
        <span aria-hidden="true">·</span>
        <span className="text-xs tabular-nums">{getSystemCalendarDate().getFullYear()}</span>
      </div>
    </footer>
  );
}
