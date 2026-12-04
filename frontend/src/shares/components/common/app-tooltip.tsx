"use client";

import type { ReactNode } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shares/components/ui/tooltip";

/**
 * Tooltip chuẩn shadcn dùng chung cho toàn hệ thống thay cho thuộc tính HTML `title=` gốc của trình duyệt.
 * Tự bọc `TooltipProvider` để hoạt động ổn định cả khi component được render độc lập trong test.
 *
 * @param props - Nội dung/trigger, vị trí/căn lề, độ trễ, cờ tắt hoặc ẩn nội dung và class bổ sung.
 * @param props.content - Nội dung giải thích; thiếu hoặc rỗng thì không tạo tooltip.
 * @param props.children - Phần tử trigger nhận props/ref của shadcn khi tooltip được bật.
 * @param props.side - Cạnh đặt nội dung, mặc định phía trên trigger. Mặc định `"top"`.
 * @param props.align - Căn nội dung theo trigger; mặc định giữa. Mặc định `"center"`.
 * @param props.delayDuration - Độ trễ hiện nội dung tính bằng ms, mặc định 150. Mặc định `150`.
 * @param props.disabled - Bỏ toàn bộ lớp tooltip và trả children trực tiếp. Mặc định `false`.
 * @param props.suppressContent - Ẩn nội dung nhưng giữ nguyên trigger, tránh mất pointer capture khi kéo thả. Mặc định `false`.
 * @param props.className - Class áp dụng lên TooltipContent.
 * @returns Tooltip chuẩn; giữ nguyên children khi tắt/không có nội dung và giữ trigger khi suppressContent.
 */
export function AppTooltip({
  content,
  children,
  side = "top",
  align = "center",
  delayDuration = 150,
  disabled = false,
  suppressContent = false,
  className,
}: {
  /** Nội dung giải thích; thiếu hoặc rỗng thì không tạo tooltip. */
  content?: ReactNode;
  /** Phần tử trigger nhận props/ref của shadcn khi tooltip được bật. */
  children: ReactNode;
  /** Cạnh đặt nội dung, mặc định phía trên trigger. */
  side?: "top" | "bottom" | "left" | "right";
  /** Căn nội dung theo trigger; mặc định giữa. */
  align?: "start" | "center" | "end";
  /** Độ trễ hiện nội dung tính bằng ms, mặc định 150. */
  delayDuration?: number;
  /** Bỏ toàn bộ lớp tooltip và trả children trực tiếp. */
  disabled?: boolean;
  /** Ẩn nội dung nhưng giữ nguyên trigger, tránh mất pointer capture khi kéo thả. */
  suppressContent?: boolean;
  /** Class áp dụng lên TooltipContent. */
  className?: string;
}) {
  if (disabled || content === undefined || content === null || content === "") {
    return <>{children}</>;
  }

  return (
    <TooltipProvider delayDuration={delayDuration}>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent side={side} align={align} className={className} hidden={suppressContent}>
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
