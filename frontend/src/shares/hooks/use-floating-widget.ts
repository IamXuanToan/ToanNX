"use client";

import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useStoredPreference } from "@/shares/hooks/use-stored-preference";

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
 * Các giá trị hợp lệ của widget nổi: `x`, `y`, `xy`.
 */
export type PopupResizeAxis = "x" | "y" | "xy";

/**
 * Kiểm kích thước popup từ storage trước khi phục hồi bố cục.
 *
 * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @returns True khi width/height là số hữu hạn dương; kích thước hiển thị sẽ được kẹp theo viewport.
 */
function isStoredPopupSize(value: unknown): value is PopupSize {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.width === "number" &&
    Number.isFinite(candidate.width) &&
    candidate.width > 0 &&
    typeof candidate.height === "number" &&
    Number.isFinite(candidate.height) &&
    candidate.height > 0
  );
}

const EDGE_MARGIN = 16;
const POPUP_GAP = 10;
const DRAG_THRESHOLD_PX = 5;
const DEFAULT_RATIO: StoredRatio = { xRatio: 1, yRatio: 1 };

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

/** Cấu hình hình học và khóa lưu độc lập cho từng widget. */
type FloatingWidgetOptions = {
  /** Khóa lưu tỷ lệ vị trí, độc lập giữa các widget. */
  positionKey: string;
  /** Khóa lưu cỡ popup đã chỉnh trên thiết bị. */
  popupSizeKey: string;
  /** Cạnh nút tròn tính bằng pixel. */
  buttonSize: number;
  /** Cỡ popup mặc định khi chưa lưu hoặc khi khôi phục. */
  popupDimensions: PopupSize;
  /** Cỡ tối thiểu; viewport nhỏ hơn thì ưu tiên nằm vừa màn hình. */
  minPopupDimensions: PopupSize;
  /** Khoảng tránh header, mặc định 16px. */
  topClearance?: number;
  /** Khoảng tránh thanh điều hướng mobile, mặc định 16px. */
  mobileBottomClearance?: number;
};

/**
 * Engine nút nổi: kéo và hít cạnh, mở popup theo khoảng trống, đổi cỡ và nhớ kích thước.
 *
 * @param options - Khóa storage, kích thước và khoảng tránh thanh điều hướng của widget.
 * @returns Vị trí, kích thước, trạng thái mở và các handler con trỏ/bàn phím dùng chung.
 */
export function useFloatingWidget(options: FloatingWidgetOptions) {
  const { positionKey, popupSizeKey, buttonSize, popupDimensions, minPopupDimensions } = options;
  const TOP_NAV_CLEARANCE = options.topClearance ?? EDGE_MARGIN;
  const MOBILE_BOTTOM_NAV_CLEARANCE = options.mobileBottomClearance ?? EDGE_MARGIN;
  const DEFAULT_POPUP_SIZE = popupDimensions;
  /**
   * Kẹp tọa độ nút nổi trong giới hạn vùng hiển thị.
   *
   * @param x - Tọa độ ngang cần kẹp hoặc quy đổi.
   * @param y - Tọa độ dọc cần kẹp hoặc quy đổi.
   * @param vw - Chiều rộng vùng xem hoặc khung hiển thị.
   * @param vh - Chiều cao vùng xem hoặc khung hiển thị.
   * @returns Tọa độ pixel x/y được kẹp theo viewport, kích thước nút và khoảng lề cho phép.
   */
  function clampPoint(x: number, y: number, vw: number, vh: number): Point {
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
   * @returns Tọa độ pixel của nút sau khi đưa về cạnh viewport gần nhất.
   */
  function snapToNearestEdge(point: Point, vw: number, vh: number): Point {
    const isMobile = vw < 768;
    const bottomPad = isMobile ? MOBILE_BOTTOM_NAV_CLEARANCE : EDGE_MARGIN;
    const minX = EDGE_MARGIN;
    const maxX = Math.max(EDGE_MARGIN, vw - buttonSize - EDGE_MARGIN);
    const minY = TOP_NAV_CLEARANCE;
    const maxY = Math.max(TOP_NAV_CLEARANCE, vh - buttonSize - bottomPad);

    const clamped = clampPoint(point.x, point.y, vw, vh);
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

  const [isOpen, setIsOpen] = useState(false);
  const [dragPoint, setDragPoint] = useState<Point | null>(null);
  const [resizeSize, setResizeSize] = useState<PopupSize | null>(null);
  const [storedRatio, setStoredRatio] = useStoredPreference<StoredRatio>(
    positionKey,
    DEFAULT_RATIO,
    isStoredRatio,
  );
  const [storedPopupSize, setStoredPopupSize] = useStoredPreference<PopupSize>(
    popupSizeKey,
    DEFAULT_POPUP_SIZE,
    isStoredPopupSize,
  );

  const suppressClickRef = useRef(false);
  const dragMetaRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
    lastX: number;
    lastY: number;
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

  useEffect(() => {
    if (!isOpen) return;
    /**
     * Xử lý sự kiện `key-down` trong thao tác tương tác của widget nổi.
     *
     * @param event - Sự kiện tương tác cần xử lý.
     */
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) setIsOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const basePoint = snapToNearestEdge(ratioToPoint(storedRatio, vw, vh, buttonSize), vw, vh);
  const activePoint = dragPoint ?? basePoint;

  const bottomPad = isMobile ? MOBILE_BOTTOM_NAV_CLEARANCE : EDGE_MARGIN;
  const maxPopupWidth = Math.max(0, vw - EDGE_MARGIN * 2);
  const activeDesiredWidth = resizeSize?.width ?? storedPopupSize.width;
  const popupWidth = Math.min(
    maxPopupWidth,
    Math.max(Math.min(minPopupDimensions.width, maxPopupWidth), activeDesiredWidth),
  );
  const spaceAbove = activePoint.y - TOP_NAV_CLEARANCE - POPUP_GAP;
  const spaceBelow = vh - (activePoint.y + buttonSize) - POPUP_GAP - bottomPad;
  const openAbove = spaceAbove >= spaceBelow;
  const openLeft = activePoint.x + buttonSize / 2 >= vw / 2;

  const canOpenSideways =
    !isMobile &&
    Math.max(spaceAbove, spaceBelow) < Math.min(popupDimensions.height, 440) &&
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
  const maxViewportHeight = Math.max(0, vh - TOP_NAV_CLEARANCE - bottomPad);
  const availableVertical = canOpenSideways
    ? maxViewportHeight
    : Math.min(
        maxViewportHeight,
        Math.max(Math.min(260, maxViewportHeight), openAbove ? spaceAbove : spaceBelow),
      );
  const activeDesiredHeight = resizeSize?.height ?? storedPopupSize.height;
  const minPopupHeight = Math.min(minPopupDimensions.height, availableVertical);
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
   * Xử lý sự kiện `pointer-down` trong thao tác tương tác của widget nổi.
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
      lastX: event.clientX,
      lastY: event.clientY,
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
    meta.lastX = event.clientX;
    meta.lastY = event.clientY;
    setDragPoint(clampPoint(meta.originX + dx, meta.originY + dy, vw, vh));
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
    suppressClickRef.current = true;
    if (typeof event.currentTarget.releasePointerCapture === "function") {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        /* Bỏ qua nếu chưa capture */
      }
    }
    if (meta.moved) {
      const dx = (cancelled ? meta.lastX : event.clientX) - meta.startX;
      const dy = (cancelled ? meta.lastY : event.clientY) - meta.startY;
      const landed = snapToNearestEdge(
        clampPoint(meta.originX + dx, meta.originY + dy, vw, vh),
        vw,
        vh,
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
   * Xử lý sự kiện `resize-pointer-down` trong thao tác tương tác của widget nổi.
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
      Math.min(maxPopupWidth, Math.max(minPopupDimensions.width, meta.originWidth + deltaW)),
    );
    const nextHeight = Math.round(
      Math.min(
        availableVertical,
        Math.max(
          Math.min(minPopupDimensions.height, availableVertical),
          meta.originHeight + deltaH,
        ),
      ),
    );
    return { width: nextWidth, height: nextHeight };
  }

  /**
   * Xử lý sự kiện `resize-pointer-move` trong thao tác tương tác của widget nổi.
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
   * Khôi phục kích thước popup cho widget nổi.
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
    isOpen,
    setIsOpen,
    isDragging: Boolean(dragPoint),
    isResizing: Boolean(resizeSize),
    isCustomSize,
    resetPopupSize,
    horizontalResizeEdge: (openLeft ? "left" : "right") as "left" | "right",
    verticalResizeEdge: (openAbove ? "top" : "bottom") as "top" | "bottom",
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
    /**
     * Mở bằng bàn phím hoặc click không có gesture; bỏ click tổng hợp sau kéo/thả.
     *
     * @param event - Click từ con trỏ hoặc bàn phím.
     */
    onClick: (event: ReactMouseEvent<HTMLButtonElement>) => {
      if (suppressClickRef.current && event.detail !== 0) {
        suppressClickRef.current = false;
        return;
      }
      suppressClickRef.current = false;
      setIsOpen((previous) => !previous);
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
     * Xử lý sự kiện `pointer-cancel` trong thao tác tương tác của widget nổi.
     *
     * @param event - Sự kiện tương tác cần xử lý.
     */
    onPointerCancel: (event: ReactPointerEvent<HTMLButtonElement>) => finishPointer(event, true),
    /**
     * Kết thúc gesture khi trình duyệt thu hồi pointer capture.
     *
     * @param event - Sự kiện mất capture của nút nổi.
     */
    onLostPointerCapture: (event: ReactPointerEvent<HTMLButtonElement>) =>
      finishPointer(event, true),
    onResizePointerDown,
    onResizePointerMove,
    /**
     * Xử lý sự kiện `resize-pointer-up` trong thao tác tương tác của widget nổi.
     *
     * @param event - Sự kiện tương tác cần xử lý.
     */
    onResizePointerUp: (event: ReactPointerEvent<HTMLElement>) => finishResizePointer(event, false),
    /**
     * Xử lý sự kiện `resize-pointer-cancel` trong thao tác tương tác của widget nổi.
     *
     * @param event - Sự kiện tương tác cần xử lý.
     */
    onResizePointerCancel: (event: ReactPointerEvent<HTMLElement>) =>
      finishResizePointer(event, true),
  };
}
