"use client";

import { cn } from "cn";
import { Globe, Mail, MapPin } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { Button } from "@/shares/components/ui/button";

import type { ResolvedAppearance } from "../../lib/page-theme";

/**
 * Thông tin liên hệ Bio/Portfolio dùng chung ở đầu hoặc cuối trang theo cấu hình.
 *
 * @param props - Địa điểm, email, website đã kiểm URL, kiểu hiển thị và cách căn hàng.
 * @param props.location - Vị trí địa lý dùng khi tra hoặc lưu dữ liệu thời tiết.
 * @param props.email - Giá trị email của phần giao diện hiện tại.
 * @param props.website - URL website cần hiển thị hoặc mở.
 * @param props.variant - Biến thể giao diện trong tập giá trị mà primitive hoặc component hỗ trợ.
 * @param props.alignStart - Cờ căn phần hiển thị theo mép đầu của vùng chứa.
 * @returns Nhóm liên hệ có nhãn đầy đủ, hoặc rỗng khi chưa có dữ liệu.
 */
export function BioProfileContacts({
  location,
  email,
  website,
  variant,
  alignStart,
}: {
  location?: string;
  email?: string;
  website?: string | null;
  variant: ResolvedAppearance["socialStyle"];
  alignStart: boolean;
}) {
  if (!location && !email && !website) return null;
  const itemClass = cn(
    "text-muted-foreground inline-flex min-h-10 max-w-full min-w-0 items-center gap-2 px-3 py-2 text-sm",
    variant === "pill" && "bg-card/75 border-border/60 rounded-full border",
    variant === "circle_outline" &&
      "border-border/60 size-10 justify-center rounded-full border p-0",
  );
  return (
    <div
      data-page-contacts
      className={cn(
        "mt-3.5 flex max-w-full flex-wrap gap-2",
        alignStart ? "justify-start" : "justify-center",
      )}
    >
      {[
        { value: location, Icon: MapPin },
        { value: email, Icon: Mail },
      ].map(({ value, Icon }) =>
        value ? (
          <AppTooltip key={value} content={value}>
            <span className={itemClass}>
              <Icon className="text-primary size-4 shrink-0" aria-hidden="true" />
              <span className={variant === "circle_outline" ? "sr-only" : "min-w-0 wrap-anywhere"}>
                {value}
              </span>
            </span>
          </AppTooltip>
        ) : null,
      )}
      {website ? (
        <AppTooltip content={website}>
          <Button
            asChild
            variant="ghost"
            className={cn(itemClass, "hover:text-primary h-auto font-normal whitespace-normal")}
          >
            <Link href={website as never} target="_blank" rel="noopener noreferrer">
              <Globe className="text-primary size-4 shrink-0" aria-hidden="true" />
              <span className={variant === "circle_outline" ? "sr-only" : "min-w-0 wrap-anywhere"}>
                {website.replace(/^https?:\/\//, "")}
              </span>
            </Link>
          </Button>
        </AppTooltip>
      ) : null}
    </div>
  );
}
