"use client";

import { useState } from "react";

import { useRouter } from "@/i18n/navigation";
import { useBulkActions } from "@/shares/hooks/use-bulk-actions";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { financeKeys } from "../../../constants/query-keys";
import { useDeletePlatform } from "../../../hooks/use-delete-platform";
import { useFinanceRoutes } from "../../../hooks/use-finance-routes";
import { usePlatforms } from "../../../hooks/use-platforms";
import { useSeedPlatforms } from "../../../hooks/use-seed-platforms";
import { platformService } from "../../../services/platform.service";
import type { Platform } from "../../../types/platform.types";

/**
 * Ghép bộ lọc, dữ liệu, phân trang và các thao tác của bảng nền tảng thu nhập.
 *
 * @returns State bảng nền tảng, tạo bộ mẫu & dialog phím tắt quy tắc theo từng dòng.
 */
export function usePlatformTable() {
  const router = useRouter();
  const routes = useFinanceRoutes();
  const table = useTableState({ ordering: "name", filterKeys: ["isActive"] });
  const [rulesPlatform, setRulesPlatform] = useState<Platform | null>(null);
  const query = usePlatforms(
    {
      ...table.filters,
      isActive: table.extraFilters.isActive,
    },
    { enabled: true },
  );
  const remove = useDeletePlatform();
  const seed = useSeedPlatforms();
  const bulk = useBulkActions<Platform>({
    service: platformService,
    invalidate: [financeKeys.all],
  });
  return {
    bulkDelete: bulk.bulkDelete,
    /**
     * Cập nhật trạng thái kích hoạt của các bản ghi được chọn.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetActive: (rows: Platform[], value: boolean) => bulk.bulkUpdate(rows, { isActive: value }),
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param platform - Nền tảng hiện tại cần chọn hoặc chỉnh sửa.
     */
    view: (platform: Platform) => router.push(routes.platformDetail(platform.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param platform - Nền tảng hiện tại cần chọn hoặc chỉnh sửa.
     */
    edit: (platform: Platform) => router.push(withEditMode(routes.platformDetail(platform.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param platform - Nền tảng hiện tại cần chọn hoặc chỉnh sửa.
     */
    remove: (platform: Platform) => remove.mutateAsync(platform.id),
    /**
     * Khởi tạo các bản ghi mặc định của tài nguyên qua thao tác API.
     */
    seed: () => seed.mutate(),
    isSeeding: seed.isPending,
    rulesPlatform,
    setRulesPlatform,
  };
}
