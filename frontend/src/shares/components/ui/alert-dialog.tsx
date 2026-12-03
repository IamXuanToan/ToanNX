"use client";

import * as React from "react";
import { cn } from "cn";
import { AlertDialog as AlertDialogPrimitive } from "radix-ui";

import { Button } from "@/shares/components/ui/button";

/**
 * Cấp trạng thái và sự kiện cho hộp cảnh báo Radix.
 *
 * @param props - Thuộc tính Root, gồm trạng thái mở và callback thay đổi.
 * @returns Provider trạng thái hộp cảnh báo.
 */
function AlertDialog({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

/**
 * Gắn phần tử mở hộp cảnh báo với primitive Radix.
 *
 * @param props - Thuộc tính trigger và nội dung/asChild của caller.
 * @returns Trigger có data-slot thống nhất.
 */
function AlertDialogTrigger({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
}

/**
 * Đưa nội dung cảnh báo ra portal của Radix.
 *
 * @param props - Nội dung và tùy chọn container/forceMount.
 * @returns Portal tách khỏi bố cục caller.
 */
function AlertDialogPortal({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />;
}

/**
 * Dựng lớp phủ mờ phía sau hộp cảnh báo.
 *
 * @param props - Thuộc tính overlay và class bổ sung.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Lớp phủ theo trạng thái mở/đóng Radix.
 */
function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(
        "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Ghép portal, lớp phủ và khung nội dung cảnh báo theo kích thước hệ thống.
 *
 * @param props - Thuộc tính Content, class bổ sung và size mặc định default.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.size - Kích thước hiển thị hoặc giới hạn dữ liệu. Mặc định `"default"`.
 * @returns Khung cảnh báo có quản lý focus/modal của Radix.
 */
function AlertDialogContent({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content> & {
  size?: "default" | "sm";
}) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        data-size={size}
        className={cn(
          "group/alert-dialog-content bg-popover text-popover-foreground ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 fixed top-1/2 left-1/2 z-50 grid w-full -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl p-4 ring-1 duration-100 outline-none data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-sm",
          className,
        )}
        {...props}
      />
    </AlertDialogPortal>
  );
}

/**
 * Xếp tiêu đề/mô tả và media của cảnh báo theo breakpoint.
 *
 * @param props - Thuộc tính div và class bổ sung cho header.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Vùng đầu hộp cảnh báo.
 */
function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        "grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-4 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Xếp nút xác nhận/hủy và kéo nền footer tới mép khung nội dung.
 *
 * @param props - Thuộc tính div và class bổ sung của footer.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Vùng thao tác đổi hướng xếp theo breakpoint.
 */
function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "bg-muted/50 -mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t p-4 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Dựng vùng biểu tượng minh họa của cảnh báo.
 *
 * @param props - Thuộc tính div, nội dung media và class bổ sung.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Khung media có data-slot để header bố trí.
 */
function AlertDialogMedia({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        "bg-muted mb-2 inline-flex size-10 items-center justify-center rounded-md sm:group-data-[size=default]/alert-dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-6",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Dựng tiêu đề được Radix liên kết vào tên truy cập của cảnh báo.
 *
 * @param props - Thuộc tính Title, nội dung và class bổ sung.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Tiêu đề có ngữ nghĩa truy cập.
 */
function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(
        "font-heading text-base font-medium sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Dựng mô tả được Radix liên kết với khung cảnh báo.
 *
 * @param props - Thuộc tính Description, nội dung và class bổ sung.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Mô tả theo màu chữ phụ của hệ thống.
 */
function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn(
        "text-muted-foreground *:[a]:hover:text-foreground text-sm text-balance md:text-pretty *:[a]:underline *:[a]:underline-offset-3",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Ghép nút hệ thống với hành vi xác nhận mặc định của Radix.
 *
 * @param props - Thuộc tính Action và variant/size của Button, mặc định default.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.variant - Biến thể giao diện trong tập giá trị mà primitive hoặc component hỗ trợ. Mặc định `"default"`.
 * @param props.size - Kích thước hiển thị hoặc giới hạn dữ liệu. Mặc định `"default"`.
 * @returns Nút xác nhận có hành vi đóng do primitive quản lý.
 */
function AlertDialogAction({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Action> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Action
        data-slot="alert-dialog-action"
        className={cn(className)}
        {...props}
      />
    </Button>
  );
}

/**
 * Ghép nút hệ thống với hành vi hủy của Radix.
 *
 * @param props - Thuộc tính Cancel và variant/size, mặc định outline/default.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.variant - Biến thể giao diện trong tập giá trị mà primitive hoặc component hỗ trợ. Mặc định `"outline"`.
 * @param props.size - Kích thước hiển thị hoặc giới hạn dữ liệu. Mặc định `"default"`.
 * @returns Nút hủy, trả focus về trigger theo primitive.
 */
function AlertDialogCancel({
  className,
  variant = "outline",
  size = "default",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Cancel> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Cancel
        data-slot="alert-dialog-cancel"
        className={cn(className)}
        {...props}
      />
    </Button>
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
};
