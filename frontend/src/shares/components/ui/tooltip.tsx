"use client";

import * as React from "react";
import { cn } from "cn";
import { Tooltip as TooltipPrimitive } from "radix-ui";

/**
 * Hiển thị phần giao diện chú giải và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `delayDuration` = 0, `props`.
 * @param props.delayDuration - Độ trễ mở tooltip tính bằng ms từ khi con trỏ vào trigger. Mặc định 0.
 * @returns Cây React hiển thị chú giải theo dữ liệu và trạng thái hiện tại.
 */
function TooltipProvider({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện chú giải và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị chú giải theo dữ liệu và trạng thái hiện tại.
 */
function Tooltip({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

/**
 * Hiển thị phần giao diện chú giải và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị chú giải theo dữ liệu và trạng thái hiện tại.
 */
function TooltipTrigger({ ...props }: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

/**
 * Hiển thị phần giao diện chú giải và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `sideOffset` = 4, `children`,
 * `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.sideOffset - Khoảng cách tới phần tử kích hoạt, tính bằng pixel. Mặc định `4`.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Cây React hiển thị chú giải theo dữ liệu và trạng thái hiện tại.
 */
function TooltipContent({
  className,
  sideOffset = 4,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          "bg-foreground text-background data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 z-50 inline-flex w-fit max-w-xs origin-(--radix-tooltip-content-transform-origin) items-center gap-1.5 rounded-md px-3 py-1.5 text-xs has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-sm",
          className,
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="fill-foreground" width={10} height={5} />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
