"use client";

import * as React from "react";
import { cn } from "cn";

/**
 * Hiển thị bảng bảng dữ liệu với các cột và thao tác được cấu hình.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị bảng dữ liệu theo dữ liệu và trạng thái hiện tại.
 */
function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  );
}

/**
 * Hiển thị phần giao diện bảng dữ liệu và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị bảng dữ liệu theo dữ liệu và trạng thái hiện tại.
 */
function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead data-slot="table-header" className={cn("[&_tr]:border-b", className)} {...props} />;
}

/**
 * Hiển thị phần giao diện bảng dữ liệu và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị bảng dữ liệu theo dữ liệu và trạng thái hiện tại.
 */
function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện bảng dữ liệu và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị bảng dữ liệu theo dữ liệu và trạng thái hiện tại.
 */
function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn("bg-muted/50 border-t font-medium [&>tr]:last:border-b-0", className)}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện bảng dữ liệu và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị bảng dữ liệu theo dữ liệu và trạng thái hiện tại.
 */
function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "hover:bg-surface-hover has-aria-expanded:bg-surface-hover data-[state=selected]:bg-muted border-b transition-colors",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện bảng dữ liệu và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị bảng dữ liệu theo dữ liệu và trạng thái hiện tại.
 */
function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "text-muted-foreground h-10 px-4 text-left align-middle text-xs font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện bảng dữ liệu và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị bảng dữ liệu theo dữ liệu và trạng thái hiện tại.
 */
function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "px-4 py-3 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện bảng dữ liệu và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị bảng dữ liệu theo dữ liệu và trạng thái hiện tại.
 */
function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("text-muted-foreground mt-4 text-sm", className)}
      {...props}
    />
  );
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
