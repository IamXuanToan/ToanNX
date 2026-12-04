"use client";

import { getSystemCalendarDate, parseSystemDateTime } from "@/shares/lib/system-date";
import { formatIsoDate } from "@/shares/lib/date-time-input";
import { getSyncedNow } from "@/shares/lib/server-time";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { DONATION_PERMISSIONS } from "@/modules/utilities/permissions/donation-permission";
import { useDonationStats } from "@/modules/utilities/hooks/use-donation-stats";

/**
 * Khoảng ngày lưu trong URL và owner luôn khóa vào tài khoản Portal hiện tại.
 *
 * @returns Trạng thái và các thao tác giao dịch quyên góp, gồm `userId`, `canUpdate`, `dateRange`,
 * `setDateRange`, `customFrom`, `customTo`, `setCustomFrom`, `setCustomTo`, `dateFilter`, `stats`,
 * `reset`.
 */
export function usePortalDonationDashboard() {
  const searchParams = useSearchParams();
  const { data: currentUser } = useCurrentUser();
  const canUpdate = usePermission(DONATION_PERMISSIONS.update);
  const userId = currentUser?.user.id;

  const rawRange = searchParams.get("range");
  const urlRange = (
    ["all", "today", "7d", "30d", "custom"].includes(rawRange ?? "") ? rawRange : "all"
  ) as "all" | "today" | "7d" | "30d" | "custom";
  const urlFrom = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get("from") ?? "")
    ? searchParams.get("from")!
    : "";
  const urlTo = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get("to") ?? "")
    ? searchParams.get("to")!
    : "";

  const [dateRange, setDateRangeState] = useState<"all" | "today" | "7d" | "30d" | "custom">(
    urlRange,
  );
  const [customFrom, setCustomFromState] = useState<string>(urlFrom);
  const [customTo, setCustomToState] = useState<string>(urlTo);

  /**
   * Đồng bộ các giá trị bộ lọc hiện tại vào query của URL.
   *
   * @param range - Khoảng ngày hoặc phạm vi dữ liệu người dùng chọn.
   * @param from - Vị trí hoặc mốc bắt đầu của khoảng cần xét.
   * @param to - Vị trí hoặc mốc kết thúc của khoảng cần xét.
   */
  const updateUrlParams = (range: string, from?: string, to?: string) => {
    const params = new URLSearchParams(window.location.search);
    if (range && range !== "all") params.set("range", range);
    else params.delete("range");

    if (from) params.set("from", from);
    else params.delete("from");

    if (to) params.set("to", to);
    else params.delete("to");

    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  };

  /**
   * Cập nhật khoảng ngày lọc dữ liệu cho giao dịch quyên góp.
   *
   * @param range - Khoảng ngày hoặc phạm vi dữ liệu người dùng chọn.
   */
  const setDateRange = (range: "all" | "today" | "7d" | "30d" | "custom") => {
    setDateRangeState(range);
    updateUrlParams(
      range,
      range === "custom" ? customFrom : undefined,
      range === "custom" ? customTo : undefined,
    );
  };

  /**
   * Cập nhật ngày bắt đầu tùy chọn cho giao dịch quyên góp.
   *
   * @param val - Giá trị mới nhận từ control hoặc dữ liệu nguồn.
   */
  const setCustomFrom = (val: string) => {
    setCustomFromState(val);
    updateUrlParams("custom", val, customTo);
  };

  /**
   * Cập nhật ngày kết thúc tùy chọn cho giao dịch quyên góp.
   *
   * @param val - Giá trị mới nhận từ control hoặc dữ liệu nguồn.
   */
  const setCustomTo = (val: string) => {
    setCustomToState(val);
    updateUrlParams("custom", customFrom, val);
  };

  /**
   * Đọc dữ liệu `getDateFilter` phục vụ hiển thị hoặc thao tác giao dịch quyên góp.
   *
   * @returns Bộ lọc date_from/date_to từ khoảng ngày đang chọn để gửi tới API thống kê quyên góp.
   */
  const getDateFilter = () => {
    const now = getSystemCalendarDate();
    if (dateRange === "today") {
      const day = formatIsoDate(now);
      const startOfDay = parseSystemDateTime(`${day}T00:00:00`)!;
      const endOfDay = parseSystemDateTime(`${day}T23:59:59.999`)!;
      return {
        date_from: startOfDay.toISOString(),
        date_to: endOfDay.toISOString(),
      };
    }
    if (dateRange === "7d") {
      const past = new Date(getSyncedNow().getTime() - 7 * 24 * 60 * 60 * 1000);
      return { date_from: past.toISOString() };
    }
    if (dateRange === "30d") {
      const past = new Date(getSyncedNow().getTime() - 30 * 24 * 60 * 60 * 1000);
      return { date_from: past.toISOString() };
    }
    if (dateRange === "custom") {
      const filter: { date_from?: string; date_to?: string } = {};
      const from = parseSystemDateTime(`${customFrom}T00:00:00`);
      const to = parseSystemDateTime(`${customTo}T23:59:59.999`);
      if (from) filter.date_from = from.toISOString();
      if (to) filter.date_to = to.toISOString();
      return filter;
    }
    return {};
  };

  const dateFilter = getDateFilter();

  const stats = useDonationStats({ owner: userId, ...dateFilter }, !!userId);
  return {
    userId,
    canUpdate,
    dateRange,
    setDateRange,
    customFrom,
    customTo,
    setCustomFrom,
    setCustomTo,
    dateFilter,
    stats,
    /**
     * Khôi phục trạng thái ban đầu và dọn dữ liệu tạm của giao diện.
     */
    reset: () => {
      setCustomFromState("");
      setCustomToState("");
      setDateRangeState("all");
      updateUrlParams("all");
    },
  };
}
