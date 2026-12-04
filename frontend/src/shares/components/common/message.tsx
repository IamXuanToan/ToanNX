"use client";

import type { ReactNode } from "react";

import { cn } from "cn";

/**
 * Các giá trị hợp lệ của `message`: `user`, `assistant`, `system`.
 */
export type MessageRole = "user" | "assistant" | "system";

/**
 * Khung một lượt tin nhắn chuẩn shadcn cho luồng hội thoại Chatbot AI.
 *
 * @param props - Vai trò người gửi, avatar, siêu dữ liệu và nội dung bong bóng tin nhắn.
 * @param props.role - Vai trò được chọn để hiển thị hoặc thao tác.
 * @param props.avatar - Giá trị ảnh đại diện của phần giao diện hiện tại.
 * @param props.meta - Nội dung metadata bổ sung hiển thị cùng phần tử.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Dòng tin nhắn căn trái (Trợ lý) hoặc căn phải (Người dùng).
 */
export function Message({
  role,
  avatar,
  meta,
  children,
  className,
}: {
  role: MessageRole;
  avatar?: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const isUser = role === "user";
  return (
    <div
      data-slot="message"
      data-role={role}
      className={cn("flex items-end gap-2.5", isUser ? "justify-end" : "justify-start", className)}
    >
      {!isUser && avatar ? <div className="shrink-0">{avatar}</div> : null}
      <div
        className={cn(
          "flex max-w-[82%] min-w-0 flex-col gap-1",
          isUser ? "items-end" : "items-start",
        )}
      >
        {children}
        {meta}
      </div>
      {isUser && avatar ? <div className="shrink-0">{avatar}</div> : null}
    </div>
  );
}
