import * as React from "react";
import { cn } from "cn";

/**
 * Hiển thị phần giao diện `input` và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `type`, `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.type - Loại phần tử hoặc thao tác cần xử lý.
 * @returns Cây React hiển thị `input` theo dữ liệu và trạng thái hiện tại.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-input file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 disabled:bg-input/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 bg-card h-10 w-full min-w-0 rounded-xl border px-3 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
