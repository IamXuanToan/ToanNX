"use client";

import { cn } from "cn";
import type { useFloatingWidget } from "@/shares/hooks/use-floating-widget";

/** Các phần của engine cần dùng khi kéo cạnh hoặc góc popup. */
type WidgetResizeState = Pick<
  ReturnType<typeof useFloatingWidget>,
  | "horizontalResizeEdge"
  | "verticalResizeEdge"
  | "onResizePointerDown"
  | "onResizePointerMove"
  | "onResizePointerUp"
  | "onResizePointerCancel"
>;

/**
 * Ba vùng kéo đổi cỡ popup, dùng chung cho chatbot và góp ý trên desktop.
 *
 * @param props - Engine đổi cỡ và tiền tố định danh phục vụ kiểm thử.
 * @param props.widget - Trạng thái cạnh mở và handler của engine.
 * @param props.testIdPrefix - Tiền tố riêng của widget để định vị các vùng kéo.
 * @returns Các vùng tương tác nằm sát cạnh ngoài của popup.
 */
export function FloatingWidgetResizeHandles({
  widget,
  testIdPrefix,
}: {
  widget: WidgetResizeState;
  testIdPrefix: string;
}) {
  const sameDirection =
    widget.horizontalResizeEdge === "left"
      ? widget.verticalResizeEdge === "top"
      : widget.verticalResizeEdge === "bottom";
  return (
    <>
      <div
        aria-hidden
        data-testid={`${testIdPrefix}-resize-horizontal`}
        onPointerDown={(event) => widget.onResizePointerDown("x", event)}
        onPointerMove={widget.onResizePointerMove}
        onPointerUp={widget.onResizePointerUp}
        onPointerCancel={widget.onResizePointerCancel}
        className={cn(
          "hover:bg-primary/40 absolute inset-y-3 z-20 hidden w-1.5 cursor-ew-resize touch-none transition-colors md:block",
          widget.horizontalResizeEdge === "left" ? "left-0" : "right-0",
        )}
      />
      <div
        aria-hidden
        data-testid={`${testIdPrefix}-resize-vertical`}
        onPointerDown={(event) => widget.onResizePointerDown("y", event)}
        onPointerMove={widget.onResizePointerMove}
        onPointerUp={widget.onResizePointerUp}
        onPointerCancel={widget.onResizePointerCancel}
        className={cn(
          "hover:bg-primary/40 absolute inset-x-3 z-20 hidden h-1.5 cursor-ns-resize touch-none transition-colors md:block",
          widget.verticalResizeEdge === "top" ? "top-0" : "bottom-0",
        )}
      />
      <div
        aria-hidden
        data-testid={`${testIdPrefix}-resize-corner`}
        onPointerDown={(event) => widget.onResizePointerDown("xy", event)}
        onPointerMove={widget.onResizePointerMove}
        onPointerUp={widget.onResizePointerUp}
        onPointerCancel={widget.onResizePointerCancel}
        className={cn(
          "hover:bg-primary/60 absolute z-30 hidden size-3.5 touch-none rounded-sm transition-colors md:block",
          widget.verticalResizeEdge === "top" ? "top-0" : "bottom-0",
          widget.horizontalResizeEdge === "left" ? "left-0" : "right-0",
          sameDirection ? "cursor-nwse-resize" : "cursor-nesw-resize",
        )}
      />
    </>
  );
}
