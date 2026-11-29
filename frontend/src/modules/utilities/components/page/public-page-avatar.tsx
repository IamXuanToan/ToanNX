"use client";

import { Sparkles } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { AppTooltip } from "@/shares/components/common/app-tooltip";

/** Ảnh đại diện có nhãn trang trí nằm ngoài lớp cắt ảnh. */
export function PublicPageAvatar({
  src,
  alt,
  className,
  showBadge = false,
}: {
  src: string;
  alt: string;
  className?: string;
  showBadge?: boolean;
}) {
  const t = useTranslations("utilities.customPages");
  return (
    <div className={cn("relative shrink-0 overflow-visible", className)}>
      <div className="relative size-full overflow-hidden rounded-[inherit]">
        <Image src={src} alt={alt} fill sizes="128px" unoptimized className="object-cover" />
      </div>
      {showBadge ? (
        <AppTooltip content={t("decorativeBadge")}>
          <span
            role="img"
            aria-label={t("decorativeBadge")}
            tabIndex={0}
            className="bg-primary text-primary-foreground ring-background absolute -right-1 -bottom-1 z-30 flex size-6 items-center justify-center rounded-full shadow-sm ring-2"
          >
            <Sparkles className="size-3.5" aria-hidden />
          </span>
        </AppTooltip>
      ) : null}
    </div>
  );
}
