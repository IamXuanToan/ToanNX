"use client";

import * as React from "react";
import { cn } from "cn";
import { Label as LabelPrimitive } from "radix-ui";

/**
 * Hiển thị phần giao diện `label` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị `label` theo dữ liệu và trạng thái hiện tại.
 */
function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
