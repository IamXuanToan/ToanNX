"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { DONATION_PERMISSIONS } from "@/modules/utilities/permissions/donation-permission";
import { useDonationStats } from "@/modules/utilities/hooks/use-donation-stats";

/** Khoảng ngày lưu trong URL và owner luôn khóa vào tài khoản Portal hiện tại. */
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

  const setDateRange = (range: "all" | "today" | "7d" | "30d" | "custom") => {
    setDateRangeState(range);
    updateUrlParams(
      range,
      range === "custom" ? customFrom : undefined,
      range === "custom" ? customTo : undefined,
    );
  };

  const setCustomFrom = (val: string) => {
    setCustomFromState(val);
    updateUrlParams("custom", val, customTo);
  };

  const setCustomTo = (val: string) => {
    setCustomToState(val);
    updateUrlParams("custom", customFrom, val);
  };

  const getDateFilter = () => {
    const now = new Date();
    if (dateRange === "today") {
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      return {
        date_from: startOfDay.toISOString(),
        date_to: endOfDay.toISOString(),
      };
    }
    if (dateRange === "7d") {
      const past = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return { date_from: past.toISOString() };
    }
    if (dateRange === "30d") {
      const past = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      return { date_from: past.toISOString() };
    }
    if (dateRange === "custom") {
      const filter: { date_from?: string; date_to?: string } = {};
      if (customFrom && Number.isFinite(Date.parse(`${customFrom}T00:00:00`))) {
        filter.date_from = new Date(`${customFrom}T00:00:00`).toISOString();
      }
      if (customTo && Number.isFinite(Date.parse(`${customTo}T23:59:59.999`))) {
        filter.date_to = new Date(`${customTo}T23:59:59.999`).toISOString();
      }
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
    reset: () => {
      setCustomFromState("");
      setCustomToState("");
      setDateRangeState("all");
      updateUrlParams("all");
    },
  };
}
