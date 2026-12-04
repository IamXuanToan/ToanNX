"use client";

import { getSyncedNow } from "@/shares/lib/server-time";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

import { getPushToken, isPushSupported } from "@/shares/lib/firebase-messaging";
import { isCancelledError } from "@/shares/lib/api/api-error";

import {
  PUSH_DEVICE_SYNC_STORAGE_KEY,
  PUSH_DEVICE_SYNC_TTL_MS,
} from "../../../constants/notification-polling";
import { authKeys } from "../../../constants/query-keys";
import { useCurrentUser } from "../../../hooks/use-current-user";
import { useRegisterPushDevice } from "../../../hooks/use-register-push-device";
import type { CurrentUser } from "../../../types/auth.types";

/**
 * Băm dấu vết đồng bộ để không lưu token FCM thô trong localStorage; đây không phải hàm ký/xác thực.
 *
 * @param raw - Token và nhãn thiết bị cần so khớp.
 * @returns Dấu vết FNV-1a dạng hex.
 */
function digestSyncPayload(raw: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Kiểm mốc đồng bộ của đúng chủ tài khoản, không dùng mốc tương lai khi đồng hồ đổi.
 *
 * @param fingerprint - Dấu vết token/nhãn, không phải token thô.
 * @param ownerId - Chủ phiên hiện tại; tài khoản khác luôn cần đăng ký lại.
 * @returns True khi cùng chủ, cùng dấu vết và còn trong TTL.
 */
function wasRecentlySynced(fingerprint: string, ownerId: string): boolean {
  try {
    const raw = localStorage.getItem(PUSH_DEVICE_SYNC_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as {
      ownerId?: unknown;
      fp?: unknown;
      syncedAt?: unknown;
    } | null;
    const age =
      parsed && typeof parsed.syncedAt === "number"
        ? getSyncedNow().getTime() - parsed.syncedAt
        : NaN;
    return (
      parsed?.ownerId === ownerId &&
      parsed.fp === fingerprint &&
      age >= 0 &&
      age < PUSH_DEVICE_SYNC_TTL_MS
    );
  } catch {
    return false;
  }
}

/**
 * Ghi mốc sau khi API thành công và chủ cache vẫn khớp, không lưu token thô.
 *
 * @param fingerprint - Dấu vết token/nhãn thiết bị.
 * @param ownerId - Chủ tài khoản của lần đồng bộ thành công.
 */
function rememberSynced(fingerprint: string, ownerId: string): void {
  try {
    localStorage.setItem(
      PUSH_DEVICE_SYNC_STORAGE_KEY,
      JSON.stringify({ ownerId, fp: fingerprint, syncedAt: getSyncedNow().getTime() }),
    );
  } catch {
    // Bỏ qua nếu bộ nhớ trình duyệt bị khóa.
  }
}

/**
 * Dựng nhãn thiết bị gọn từ user agent, không lưu chuỗi user agent đầy đủ vào localStorage.
 *
 * @param fallbackBrowser - Nhãn trình duyệt đã dịch khi không nhận diện được.
 * @returns Tên trình duyệt và hệ điều hành nếu có.
 */
function deviceLabel(fallbackBrowser: string): string {
  const agent = navigator.userAgent;
  const browser = /Edg\//.test(agent)
    ? "Edge"
    : /Chrome\//.test(agent)
      ? "Chrome"
      : /Firefox\//.test(agent)
        ? "Firefox"
        : /Safari\//.test(agent)
          ? "Safari"
          : fallbackBrowser;
  const system = /Windows/.test(agent)
    ? "Windows"
    : /Android/.test(agent)
      ? "Android"
      : /iPhone|iPad/.test(agent)
        ? "iOS"
        : /Mac OS/.test(agent)
          ? "macOS"
          : /Linux/.test(agent)
            ? "Linux"
            : "";
  return system ? `${browser} · ${system}` : browser;
}

/**
 * Bật thông báo trình duyệt: chỉ hỏi quyền khi người dùng bấm (không tự hỏi lúc tải trang); đã cấp quyền thì
 * lấy lại token khi mở app và gửi BE nếu đúng chủ/token chưa đồng bộ trong 24 giờ.
 *
 * @param enabled - Có quyền đăng ký thiết bị.
 * @returns Trạng thái và hàm bật.
 */
export function usePushRegistration(enabled: boolean) {
  const t = useTranslations("system.notifications.push");
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const ownerId = currentUser?.user.id;
  const { mutateAsync: registerDevice } = useRegisterPushDevice();
  const supported = typeof window !== "undefined" && isPushSupported();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    supported ? Notification.permission : "unsupported",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [previousContext, setPreviousContext] = useState({ ownerId, supported, enabled });
  // Danh tính/quyền được tải muộn hoặc vừa đổi: không giữ lỗi/permission của ngữ cảnh cũ.
  if (
    previousContext.ownerId !== ownerId ||
    previousContext.supported !== supported ||
    previousContext.enabled !== enabled
  ) {
    setPreviousContext({ ownerId, supported, enabled });
    setPermission(supported ? Notification.permission : "unsupported");
    setError(null);
    setBusy(false);
  }
  const inFlightRef = useRef(new Map<string, Promise<void>>());

  /**
   * Đồng bộ thiết bị qua hook module; không ghi mốc/cache nếu tài khoản đã đổi khi lấy token.
   *
   * @param options - Force bỏ mốc dedup khi người dùng bấm thử lại/bật thủ công.
   * @returns Promise của lần đồng bộ cùng chủ đang chạy hoặc lần mới; lỗi truyền cho caller hiển thị.
   */
  const register = useCallback(
    ({ force = false }: { force?: boolean } = {}) => {
      if (!enabled || !ownerId) return Promise.resolve();
      const existing = inFlightRef.current.get(ownerId);
      if (existing) return existing;
      const pending = (async () => {
        try {
          const token = await getPushToken();
          if (!token) return;
          if (queryClient.getQueryData<CurrentUser>(authKeys.me())?.user.id !== ownerId) return;
          const label = deviceLabel(t("browserFallback"));
          const fingerprint = digestSyncPayload(`${token}:${label}`);
          if (!force && wasRecentlySynced(fingerprint, ownerId)) return;

          await registerDevice({ ownerId, fcmToken: token, deviceLabel: label });
          if (queryClient.getQueryData<CurrentUser>(authKeys.me())?.user.id === ownerId) {
            rememberSynced(fingerprint, ownerId);
            setError(null);
          }
        } finally {
          inFlightRef.current.delete(ownerId);
        }
      })();
      inFlightRef.current.set(ownerId, pending);
      return pending;
    },
    [enabled, ownerId, queryClient, registerDevice, t],
  );
  useEffect(() => {
    let active = true;
    if (enabled && supported && Notification.permission === "granted") {
      void register({ force: false }).catch((failure: unknown) => {
        if (active && !isCancelledError(failure)) setError(failure);
      });
    }
    return () => {
      active = false;
    };
  }, [enabled, supported, register]);
  return {
    supported,
    permission,
    busy,
    error,
    /** Bật hoặc thử đồng bộ lại; lỗi hiện ở thẻ và không để rejection thoát từ sự kiện click. */
    enable: async () => {
      if (!supported || !enabled) return;
      setBusy(true);
      setError(null);
      try {
        const result = await Notification.requestPermission();
        setPermission(result);
        if (result === "granted") await register({ force: true });
      } catch (failure) {
        if (
          queryClient.getQueryData<CurrentUser>(authKeys.me())?.user.id === ownerId &&
          !isCancelledError(failure)
        )
          setError(failure);
      } finally {
        if (queryClient.getQueryData<CurrentUser>(authKeys.me())?.user.id === ownerId)
          setBusy(false);
      }
    },
  };
}
