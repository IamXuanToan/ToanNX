"use client";

import { Eye, EyeOff, Gauge, Pause, Play, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";

import { usePathname } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { Button } from "@/shares/components/ui/button";

import type { SceneQuality } from "../../types/scene.types";

/** Tham số điều khiển thanh hành động nổi cho cảnh nền trang công khai. */
export interface SceneFloatingActionsProps {
  paused: boolean;
  onTogglePaused: () => void;
  quality: SceneQuality;
  onToggleQuality: () => void;
  cardsHidden: boolean;
  onToggleCardsHidden: () => void;
}

/**
 * Thanh hành động nổi ở góc dưới phải (footer) chỉ hiển thị tại trang Home
 * và các trang tiện ích công khai (`/utilities/*`):
 * - Ẩn/hiện các card nội dung để ngắm trọn vẹn bối cảnh thiên nhiên.
 * - Tạm dừng / tiếp tục hoạt cảnh nền (desktop).
 * - Chuyển đổi chất lượng hoạt cảnh `Tự động` / `Nhẹ` (desktop).
 *
 * @param props - Trạng thái và callback điều khiển cảnh & card.
 * @param props.paused - Cờ tạm dừng hoạt ảnh hoặc bộ đếm của phần hiển thị.
 * @param props.onTogglePaused - Callback cho tương tác `onTogglePaused`, do component cha cung cấp.
 * @param props.quality - Mức chất lượng hiệu ứng được chọn để điều chỉnh chi phí kết xuất.
 * @param props.onToggleQuality - Callback cho tương tác `onToggleQuality`, do component cha cung cấp.
 * @param props.cardsHidden - Cờ các thẻ nội dung đang được ẩn khỏi phần hiển thị.
 * @param props.onToggleCardsHidden - Callback cho tương tác `onToggleCardsHidden`, do component cha cung cấp.
 * @returns Thanh công cụ nổi hoặc `null` nếu không thuộc 5 màn hình công khai.
 */
export function SceneFloatingActions({
  paused,
  onTogglePaused,
  quality,
  onToggleQuality,
  cardsHidden,
  onToggleCardsHidden,
}: SceneFloatingActionsProps) {
  const pathname = usePathname();
  const t = useTranslations("common.home");
  const isAllowedRoute = pathname === "/" || pathname.startsWith("/utilities");

  if (!isAllowedRoute) {
    return null;
  }

  const toggleCardsLabel = cardsHidden ? "Hiện các thẻ" : "Ẩn các thẻ để xem bối cảnh";
  const pauseLabel = t(paused ? "scene.resume" : "scene.pause");
  const qualityLabel = t(quality === "low" ? "scene.low" : "scene.auto");

  return (
    <div
      aria-label={t("scene.controls")}
      className="fixed right-4 bottom-20 z-30 flex items-center gap-1 rounded-full border border-white/55 bg-white/75 p-1 shadow-lg shadow-black/10 backdrop-blur-xl md:bottom-5 dark:border-white/15 dark:bg-black/65"
    >
      <AppTooltip content={toggleCardsLabel}>
        <Button
          type="button"
          variant={cardsHidden ? "default" : "ghost"}
          size={cardsHidden ? "sm" : "icon"}
          aria-pressed={cardsHidden}
          aria-label={toggleCardsLabel}
          onClick={onToggleCardsHidden}
          className={
            cardsHidden
              ? "h-8 rounded-full px-3 text-xs font-medium"
              : "text-foreground/80 size-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          }
        >
          {cardsHidden ? (
            <>
              <Eye className="mr-1.5 size-3.5" />
              <span>Hiện thẻ</span>
            </>
          ) : (
            <EyeOff className="size-4" />
          )}
        </Button>
      </AppTooltip>

      <AppTooltip content={pauseLabel}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-pressed={paused}
          aria-label={pauseLabel}
          onClick={onTogglePaused}
          className="text-foreground/80 hidden size-8 rounded-full hover:bg-black/5 md:inline-flex dark:hover:bg-white/10"
        >
          {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
        </Button>
      </AppTooltip>

      <AppTooltip content={qualityLabel}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-pressed={quality === "low"}
          aria-label={qualityLabel}
          onClick={onToggleQuality}
          className="text-foreground/80 hidden size-8 rounded-full hover:bg-black/5 md:inline-flex dark:hover:bg-white/10"
        >
          {quality === "low" ? <Gauge className="size-4" /> : <Sparkles className="size-4" />}
        </Button>
      </AppTooltip>
    </div>
  );
}
