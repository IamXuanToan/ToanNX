"use client";

import * as React from "react";
import { cn } from "cn";
import { Separator as SeparatorPrimitive } from "radix-ui";

/**
 * Hiển thị phần giao diện `separator` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `orientation` = "horizontal",
 * `decorative` = true, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.orientation - Either `vertical` or `horizontal`. Defaults to `horizontal`. Mặc định `"horizontal"`.
 * @param props.decorative - true khi dấu phân cách chỉ để trang trí và được bỏ khỏi cây accessibility. Mặc định true.
 * @returns Cây React hiển thị `separator` theo dữ liệu và trạng thái hiện tại.
 */
function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root>) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "bg-border shrink-0 data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
        className,
      )}
      {...props}
    />
  );
}

export { Separator };
