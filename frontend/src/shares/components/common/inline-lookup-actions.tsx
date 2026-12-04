"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/shares/components/ui/button";
import { AppTooltip } from "./app-tooltip";

/**
 * Nút cộng duy nhất mở popup quản lý, dùng chung cho mọi ô chọn danh mục.
 *
 * @param props - Nhãn danh mục, trạng thái khóa và callback mở popup.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.onOpen - Callback cho tương tác `onOpen`, do component cha cung cấp.
 * @param props.testId - Định danh dùng để tìm control trong kiểm thử giao diện.
 * @returns Duy nhất một nút icon cộng có tooltip.
 */
export function InlineLookupActions({
  disabled,
  label,
  onOpen,
  testId,
}: {
  disabled?: boolean;
  label: string;
  onOpen: () => void;
  testId?: string;
}) {
  const t = useTranslations("common.inlineLookup");
  return (
    <AppTooltip content={disabled ? t("unavailable") : `${t("manage")} · ${label}`}>
      <span className="inline-flex" tabIndex={disabled ? 0 : undefined}>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10 shrink-0"
          disabled={disabled}
          aria-label={`${t("manage")} · ${label}`}
          onClick={onOpen}
          data-testid={testId}
        >
          <Plus className="size-4" aria-hidden />
        </Button>
      </span>
    </AppTooltip>
  );
}
