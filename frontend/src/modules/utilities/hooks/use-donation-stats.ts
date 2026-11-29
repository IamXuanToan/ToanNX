"use client";
import { useQuery } from "@tanstack/react-query";
import { donationKeys } from "../constants/query-keys";
import { donationService } from "../services/donation.service";

/** Thống kê cùng kỳ ngày và owner với màn quyên góp. */
export function useDonationStats(
  params: NonNullable<Parameters<typeof donationService.stats>[0]>,
  enabled: boolean,
) {
  return useQuery({
    queryKey: donationKeys.stats(params),
    queryFn: ({ signal }) => donationService.stats(params, signal),
    enabled,
  });
}
