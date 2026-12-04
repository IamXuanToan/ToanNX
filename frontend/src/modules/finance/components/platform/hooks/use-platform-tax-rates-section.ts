"use client";

import { useState } from "react";

import { useDeleteTaxRate } from "../../../hooks/use-delete-tax-rate";
import { usePlatformTaxRates } from "../../../hooks/use-platform-tax-rates";
import { useRecalculateIncomeTax } from "../../../hooks/use-recalculate-income-tax";
import { useSaveTaxRate } from "../../../hooks/use-save-tax-rate";
import type { PlatformTaxRate, PlatformTaxRateInput } from "../../../types/platform-tax-rate.types";

/** Dòng nhập mốc mới / đang sửa. */
export type TaxRateDraft = {
  id?: string;
  effectiveFrom: string;
  taxWithheld: boolean;
  rate: string;
  note: string;
};

const EMPTY_DRAFT: TaxRateDraft = { effectiveFrom: "", taxWithheld: true, rate: "", note: "" };

/**
 * State section lịch sử khấu trừ: thêm/sửa/xóa mốc; sau mỗi thay đổi giữ danh sách giao dịch bị ảnh hưởng để
 * hỏi "Cập nhật N giao dịch?" (không tự tính lại).
 *
 * @param platformId - Nền tảng.
 * @returns Truy vấn, nháp, handler.
 */
export function usePlatformTaxRatesSection(platformId: string) {
  const query = usePlatformTaxRates(platformId);
  const save = useSaveTaxRate();
  const remove = useDeleteTaxRate();
  const recalculate = useRecalculateIncomeTax();
  const [draft, setDraft] = useState<TaxRateDraft | null>(null);
  const [affected, setAffected] = useState<string[]>([]);
  /**
   * Chuyển bản nháp mức thuế thành payload API, chuẩn hóa thuế suất và cờ khấu trừ.
   *
   * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
   * @returns Payload mức thuế từ bản nháp gồm ngày hiệu lực, cờ khấu trừ, thuế suất và ghi chú.
   */
  const toInput = (value: TaxRateDraft): PlatformTaxRateInput => ({
    effectiveFrom: value.effectiveFrom,
    taxWithheld: value.taxWithheld,
    rate: value.taxWithheld ? value.rate : "0",
    note: value.note,
  });
  return {
    query,
    draft,
    affected,
    isSaving: save.isPending,
    /**
     * Mở trạng thái tạo mới và khởi tạo dữ liệu biểu mẫu.
     */
    startCreate: () => setDraft({ ...EMPTY_DRAFT }),
    /**
     * Chọn bản ghi hiện có làm dữ liệu chỉnh sửa.
     *
     * @param entry - Bản ghi lịch sử hoặc phần tử dữ liệu đang xét.
     */
    startEdit: (entry: PlatformTaxRate) =>
      setDraft({
        id: entry.id,
        effectiveFrom: entry.effectiveFrom,
        taxWithheld: entry.taxWithheld,
        rate: entry.rate,
        note: entry.note,
      }),
    setDraft,
    /**
     * Kiểm điều kiện `cancel` trước khi dùng giá trị hoặc cho phép thao tác nền tảng thu nhập.
     */
    cancel: () => setDraft(null),
    /**
     * Gửi dữ liệu biểu mẫu sau khi kiểm tra các điều kiện của thao tác.
     */
    submit: async () => {
      if (!draft) return;
      const result = await save.mutateAsync({
        platformId,
        rateId: draft.id,
        input: toInput(draft),
      });
      setAffected(result.affectedIncomeIds);
      setDraft(null);
    },
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param entry - Bản ghi lịch sử hoặc phần tử dữ liệu đang xét.
     */
    remove: async (entry: PlatformTaxRate) => {
      const result = await remove.mutateAsync({ platformId, rateId: entry.id });
      setAffected(result.affectedIncomeIds);
    },
    /**
     * Áp dụng kết quả thao tác cho các bản ghi chịu ảnh hưởng.
     */
    applyAffected: async () => {
      await recalculate.mutateAsync({ ids: affected });
      setAffected([]);
    },
    /**
     * Đóng thông báo hoặc danh sách các bản ghi chịu ảnh hưởng.
     */
    dismissAffected: () => setAffected([]),
    isApplying: recalculate.isPending,
  };
}
