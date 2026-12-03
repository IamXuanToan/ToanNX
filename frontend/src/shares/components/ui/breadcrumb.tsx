"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { Slot } from "radix-ui";
import { ChevronRightIcon, MoreHorizontalIcon } from "lucide-react";

/**
 * Vùng điều hướng có nhãn mặc định theo locale, cho phép caller ghi đè aria-label.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function Breadcrumb({ className, ...props }: React.ComponentProps<"nav">) {
  const t = useTranslations("common.accessibility");
  return (
    <nav aria-label={t("breadcrumb")} data-slot="breadcrumb" className={cn(className)} {...props} />
  );
}

/**
 * Dàn danh sách các cấp đường dẫn và xuống dòng khi không đủ chỗ.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        "text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm wrap-break-word",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Bọc một cấp trong danh sách đường dẫn.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-item"
      className={cn("inline-flex items-center gap-1", className)}
      {...props}
    />
  );
}

/**
 * Hiển thị liên kết đường dẫn; asChild chuyển thuộc tính sang Link của caller.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.asChild - Cờ chuyển props tới phần tử con qua Slot thay vì tạo phần tử bọc của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function BreadcrumbLink({
  asChild,
  className,
  ...props
}: React.ComponentProps<"a"> & {
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot.Root : "a";

  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn("hover:text-foreground transition-colors", className)}
      {...props}
    />
  );
}

/**
 * Đánh dấu cấp hiện tại bằng aria-current và khóa hành vi liên kết.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn("text-foreground font-normal", className)}
      {...props}
    />
  );
}

/**
 * Hiển thị dấu phân cách trang trí; mặc định dùng mũi tên phải.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function BreadcrumbSeparator({ children, className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn("[&>svg]:size-3.5", className)}
      {...props}
    >
      {children ?? <ChevronRightIcon />}
    </li>
  );
}

/**
 * Hiển thị dấu rút gọn với nhãn đã dịch.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function BreadcrumbEllipsis({ className, ...props }: React.ComponentProps<"span">) {
  const t = useTranslations("common.accessibility");
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn("flex size-5 items-center justify-center [&>svg]:size-4", className)}
      {...props}
    >
      <MoreHorizontalIcon />
      <span className="sr-only">{t("more")}</span>
    </span>
  );
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
};
