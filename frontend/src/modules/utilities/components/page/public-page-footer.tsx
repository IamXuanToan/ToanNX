"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Link } from "@/i18n/navigation";

/** Chân trang chung cho trang công khai và liên kết rút gọn. */
export function PublicPageFooter({
  variant = "minimal",
}: {
  variant?: "minimal" | "pill" | "hidden";
}) {
  const t = useTranslations("utilities.customPages");
  if (variant === "hidden") return null;
  return (
    <footer className="relative z-10 mt-auto w-full px-4 pt-4 pb-2 text-center">
      <Link
        href="/"
        className={cn(
          "text-muted-foreground hover:text-foreground inline-flex min-h-10 items-center px-4 text-xs transition-colors",
          variant === "pill" && "bg-card/75 border-border rounded-full border",
        )}
      >
        {t("poweredBy")} · {new Date().getFullYear()}
      </Link>
    </footer>
  );
}
