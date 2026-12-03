"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { useStoredPreference } from "@/shares/hooks/use-stored-preference";
import { toSafeImageSrc } from "@/shares/lib/safe-url";
import { SETTING_KEY } from "@/modules/system/constants/setting-key";
import { usePublicSettings } from "@/modules/system/hooks/use-public-settings";

import { useSubmitPublicFeedback } from "../../../hooks/use-submit-public-feedback";
import {
  createPublicFeedbackFormSchema,
  type PublicFeedbackFormValues,
} from "../../../schemas/page-feedback.schema";
import type { PageFeedbackTargetType } from "../../../types/page-feedback.types";

/**
 * Dữ liệu gồm `xRatio`, `yRatio`, dùng trong phần xử lý tương ứng của module.
 */
type StoredRatio = { xRatio: number; yRatio: number };
/**
 * Dữ liệu gồm `x`, `y`, dùng trong phần xử lý tương ứng của module.
 */
type Point = { x: number; y: number };

const POSITION_KEY = "feedback_widget_position";
const BUTTON_SIZE = 48;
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

/**
 * Kẹp tọa độ nút nổi trong giới hạn vùng hiển thị.
 *
 * @param x - Tọa độ ngang cần kẹp hoặc quy đổi.
 * @param y - Tọa độ dọc cần kẹp hoặc quy đổi.
 * @param vw - Chiều rộng vùng xem hoặc khung hiển thị.
 * @param vh - Chiều cao vùng xem hoặc khung hiển thị.
 * @returns Tọa độ pixel x/y được kẹp để nút phản hồi nằm trong viewport và khoảng lề cho phép.
 */
function clampPoint(x: number, y: number, vw: number, vh: number): Point {
  const maxX = Math.max(EDGE_MARGIN, vw - BUTTON_SIZE - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, vh - BUTTON_SIZE - EDGE_MARGIN);
  return {
    x: Math.min(maxX, Math.max(EDGE_MARGIN, Math.round(x))),
    y: Math.min(maxY, Math.max(EDGE_MARGIN, Math.round(y))),
  };
}

/**
 * Chuyển vị trí theo tỷ lệ thành tọa độ trong viewport hiện tại.
 *
 * @param ratio - Tỷ lệ khung hoặc vị trí theo tỷ lệ cần áp dụng.
 * @param vw - Chiều rộng vùng xem hoặc khung hiển thị.
 * @param vh - Chiều cao vùng xem hoặc khung hiển thị.
 * @returns Tọa độ pixel suy ra từ tỷ lệ đã lưu, được kẹp lại theo kích thước viewport hiện tại.
 */
function ratioToPoint(ratio: StoredRatio, vw: number, vh: number): Point {
  const maxX = Math.max(EDGE_MARGIN, vw - BUTTON_SIZE - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, vh - BUTTON_SIZE - EDGE_MARGIN);
  const usableW = Math.max(0, maxX - EDGE_MARGIN);
  const usableH = Math.max(0, maxY - EDGE_MARGIN);
  return clampPoint(
    EDGE_MARGIN + ratio.xRatio * usableW,
    EDGE_MARGIN + ratio.yRatio * usableH,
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
 * @returns Tỷ lệ xRatio/yRatio của vị trí nút trong vùng di chuyển, dùng để lưu qua các kích thước viewport.
 */
function pointToRatio(point: Point, vw: number, vh: number): StoredRatio {
  const maxX = Math.max(EDGE_MARGIN, vw - BUTTON_SIZE - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, vh - BUTTON_SIZE - EDGE_MARGIN);
  const usableW = Math.max(1, maxX - EDGE_MARGIN);
  const usableH = Math.max(1, maxY - EDGE_MARGIN);
  return {
    xRatio: Math.min(1, Math.max(0, (point.x - EDGE_MARGIN) / usableW)),
    yRatio: Math.min(1, Math.max(0, (point.y - EDGE_MARGIN) / usableH)),
  };
}

/**
 * Đưa nút nổi về cạnh viewport gần nhất sau thao tác kéo.
 *
 * @param point - Tọa độ hoặc điểm dữ liệu đang được xử lý.
 * @param vw - Chiều rộng vùng xem hoặc khung hiển thị.
 * @param vh - Chiều cao vùng xem hoặc khung hiển thị.
 * @returns Tọa độ pixel sau khi đưa nút về cạnh gần nhất trong vùng cho phép của viewport.
 */
function snapToNearestEdge(point: Point, vw: number, vh: number): Point {
  const clamped = clampPoint(point.x, point.y, vw, vh);
  const maxX = Math.max(EDGE_MARGIN, vw - BUTTON_SIZE - EDGE_MARGIN);
  return {
    x: clamped.x + BUTTON_SIZE / 2 < vw / 2 ? EDGE_MARGIN : maxX,
    y: clamped.y,
  };
}

/**
 * State cho nút nổi kéo-thả + popup góp ý ẩn danh trên Custom Page và ShortLink công khai.
 *
 * @param options - Ngữ cảnh trang hoặc link đang xem.
 * @param options.targetType - Giá trị loại đối tượng của phần giao diện hiện tại.
 * @param options.targetId - Khóa chính tài nguyên đích của thao tác.
 * @param options.slug - Slug công khai dùng để tra cứu tài nguyên.
 * @param options.targetTitle - Giá trị trang / Liên kết của phần giao diện hiện tại.
 * @returns State mở/đóng popup, vị trí kéo-thả, form RHF và handler gửi góp ý.
 */
export function usePublicFeedbackWidget({
  targetType,
  targetId,
  slug,
  targetTitle,
}: {
  targetType: PageFeedbackTargetType;
  targetId?: string;
  slug?: string;
  targetTitle?: string;
}) {
  const t = useTranslations("utilities.publicFeedback");
  const publicSettings = usePublicSettings();
  const rawAvatarUrl = publicSettings.data?.settings?.[SETTING_KEY.publicFeedbackAvatarUrl];
  const avatarUrl = toSafeImageSrc(typeof rawAvatarUrl === "string" ? rawAvatarUrl : undefined);
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [storedRatio, setStoredRatio] = useStoredPreference<StoredRatio>(
    POSITION_KEY,
    DEFAULT_RATIO,
    isStoredRatio,
  );
  const [dragPoint, setDragPoint] = useState<Point | null>(null);
  const [isDragging, setIsDragging] = useState(false);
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

  const viewportRaw = useSyncExternalStore(
    subscribeViewport,
    getViewportSnapshot,
    getServerViewportSnapshot,
  );
  const [vwRaw, vhRaw] = viewportRaw.split("x").map(Number);
  const vw = Number.isFinite(vwRaw) && vwRaw > 0 ? vwRaw : 1280;
  const vh = Number.isFinite(vhRaw) && vhRaw > 0 ? vhRaw : 800;

  const activePoint = dragPoint ?? snapToNearestEdge(ratioToPoint(storedRatio, vw, vh), vw, vh);

  const popupWidth = Math.min(420, Math.max(0, vw - EDGE_MARGIN * 2));
  const spaceAbove = activePoint.y - EDGE_MARGIN - POPUP_GAP;
  const spaceBelow = vh - (activePoint.y + BUTTON_SIZE) - POPUP_GAP - EDGE_MARGIN;
  const openAbove = spaceAbove >= spaceBelow;
  const openLeft = activePoint.x + BUTTON_SIZE / 2 >= vw / 2;

  const rawPopupLeft = openLeft ? activePoint.x + BUTTON_SIZE - popupWidth : activePoint.x;
  const popupLeft = Math.min(
    Math.max(EDGE_MARGIN, vw - popupWidth - EDGE_MARGIN),
    Math.max(EDGE_MARGIN, rawPopupLeft),
  );
  const maxPopupHeight = Math.min(560, Math.max(0, openAbove ? spaceAbove : spaceBelow));
  const popupTop = openAbove ? undefined : activePoint.y + BUTTON_SIZE + POPUP_GAP;
  const popupBottom = openAbove ? vh - activePoint.y + POPUP_GAP : undefined;

  const buttonStyle: CSSProperties = {
    left: activePoint.x,
    top: activePoint.y,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
  };

  const popupStyle: CSSProperties = {
    left: popupLeft,
    ...(popupTop !== undefined ? { top: popupTop } : { bottom: popupBottom }),
    width: popupWidth,
    maxHeight: maxPopupHeight,
  };

  const schema = useMemo(
    () =>
      createPublicFeedbackFormSchema({
        messageMin: t("validation.messageMin"),
        messageMax: t("validation.messageMax"),
        emailInvalid: t("validation.emailInvalid"),
      }),
    [t],
  );

  const mutation = useSubmitPublicFeedback();

  const form = useForm<PublicFeedbackFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      feedbackType: "BROKEN_LINK",
      message: "",
      senderName: "",
      senderEmail: "",
      website: "",
    },
  });

  const submit = form.handleSubmit(async (values) => {
    const currentUrl = typeof window !== "undefined" ? window.location.href : "https://toannx.com";
    try {
      await mutation.mutateAsync({
        targetType,
        targetId: targetId || undefined,
        slug: slug || undefined,
        targetUrl: currentUrl,
        targetTitle: targetTitle || undefined,
        feedbackType: values.feedbackType,
        message: values.message,
        senderName: values.senderName || undefined,
        senderEmail: values.senderEmail || undefined,
        website: values.website || undefined,
      });
    } catch {
      // Mutation đã hiển thị lỗi; giữ nguyên nội dung để người gửi thử lại.
      return;
    }
    setSubmitted(true);
    toast.success(t("submittedToast"));
    form.reset({
      feedbackType: "BROKEN_LINK",
      message: "",
      senderName: "",
      senderEmail: "",
      website: "",
    });
  });

  /**
   * Đồng bộ trạng thái mở và dọn dữ liệu tạm khi cần đóng.
   *
   * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
   */
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setSubmitted(false);
  };

  /**
   * Xử lý sự kiện `pointer-down` trong thao tác tương tác của góp ý.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  function onPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    suppressClickRef.current = false;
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
    setIsDragging(true);
    setDragPoint(clampPoint(meta.originX + dx, meta.originY + dy, vw, vh));
  }

  /**
   * Kết thúc thao tác kéo, chốt vị trí và giải phóng trạng thái con trỏ.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   * @param cancelled - Cờ hủy thao tác kéo, tránh áp dụng thay đổi chưa chốt. Mặc định `false`.
   */
  function finishDrag(event: ReactPointerEvent<HTMLButtonElement>, cancelled = false) {
    const meta = dragMetaRef.current;
    if (!meta || meta.pointerId !== event.pointerId) return;
    dragMetaRef.current = null;
    suppressClickRef.current = meta.moved || cancelled;
    if (typeof event.currentTarget.hasPointerCapture === "function") {
      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        /* bỏ qua lỗi release */
      }
    }
    if (meta.moved) {
      const dx = (cancelled ? meta.lastX : event.clientX) - meta.startX;
      const dy = (cancelled ? meta.lastY : event.clientY) - meta.startY;
      const snapped = snapToNearestEdge(
        clampPoint(meta.originX + dx, meta.originY + dy, vw, vh),
        vw,
        vh,
      );
      setStoredRatio(pointToRatio(snapped, vw, vh));
      setDragPoint(null);
      setIsDragging(false);
      return;
    }
    setDragPoint(null);
    setIsDragging(false);
  }

  /**
   * Xử lý thao tác bấm và chuyển tiếp các cập nhật cần thiết cho giao diện.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  function onClick(event: ReactMouseEvent<HTMLButtonElement>) {
    if (suppressClickRef.current && event.detail !== 0) {
      suppressClickRef.current = false;
      return;
    }
    suppressClickRef.current = false;
    handleOpenChange(!open);
  }

  return {
    avatarUrl,
    open,
    setOpen: handleOpenChange,
    submitted,
    setSubmitted,
    form,
    submit,
    isPending: mutation.isPending,
    isDragging,
    buttonStyle,
    popupStyle,
    onPointerDown,
    onClick,
    onPointerMove,
    /**
     * Kết thúc thao tác kéo và dọn trạng thái tương tác con trỏ.
     *
     * @param e - Sự kiện tương tác cần xử lý.
     */
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => finishDrag(e, false),
    /**
     * Xử lý sự kiện `pointer-cancel` trong thao tác tương tác của góp ý.
     *
     * @param e - Sự kiện tương tác cần xử lý.
     */
    onPointerCancel: (e: ReactPointerEvent<HTMLButtonElement>) => finishDrag(e, true),
    /**
     * Dọn thao tác kéo khi phần tử mất quyền theo dõi con trỏ.
     *
     * @param e - Sự kiện tương tác cần xử lý.
     */
    onLostPointerCapture: (e: ReactPointerEvent<HTMLButtonElement>) => finishDrag(e, true),
  };
}
