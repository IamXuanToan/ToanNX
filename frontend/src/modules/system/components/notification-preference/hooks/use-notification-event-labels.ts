"use client";

import { useTranslations } from "next-intl";

import type { NotificationEvent } from "../../../types/notification.types";

/**
 * Dịch metadata sự kiện theo module/mã; giữ nhãn server cho mã chưa có bản dịch.
 *
 * @param event - Metadata registry, mã bắt đầu bằng namespace module.
 * @returns Tên và mô tả đã dịch, dùng chung cho nội dung và nhãn truy cập.
 */
export function useNotificationEventLabels(event: NotificationEvent) {
  const t = useTranslations();
  const prefix = `${event.module}.`;
  const code = event.code.startsWith(prefix) ? event.code.slice(prefix.length) : "";
  const base = `${event.module}.notificationEvents.${code}`;
  const nameKey = `${base}.name` as never;
  const descriptionKey = `${base}.description` as never;
  return {
    name: code && t.has(nameKey) ? t(nameKey) : event.name,
    description: code && t.has(descriptionKey) ? t(descriptionKey) : event.description,
  };
}
