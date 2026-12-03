"use client";

import type { PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { useStoredPreference } from "@/shares/hooks/use-stored-preference";

import {
  ASSISTANT_LAUNCHER_SIZES,
  ASSISTANT_POPUP_DIMENSIONS,
  ASSISTANT_POPUP_MIN_DIMENSIONS,
  ASSISTANT_POPUP_SIZE_KEY,
  ASSISTANT_WIDGET_POSITION_KEY,
  type AssistantLauncherSize,
} from "../../../constants/defaults";
import { useAssistantBotProfile } from "../../../hooks/use-assistant-bot-profile";
import { ASSISTANT_PERMISSIONS } from "../../../permissions/assistant-permission";

/**
 * Dữ liệu gồm `xRatio`, `yRatio`, dùng trong phần xử lý tương ứng của module.
 */
type StoredRatio = { xRatio: number; yRatio: number };
/**
 * Dữ liệu gồm `x`, `y`, dùng trong phần xử lý tương ứng của module.
 */
type Point = { x: number; y: number };
/**
 * Dữ liệu gồm `width`, `height`, dùng trong phần xử lý tương ứng của module.
 */
type PopupSize = { width: number; height: number };
/**
 * Các giá trị hợp lệ của Trợ lý AI: `x`, `y`, `xy`.
 */
export type PopupResizeAxis = "x" | "y" | "xy";

const DEFAULT_POPUP_SIZE: PopupSize = {
  width: ASSISTANT_POPUP_DIMENSIONS.width,
  height: ASSISTANT_POPUP_DIMENSIONS.height,
};

/**
 * Kiểm kích thước popup từ storage trước khi phục hồi bố cục.
 *
 * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @returns `true` khi width/height là số hữu hạn không nhỏ hơn kích thước popup tối thiểu; ngược lại `false`.
 */
function isStoredPopupSize(value: unknown): value is PopupSize {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.width === "number" &&
    Number.isFinite(candidate.width) &&
    candidate.width >= ASSISTANT_POPUP_MIN_DIMENSIONS.width &&
    typeof candidate.height === "number" &&
    Number.isFinite(candidate.height) &&
    candidate.height >= ASSISTANT_POPUP_MIN_DIMENSIONS.height
  );
}

const EDGE_MARGIN = 16;
const TOP_NAV_CLEARANCE = 76;
const MOBILE_BOTTOM_NAV_CLEARANCE = 76;
const POPUP_GAP = 10;
const DRAG_THRESHOLD_PX = 5;
const DEFAULT_RATIO: StoredRatio = { xRatio: 1, yRatio: 1 };

/**
 * Chọn kích thước nút mở Trợ lý theo tùy chọn đã lưu và viewport.
 *
 * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @returns Mã kích thước sm, md hoặc lg phù hợp cấu hình nút và vùng hiển thị.
 */
function resolveLauncherSize(value: unknown): AssistantLauncherSize {
  return value === "sm" || value === "md" || value === "lg" ? value : "md";
}

/**
 * Kiểm tỷ lệ khung ảnh đọc từ storage có hợp lệ trước khi dùng.
 *
 * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @returns `true` khi object có xRatio/yRatio là số hữu hạn trong đoạn [0, 1]; ngược lại `false`.
 */
function isStoredRatio(value: unknown): value is StoredRatio {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.xRatio === "number" &&
    Number.isFinite(candidate.xRatio) &&
    candidate.xRatio >= 0 &&
    candidate.xRatio <= 1 &&
    typeof candidate.yRatio === "number" &&
    Number.isFinite(candidate.yRatio) &&
    candidate.yRatio >= 0 &&
    candidate.yRatio <= 1
  );
}

/**
 * Đăng ký theo dõi thay đổi viewport và trả hàm cleanup.
 *
 * @param notify - Hàm thông báo thay đổi để React đọc lại snapshot.
 * @returns Hàm cleanup gỡ listener theo dõi thay đổi viewport.
 */
function subscribeViewport(notify: () => void) {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
}

/**
 * Đọc kích thước viewport phía trình duyệt.
 *
 * @returns Kích thước viewport hiện tại dạng `widthxheight`, tính bằng pixel.
 */
function getViewportSnapshot() {
  return `${window.innerWidth}x${window.innerHeight}`;
}

/**
 * Cung cấp kích thước viewport dự phòng ổn định ở server.
 *
 * @returns Chuỗi `1280x800` ổn định làm snapshot viewport phía server.
 */
function getServerViewportSnapshot() {
  return "1280x800";
}

/**
 * Kẹp tọa độ nút nổi trong giới hạn vùng hiển thị.
 *
 * @param x - Tọa độ ngang cần kẹp hoặc quy đổi.
 * @param y - Tọa độ dọc cần kẹp hoặc quy đổi.
 * @param vw - Chiều rộng vùng xem hoặc khung hiển thị.
 * @param vh - Chiều cao vùng xem hoặc khung hiển thị.
 * @param buttonSize - Kích thước nút nổi cần tính khi kẹp vị trí trong viewport.
 * @returns Tọa độ pixel x/y được kẹp theo viewport, kích thước nút và khoảng lề cho phép.
 */
function clampPoint(x: number, y: number, vw: number, vh: number, buttonSize: number): Point {
  const isMobile = vw < 768;
  const bottomPad = isMobile ? MOBILE_BOTTOM_NAV_CLEARANCE : EDGE_MARGIN;
  const maxX = Math.max(EDGE_MARGIN, vw - buttonSize - EDGE_MARGIN);
  const maxY = Math.max(TOP_NAV_CLEARANCE, vh - buttonSize - bottomPad);
  return {
    x: Math.min(maxX, Math.max(EDGE_MARGIN, Math.round(x))),
    y: Math.min(maxY, Math.max(TOP_NAV_CLEARANCE, Math.round(y))),
  };
}

/**
 * Kéo thả xong luôn hít nút tròn sát vào cạnh gần nhất trong 4 cạnh màn hình (chừa header trên).
 *
 * @param point - Tọa độ hoặc điểm dữ liệu đang được xử lý.
 * @param vw - Chiều rộng vùng xem hoặc khung hiển thị.
 * @param vh - Chiều cao vùng xem hoặc khung hiển thị.
 * @param buttonSize - Kích thước nút nổi cần tính khi kẹp vị trí trong viewport.
 * @returns Tọa độ pixel của nút sau khi đưa về cạnh viewport gần nhất.
 */
function snapToNearestEdge(point: Point, vw: number, vh: number, buttonSize: number): Point {
  const isMobile = vw < 768;
  const bottomPad = isMobile ? MOBILE_BOTTOM_NAV_CLEARANCE : EDGE_MARGIN;
  const minX = EDGE_MARGIN;
  const maxX = Math.max(EDGE_MARGIN, vw - buttonSize - EDGE_MARGIN);
  const minY = TOP_NAV_CLEARANCE;
  const maxY = Math.max(TOP_NAV_CLEARANCE, vh - buttonSize - bottomPad);

  const clamped = clampPoint(point.x, point.y, vw, vh, buttonSize);
  const candidates: Array<{ dist: number; point: Point }> = [
    { dist: Math.abs(clamped.x - minX), point: { x: minX, y: clamped.y } },
    { dist: Math.abs(maxX - clamped.x), point: { x: maxX, y: clamped.y } },
    { dist: Math.abs(clamped.y - minY), point: { x: clamped.x, y: minY } },
    { dist: Math.abs(maxY - clamped.y), point: { x: clamped.x, y: maxY } },
  ];
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates[0]?.point ?? clamped;
}

/**
 * Chuyển vị trí theo tỷ lệ thành tọa độ trong viewport hiện tại.
 *
 * @param ratio - Tỷ lệ khung hoặc vị trí theo tỷ lệ cần áp dụng.
 * @param vw - Chiều rộng vùng xem hoặc khung hiển thị.
 * @param vh - Chiều cao vùng xem hoặc khung hiển thị.
 * @param buttonSize - Kích thước nút nổi cần tính khi kẹp vị trí trong viewport.
 * @returns Tọa độ pixel từ tỷ lệ đã lưu, được kẹp theo viewport và kích thước nút hiện tại.
 */
function ratioToPoint(ratio: StoredRatio, vw: number, vh: number, buttonSize: number): Point {
  const isMobile = vw < 768;
  const bottomPad = isMobile ? MOBILE_BOTTOM_NAV_CLEARANCE : EDGE_MARGIN;
  const usableW = Math.max(0, vw - buttonSize - EDGE_MARGIN * 2);
  const usableH = Math.max(0, vh - buttonSize - TOP_NAV_CLEARANCE - bottomPad);
  return clampPoint(
    EDGE_MARGIN + ratio.xRatio * usableW,
    TOP_NAV_CLEARANCE + ratio.yRatio * usableH,
    vw,
    vh,
    buttonSize,
  );
}

/**
 * Chuyển tọa độ nút nổi thành tỷ lệ để lưu giữa các kích thước màn hình.
 *
 * @param point - Tọa độ hoặc điểm dữ liệu đang được xử lý.
 * @param vw - Chiều rộng vùng xem hoặc khung hiển thị.
 * @param vh - Chiều cao vùng xem hoặc khung hiển thị.
 * @param buttonSize - Kích thước nút nổi cần tính khi kẹp vị trí trong viewport.
 * @returns Tỷ lệ xRatio/yRatio trong vùng nút có thể di chuyển, để lưu vị trí độc lập kích thước viewport.
 */
function pointToRatio(point: Point, vw: number, vh: number, buttonSize: number): StoredRatio {
  const isMobile = vw < 768;
  const bottomPad = isMobile ? MOBILE_BOTTOM_NAV_CLEARANCE : EDGE_MARGIN;
  const usableW = Math.max(1, vw - buttonSize - EDGE_MARGIN * 2);
  const usableH = Math.max(1, vh - buttonSize - TOP_NAV_CLEARANCE - bottomPad);
  return {
    xRatio: Math.min(1, Math.max(0, (point.x - EDGE_MARGIN) / usableW)),
    yRatio: Math.min(1, Math.max(0, (point.y - TOP_NAV_CLEARANCE) / usableH)),
  };
}

/**
 * Điều phối Widget Chatbot AI tròn kéo-thả kiểu Next.js DevTools toàn Client Portal:
 * - Bấm tròn để đóng/mở; kéo > 5px để di chuyển tự do và lưu tỷ lệ vị trí vào `localStorage`.
 * - Kích thước nút tròn (`sm` / `md` / `lg`) đồng bộ từ cấu hình Admin `assistant/bot-profile`.
 * - Tự động tính hướng bung popup (trên/dưới, trái/phải) hướng vào khoảng trống rộng nhất của màn hình.
 *
 * @returns Trạng thái hiển thị, kích cỡ nút tròn, tọa độ popup bung ra và bộ xử lý Pointer Events.
 */
export function useAssistantFloatingWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [dragPoint, setDragPoint] = useState<Point | null>(null);
  const [resizeSize, setResizeSize] = useState<PopupSize | null>(null);
  const [storedRatio, setStoredRatio] = useStoredPreference<StoredRatio>(
    ASSISTANT_WIDGET_POSITION_KEY,
    DEFAULT_RATIO,
    isStoredRatio,
  );
  const [storedPopupSize, setStoredPopupSize] = useStoredPreference<PopupSize>(
    ASSISTANT_POPUP_SIZE_KEY,
    DEFAULT_POPUP_SIZE,
    isStoredPopupSize,
  );

  const dragMetaRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const resizeMetaRef = useRef<{
    pointerId: number;
    axis: PopupResizeAxis;
    startX: number;
    startY: number;
    originWidth: number;
    originHeight: number;
    openLeft: boolean;
    openAbove: boolean;
  } | null>(null);

  const viewportRaw = useSyncExternalStore(
    subscribeViewport,
    getViewportSnapshot,
    getServerViewportSnapshot,
  );
  const [vwRaw, vhRaw] = viewportRaw.split("x").map(Number);
  const vw = Number.isFinite(vwRaw) && vwRaw > 0 ? vwRaw : 1280;
  const vh = Number.isFinite(vhRaw) && vhRaw > 0 ? vhRaw : 800;
  const isMobile = vw < 768;

  const { data: currentUser } = useCurrentUser();
  const canChat = usePermission(ASSISTANT_PERMISSIONS.chat);
  const isVisible = Boolean(currentUser) && canChat;

  const profileQuery = useAssistantBotProfile(isVisible);
  const profile = profileQuery.data;
  const launcherSize = resolveLauncherSize(profile?.launcherSize);
  const buttonSize = ASSISTANT_LAUNCHER_SIZES[launcherSize];

  useEffect(() => {
    if (!isOpen) return;
    /**
     * Xử lý sự kiện `key-down` trong thao tác tương tác của Trợ lý AI.
     *
     * @param event - Sự kiện tương tác cần xử lý.
     */
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const basePoint = snapToNearestEdge(
    ratioToPoint(storedRatio, vw, vh, buttonSize),
    vw,
    vh,
    buttonSize,
  );
  const activePoint = dragPoint ?? basePoint;

  const bottomPad = isMobile ? MOBILE_BOTTOM_NAV_CLEARANCE : EDGE_MARGIN;
  const maxPopupWidth = Math.max(ASSISTANT_POPUP_MIN_DIMENSIONS.width, vw - EDGE_MARGIN * 2);
  const activeDesiredWidth = resizeSize?.width ?? storedPopupSize.width;
  const popupWidth = Math.min(
    maxPopupWidth,
    Math.max(Math.min(ASSISTANT_POPUP_MIN_DIMENSIONS.width, maxPopupWidth), activeDesiredWidth),
  );
  const spaceAbove = activePoint.y - TOP_NAV_CLEARANCE - POPUP_GAP;
  const spaceBelow = vh - (activePoint.y + buttonSize) - POPUP_GAP - bottomPad;
  const openAbove = spaceAbove >= spaceBelow;
  const openLeft = activePoint.x + buttonSize / 2 >= vw / 2;

  const canOpenSideways =
    !isMobile &&
    Math.max(spaceAbove, spaceBelow) < Math.min(ASSISTANT_POPUP_DIMENSIONS.height, 440) &&
    vw - EDGE_MARGIN * 2 - buttonSize - POPUP_GAP >= popupWidth;

  const rawPopupLeft = canOpenSideways
    ? openLeft
      ? activePoint.x - POPUP_GAP - popupWidth
      : activePoint.x + buttonSize + POPUP_GAP
    : openLeft
      ? activePoint.x + buttonSize - popupWidth
      : activePoint.x;
  const popupLeft = Math.min(
    Math.max(EDGE_MARGIN, vw - popupWidth - EDGE_MARGIN),
    Math.max(EDGE_MARGIN, rawPopupLeft),
  );
  const maxViewportHeight = Math.max(260, vh - TOP_NAV_CLEARANCE - bottomPad);
  const availableVertical = canOpenSideways
    ? maxViewportHeight
    : Math.max(260, openAbove ? spaceAbove : spaceBelow);
  const activeDesiredHeight = resizeSize?.height ?? storedPopupSize.height;
  const minPopupHeight = Math.min(ASSISTANT_POPUP_MIN_DIMENSIONS.height, availableVertical);
  const popupHeight = Math.min(availableVertical, Math.max(minPopupHeight, activeDesiredHeight));
  const rawPopupTop = canOpenSideways
    ? Math.round(activePoint.y + buttonSize / 2 - popupHeight / 2)
    : openAbove
      ? activePoint.y - POPUP_GAP - popupHeight
      : activePoint.y + buttonSize + POPUP_GAP;
  const popupTop = Math.min(
    Math.max(TOP_NAV_CLEARANCE, vh - bottomPad - popupHeight),
    Math.max(TOP_NAV_CLEARANCE, rawPopupTop),
  );

  /**
   * Xử lý sự kiện `pointer-down` trong thao tác tương tác của Trợ lý AI.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  function onPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (typeof event.currentTarget.setPointerCapture === "function") {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* jsdom hoặc trình duyệt không hỗ trợ capture */
      }
    }
    dragMetaRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: activePoint.x,
      originY: activePoint.y,
      moved: false,
    };
  }

  /**
   * Cập nhật vị trí hoặc kích thước khi con trỏ đang di chuyển.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  function onPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const meta = dragMetaRef.current;
    if (!meta || meta.pointerId !== event.pointerId) return;
    const dx = event.clientX - meta.startX;
    const dy = event.clientY - meta.startY;
    if (!meta.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    meta.moved = true;
    setDragPoint(clampPoint(meta.originX + dx, meta.originY + dy, vw, vh, buttonSize));
  }

  /**
   * Chốt vị trí nút nổi và dọn pointer capture sau khi kéo.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   * @param cancelled - Cờ hủy thao tác kéo, tránh áp dụng thay đổi chưa chốt. Mặc định `false`.
   */
  function finishPointer(event: ReactPointerEvent<HTMLButtonElement>, cancelled = false) {
    const meta = dragMetaRef.current;
    if (!meta || meta.pointerId !== event.pointerId) return;
    dragMetaRef.current = null;
    if (typeof event.currentTarget.releasePointerCapture === "function") {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        /* Bỏ qua nếu chưa capture */
      }
    }
    if (meta.moved && !cancelled) {
      const dx = event.clientX - meta.startX;
      const dy = event.clientY - meta.startY;
      const landed = snapToNearestEdge(
        clampPoint(meta.originX + dx, meta.originY + dy, vw, vh, buttonSize),
        vw,
        vh,
        buttonSize,
      );
      setStoredRatio(pointToRatio(landed, vw, vh, buttonSize));
      setDragPoint(null);
      return;
    }
    setDragPoint(null);
    if (!cancelled) {
      setIsOpen((prev) => !prev);
    }
  }

  /**
   * Xử lý sự kiện `resize-pointer-down` trong thao tác tương tác của Trợ lý AI.
   *
   * @param axis - Trục hoặc cạnh cho phép thay đổi kích thước.
   * @param event - Sự kiện tương tác cần xử lý.
   */
  function onResizePointerDown(axis: PopupResizeAxis, event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.currentTarget.setPointerCapture === "function") {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* jsdom hoặc trình duyệt không hỗ trợ capture */
      }
    }
    resizeMetaRef.current = {
      pointerId: event.pointerId,
      axis,
      startX: event.clientX,
      startY: event.clientY,
      originWidth: popupWidth,
      originHeight: popupHeight,
      openLeft,
      openAbove,
    };
    setResizeSize({ width: popupWidth, height: popupHeight });
  }

  /**
   * Tính kích thước popup mới theo điểm kéo và giới hạn viewport.
   *
   * @param clientX - Tọa độ ngang của con trỏ trong viewport.
   * @param clientY - Tọa độ dọc của con trỏ trong viewport.
   * @returns PopupSize mới sau khi kẹp giới hạn viewport, hoặc null khi chưa thể tính kích thước.
   */
  function computeResizedSize(clientX: number, clientY: number): PopupSize | null {
    const meta = resizeMetaRef.current;
    if (!meta) return null;
    const dx = clientX - meta.startX;
    const dy = clientY - meta.startY;
    const deltaW = meta.axis === "y" ? 0 : meta.openLeft ? -dx : dx;
    const deltaH = meta.axis === "x" ? 0 : meta.openAbove ? -dy : dy;
    const nextWidth = Math.round(
      Math.min(
        maxPopupWidth,
        Math.max(ASSISTANT_POPUP_MIN_DIMENSIONS.width, meta.originWidth + deltaW),
      ),
    );
    const nextHeight = Math.round(
      Math.min(
        availableVertical,
        Math.max(
          Math.min(ASSISTANT_POPUP_MIN_DIMENSIONS.height, availableVertical),
          meta.originHeight + deltaH,
        ),
      ),
    );
    return { width: nextWidth, height: nextHeight };
  }

  /**
   * Xử lý sự kiện `resize-pointer-move` trong thao tác tương tác của Trợ lý AI.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  function onResizePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const meta = resizeMetaRef.current;
    if (!meta || meta.pointerId !== event.pointerId) return;
    const next = computeResizedSize(event.clientX, event.clientY);
    if (next) setResizeSize(next);
  }

  /**
   * Chốt kích thước popup và dọn trạng thái sau khi kéo cạnh.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   * @param cancelled - Cờ hủy thao tác kéo, tránh áp dụng thay đổi chưa chốt. Mặc định `false`.
   */
  function finishResizePointer(event: ReactPointerEvent<HTMLElement>, cancelled = false) {
    const meta = resizeMetaRef.current;
    if (!meta || meta.pointerId !== event.pointerId) return;
    const finalSize = !cancelled ? computeResizedSize(event.clientX, event.clientY) : null;
    resizeMetaRef.current = null;
    if (typeof event.currentTarget.releasePointerCapture === "function") {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        /* Bỏ qua nếu chưa capture */
      }
    }
    if (finalSize) {
      setStoredPopupSize(finalSize);
    }
    setResizeSize(null);
  }

  /**
   * Khôi phục kích thước popup cho Trợ lý AI.
   */
  function resetPopupSize() {
    setResizeSize(null);
    setStoredPopupSize(DEFAULT_POPUP_SIZE);
  }

  const activeSize = resizeSize ?? storedPopupSize;
  const isCustomSize =
    activeSize.width !== DEFAULT_POPUP_SIZE.width ||
    activeSize.height !== DEFAULT_POPUP_SIZE.height;

  return {
    isVisible,
    isOpen,
    setIsOpen,
    isDragging: Boolean(dragPoint),
    isResizing: Boolean(resizeSize),
    isCustomSize,
    resetPopupSize,
    horizontalResizeEdge: (openLeft ? "left" : "right") as "left" | "right",
    verticalResizeEdge: (openAbove ? "top" : "bottom") as "top" | "bottom",
    canChat,
    launcherSize,
    assistantName: profile?.name?.trim() || "",
    assistantAvatarUrl: profile?.avatar?.url ?? null,
    placement: `${openAbove ? "top" : "bottom"}-${openLeft ? "left" : "right"}`,
    buttonStyle: {
      left: activePoint.x,
      top: activePoint.y,
      width: buttonSize,
      height: buttonSize,
      touchAction: "none" as const,
    },
    popupStyle: {
      left: popupLeft,
      top: popupTop,
      width: popupWidth,
      height: popupHeight,
    },
    onPointerDown,
    onPointerMove,
    /**
     * Kết thúc thao tác kéo và dọn trạng thái tương tác con trỏ.
     *
     * @param event - Sự kiện tương tác cần xử lý.
     */
    onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => finishPointer(event, false),
    /**
     * Xử lý sự kiện `pointer-cancel` trong thao tác tương tác của Trợ lý AI.
     *
     * @param event - Sự kiện tương tác cần xử lý.
     */
    onPointerCancel: (event: ReactPointerEvent<HTMLButtonElement>) => finishPointer(event, true),
    onResizePointerDown,
    onResizePointerMove,
    /**
     * Xử lý sự kiện `resize-pointer-up` trong thao tác tương tác của Trợ lý AI.
     *
     * @param event - Sự kiện tương tác cần xử lý.
     */
    onResizePointerUp: (event: ReactPointerEvent<HTMLElement>) => finishResizePointer(event, false),
    /**
     * Xử lý sự kiện `resize-pointer-cancel` trong thao tác tương tác của Trợ lý AI.
     *
     * @param event - Sự kiện tương tác cần xử lý.
     */
    onResizePointerCancel: (event: ReactPointerEvent<HTMLElement>) =>
      finishResizePointer(event, true),
  };
}
