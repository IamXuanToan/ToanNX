"use client";

import { Check, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { Button } from "@/shares/components/ui/button";

/**
 * Nút chia sẻ nhanh ở góc trên trang công khai: hỗ trợ Web Share API hoặc copy URL.
 *
 * @param props - Tiêu đề, URL công khai và preview mặc định false; bản nháp thiếu URL khóa chia sẻ.
 * @param props.title - Tiêu đề cần hiển thị.
 * @param props.url - URL cần kiểm tra hoặc mở.
 * @param props.preview - Dữ liệu xem trước đã được API hoặc caller dựng. Mặc định `false`.
 * @returns Nút chia sẻ nổi gọn.
 */
export function PageShareButton({
  title,
  url,
  preview = false,
}: {
  title: string;
  url: string;
  preview?: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages");
  const [copied, setCopied] = useState(false);

  /**
   * Chia sẻ URL trang bằng Web Share hoặc sao chép khi trình duyệt không hỗ trợ.
   *
   * @throws Lỗi URL không hợp lệ hoặc lỗi quyền ghi clipboard của trình duyệt.
   */
  const handleShare = async () => {
    if (preview && !url) return;
    const shareUrl = url ? new URL(url, window.location.origin).href : window.location.href;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch {
        /* Người dùng hủy hoặc trình duyệt từ chối -> fallback copy */
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard && shareUrl) {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success(t("copied"));
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <AppTooltip content={preview && !url ? t("previewSaveToShare") : t("sharePage")}>
      <Button
        type="button"
        size="icon"
        variant="outline"
        onClick={() => void handleShare()}
        aria-label={t("sharePage")}
        disabled={preview && !url}
        className="bg-card/80 border-border/70 hover:bg-card size-9 rounded-full shadow-sm backdrop-blur-md"
      >
        {copied ? <Check className="text-primary size-4" /> : <Share2 className="size-4" />}
      </Button>
    </AppTooltip>
  );
}
