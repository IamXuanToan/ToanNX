"use client";

import * as React from "react";
import { cn } from "cn";
import { Popover as PopoverPrimitive } from "radix-ui";

/**
 * Hiển thị phần giao diện `popover` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị `popover` theo dữ liệu và trạng thái hiện tại.
 */
function Popover({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

/**
 * Hiển thị phần giao diện `popover` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị `popover` theo dữ liệu và trạng thái hiện tại.
 */
function PopoverTrigger({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

/**
 * Hiển thị phần giao diện `popover` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `align` = "center", `sideOffset` = 4,
 * `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.align - Cách căn chỉnh nội dung hoặc cột bảng. Mặc định `"center"`.
 * @param props.sideOffset - Khoảng cách tới phần tử kích hoạt, tính bằng pixel. Mặc định `4`.
 * @returns Cây React hiển thị `popover` theo dữ liệu và trạng thái hiện tại.
 */
function PopoverContent({
  className,
  align = "center",
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "bg-popover text-popover-foreground ring-foreground/10 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 z-50 flex w-72 origin-(--radix-popover-content-transform-origin) flex-col gap-2.5 rounded-lg p-2.5 text-sm shadow-md ring-1 outline-hidden duration-100",
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

/**
 * Hiển thị phần giao diện `popover` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị `popover` theo dữ liệu và trạng thái hiện tại.
 */
function PopoverAnchor({ ...props }: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

/**
 * Hiển thị phần giao diện `popover` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị `popover` theo dữ liệu và trạng thái hiện tại.
 */
function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="popover-header"
      className={cn("flex flex-col gap-0.5 text-sm", className)}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện `popover` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị `popover` theo dữ liệu và trạng thái hiện tại.
 */
function PopoverTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <div data-slot="popover-title" className={cn("font-medium", className)} {...props} />;
}

/**
 * Hiển thị phần giao diện `popover` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị `popover` theo dữ liệu và trạng thái hiện tại.
 */
function PopoverDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="popover-description"
      className={cn("text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
};
