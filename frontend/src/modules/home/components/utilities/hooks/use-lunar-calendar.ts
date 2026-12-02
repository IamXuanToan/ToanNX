"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { HOME_QUERY_KEYS } from "../../../constants/query-keys";
import { buildLunarMonthGrid, getTodayVnIsoDate } from "../../../lib/vn-lunar-calendar";
import { lunarDayService } from "../../../services/lunar-day.service";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Kiểm tra chuỗi ngày `YYYY-MM-DD` có hợp lệ trong phạm vi 1900–2100 không.
 *
 * @param raw - Chuỗi ngày từ URL query param.
 * @returns Chuỗi ngày hợp lệ hoặc `null`.
 */
function parseValidDateParam(raw: string | null): string | null {
  if (!raw || !ISO_DATE_RE.test(raw)) return null;
  const [y, m, d] = raw.split("-").map(Number);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() + 1 !== m || check.getUTCDate() !== d) {
    return null;
  }
  return raw;
}

/**
 * Cập nhật query param `?date=YYYY-MM-DD` lên URL hiện tại bằng `window.history.replaceState`
 * để F5 hoặc chia sẻ link giữ nguyên ngày đang chọn.
 *
 * @param isoDate - Ngày dương lịch đang chọn (`YYYY-MM-DD`).
 */
function syncDateToUrl(isoDate: string): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (url.searchParams.get("date") === isoDate) return;
  url.searchParams.set("date", isoDate);
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

/**
 * Hook quản lý Lịch Âm Dương theo tháng ở Frontend (`0` request tới BE),
 * đồng bộ ngày đang chọn lên URL `?date=YYYY-MM-DD` và gọi API LIUGEMS cho ngày đang chọn.
 *
 * @returns Lưới tháng, ngày đang chọn, chi tiết API LIUGEMS và các hàm điều hướng.
 */
export function useLunarCalendar() {
  const todayIso = useMemo(() => getTodayVnIsoDate(), []);
  const [todayYear, todayMonth] = useMemo(() => {
    const [y, m] = todayIso.split("-").map(Number);
    return [y || 2026, m || 1];
  }, [todayIso]);

  const [viewYear, setViewYear] = useState<number>(todayYear);
  const [viewMonth, setViewMonth] = useState<number>(todayMonth);
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);

  // Khôi phục ngày từ `?date=YYYY-MM-DD` trên URL sau khi hydrate để tránh lệch SSR/CSR
  useEffect(() => {
    const paramDate = parseValidDateParam(new URLSearchParams(window.location.search).get("date"));
    if (!paramDate) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const [y, m] = paramDate.split("-").map(Number);
      setSelectedIso(paramDate);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const cells = useMemo(() => buildLunarMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const selectedCell = useMemo(
    () =>
      cells.find((c) => c.isoDate === selectedIso) ??
      cells.find((c) => c.isCurrentMonth) ??
      cells[0],
    [cells, selectedIso],
  );

  const dayQuery = useQuery({
    queryKey: HOME_QUERY_KEYS.lunarDay(selectedIso),
    /**
     * Tải chi tiết phong thủy và giờ hoàng đạo cho ngày đang chọn.
     *
     * @param options - Ngữ cảnh React Query chứa `signal` hủy request.
     * @param options.signal - AbortSignal từ React Query.
     * @returns Thông tin chi tiết ngày từ API LIUGEMS.
     */
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      lunarDayService.fetchDayDetail(selectedIso, signal),
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });

  /**
   * Chuyển nhanh lưới lịch sang năm và tháng chỉ định (giới hạn 1900–2100).
   *
   * @param year - Năm dương lịch.
   * @param month - Tháng dương lịch (1–12).
   */
  const setMonthYear = (year: number, month: number) => {
    setViewYear(Math.min(2100, Math.max(1900, year)));
    setViewMonth(Math.min(12, Math.max(1, month)));
  };

  /**
   * Lùi lưới lịch về tháng trước.
   */
  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => Math.max(1900, y - 1));
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  /**
   * Tiến lưới lịch sang tháng kế tiếp.
   */
  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => Math.min(2100, y + 1));
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  /**
   * Đưa lưới lịch và ngày đang chọn về hôm nay (UTC+7), đồng thời đồng bộ URL.
   */
  const goToday = () => {
    setViewYear(todayYear);
    setViewMonth(todayMonth);
    setSelectedIso(todayIso);
    syncDateToUrl(todayIso);
  };

  /**
   * Chọn một ngày trên lưới lịch và đồng bộ tham số `?date=YYYY-MM-DD` lên URL.
   *
   * @param isoDate - Ngày dương lịch định dạng `YYYY-MM-DD`.
   */
  const selectDate = (isoDate: string) => {
    setSelectedIso(isoDate);
    syncDateToUrl(isoDate);
    const [y, m] = isoDate.split("-").map(Number);
    if (y && m && (y !== viewYear || m !== viewMonth)) {
      setViewYear(y);
      setViewMonth(m);
    }
  };

  return {
    todayIso,
    viewYear,
    viewMonth,
    selectedIso,
    selectedCell,
    cells,
    dayDetail: dayQuery.data ?? null,
    isLoadingDetail: dayQuery.isLoading,
    setMonthYear,
    goPrevMonth,
    goNextMonth,
    goToday,
    selectDate,
  };
}
