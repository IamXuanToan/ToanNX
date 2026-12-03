"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { Dialog as SheetPrimitive } from "radix-ui";

import { Button } from "@/shares/components/ui/button";
import { XIcon } from "lucide-react";

/**
 * Quản lý trạng thái mở/đóng và focus cho drawer Radix.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

/**
 * Tạo phần tử mở drawer và chuyển thuộc tính trigger từ caller.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

/**
 * Tạo phần tử đóng drawer; hỗ trợ asChild để tái sử dụng primitive.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

/**
 * Đưa drawer vào portal để tách khỏi bố cục của caller.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SheetPortal({ ...props }: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

/**
 * Hiển thị nền phủ và hiệu ứng khi drawer mở hoặc đóng.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Dựng drawer theo cạnh chỉ định; showCloseButton mặc định true, nhãn đóng theo locale.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.side - Cạnh hiển thị của popover, tooltip hoặc panel. Mặc định `"right"`.
 * @param props.showCloseButton - Cờ hiển thị nút đóng của dialog hoặc panel. Mặc định `true`.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left";
  showCloseButton?: boolean;
}) {
  const t = useTranslations("common.actions");
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "bg-popover text-popover-foreground data-open:animate-in data-open:fade-in-0 data-[side=bottom]:data-open:slide-in-from-bottom-10 data-[side=left]:data-open:slide-in-from-left-10 data-[side=right]:data-open:slide-in-from-right-10 data-[side=top]:data-open:slide-in-from-top-10 data-closed:animate-out data-closed:fade-out-0 data-[side=bottom]:data-closed:slide-out-to-bottom-10 data-[side=left]:data-closed:slide-out-to-left-10 data-[side=right]:data-closed:slide-out-to-right-10 data-[side=top]:data-closed:slide-out-to-top-10 fixed z-50 flex flex-col gap-4 bg-clip-padding text-sm shadow-lg transition duration-200 ease-in-out data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button variant="ghost" className="absolute top-3 right-3" size="icon-sm">
              <XIcon />
              <span className="sr-only">{t("close")}</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

/**
 * Dàn tiêu đề và mô tả drawer theo chiều dọc.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-0.5 p-4", className)}
      {...props}
    />
  );
}

/**
 * Đẩy vùng thao tác về cuối drawer bằng margin tự động.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  );
}

/**
 * Liên kết tiêu đề với tên hỗ trợ truy cập của dialog.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("font-heading text-foreground text-base font-medium", className)}
      {...props}
    />
  );
}

/**
 * Liên kết mô tả với drawer để trình đọc màn hình công bố.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
