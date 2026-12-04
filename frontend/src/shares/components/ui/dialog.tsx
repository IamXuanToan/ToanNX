"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { Dialog as DialogPrimitive } from "radix-ui";

import { Button } from "@/shares/components/ui/button";
import { XIcon } from "lucide-react";

/**
 * Hiển thị hộp thoại hộp thoại và chuyển tiếp tương tác tới luồng xử lý tương ứng.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

/**
 * Hiển thị phần giao diện hộp thoại và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

/**
 * Hiển thị phần giao diện hộp thoại và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

/**
 * Hiển thị phần giao diện hộp thoại và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

/**
 * Hiển thị phần giao diện hộp thoại và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện hộp thoại và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `children`, `showCloseButton` = true,
 * `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.showCloseButton - Cờ hiển thị nút đóng của dialog hoặc panel. Mặc định `true`.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
}) {
  const t = useTranslations("common.actions");
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "bg-popover text-popover-foreground ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl p-4 text-sm ring-1 duration-100 outline-none sm:max-w-sm",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close" asChild>
            <Button variant="ghost" className="absolute top-2 right-2" size="icon-sm">
              <XIcon />
              <span className="sr-only">{t("close")}</span>
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

/**
 * Hiển thị phần giao diện hộp thoại và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="dialog-header" className={cn("flex flex-col gap-2", className)} {...props} />
  );
}

/**
 * Hiển thị phần giao diện hộp thoại và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `showCloseButton` = false,
 * `children`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.showCloseButton - Cờ hiển thị nút đóng của dialog hoặc panel. Mặc định `false`.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  const t = useTranslations("common.actions");
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "bg-muted/50 -mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t p-4 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">{t("close")}</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

/**
 * Hiển thị phần giao diện hộp thoại và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("font-heading text-base leading-none font-medium", className)}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện hộp thoại và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị hộp thoại theo dữ liệu và trạng thái hiện tại.
 */
function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-muted-foreground *:[a]:hover:text-foreground text-sm *:[a]:underline *:[a]:underline-offset-3",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
