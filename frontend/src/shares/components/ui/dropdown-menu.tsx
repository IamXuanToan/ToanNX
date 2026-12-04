"use client";

import * as React from "react";
import { cn } from "cn";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenu({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuPortal({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>) {
  return <DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />;
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuTrigger({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  return <DropdownMenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `align` = "start", `sideOffset` = 4,
 * `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.align - Cách căn chỉnh nội dung hoặc cột bảng. Mặc định `"start"`.
 * @param props.sideOffset - Khoảng cách tới phần tử kích hoạt, tính bằng pixel. Mặc định `4`.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuContent({
  className,
  align = "start",
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        align={align}
        className={cn(
          "bg-popover text-popover-foreground ring-foreground/10 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 z-50 max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-lg p-1 shadow-md ring-1 duration-100 data-[state=closed]:overflow-hidden",
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuGroup({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) {
  return <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `inset`, `variant` = "default",
 * `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.inset - Cờ chừa lề đầu để căn thẳng với các mục có icon.
 * @param props.variant - Biến thể giao diện trong tập giá trị mà primitive hoặc component hỗ trợ. Mặc định `"default"`.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  inset?: boolean;
  variant?: "default" | "destructive";
}) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "group/dropdown-menu-item focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-[variant=destructive]:*:[svg]:text-destructive relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:pl-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `children`, `checked`, `inset`,
 * `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.checked - Trạng thái chọn hoặc bật mới của control.
 * @param props.inset - Cờ chừa lề đầu để căn thẳng với các mục có icon.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem> & {
  inset?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={cn(
        "focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:pl-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <DropdownMenuPrimitive.ItemIndicator>
          <CheckIcon />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuRadioGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return <DropdownMenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />;
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `children`, `inset`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.inset - Cờ chừa lề đầu để căn thẳng với các mục có icon.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem> & {
  inset?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={cn(
        "focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:pl-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <DropdownMenuPrimitive.ItemIndicator>
          <CheckIcon />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  );
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `inset`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.inset - Cờ chừa lề đầu để căn thẳng với các mục có icon.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Label> & {
  inset?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn(
        "text-muted-foreground px-1.5 py-1 text-xs font-medium data-inset:pl-7",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("bg-border -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground ml-auto text-xs tracking-widest",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `props`.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuSub({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) {
  return <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />;
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `inset`, `children`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.inset - Cờ chừa lề đầu để căn thẳng với các mục có icon.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & {
  inset?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.SubTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        "focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none data-inset:pl-7 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto" />
    </DropdownMenuPrimitive.SubTrigger>
  );
}

/**
 * Hiển thị phần giao diện menu điều hướng và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị menu điều hướng theo dữ liệu và trạng thái hiện tại.
 */
function DropdownMenuSubContent({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
  return (
    <DropdownMenuPrimitive.SubContent
      data-slot="dropdown-menu-sub-content"
      className={cn(
        "bg-popover text-popover-foreground ring-foreground/10 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 z-50 min-w-[96px] origin-(--radix-dropdown-menu-content-transform-origin) overflow-hidden rounded-lg p-1 shadow-lg ring-1 duration-100",
        className,
      )}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
};
