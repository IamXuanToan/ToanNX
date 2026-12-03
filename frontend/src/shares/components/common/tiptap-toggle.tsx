"use client";

import type { ReactNode } from "react";

import { cn } from "cn";
import { Button } from "@/shares/components/ui/button";

import { AppTooltip } from "./app-tooltip";

/**
 * Hợp đồng dữ liệu và callback cấu hình cho `tiptap-toggle`.
 */
type TiptapToggleProps = {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
};

/**
 * Nút bật/tắt định dạng nhỏ gọn trên thanh công cụ `TiptapToolbar`.
 *
 * @param props - Dữ liệu và callback của component, gồm `label`, `active`, `disabled`, `onClick`,
 * `children`.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.active - Cờ cho biết phần tử đang hoạt động hoặc được chọn.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.onClick - Callback: xử lý thao tác bấm và chuyển tiếp các cập nhật cần thiết cho giao diện.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Cây React hiển thị `tiptap-toggle` theo dữ liệu và trạng thái hiện tại.
 */
export function TiptapToggle({ label, active, disabled, onClick, children }: TiptapToggleProps) {
  return (
    <AppTooltip content={label}>
      <span className="inline-flex">
        <Button
          type="button"
          size="icon-sm"
          variant={active ? "secondary" : "ghost"}
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onClick={onClick}
          className={cn(
            "rounded-lg transition-colors [&_svg]:size-4",
            active && "bg-primary/12 text-primary ring-primary/25 hover:bg-primary/18 ring-1",
          )}
        >
          {children}
        </Button>
      </span>
    </AppTooltip>
  );
}
