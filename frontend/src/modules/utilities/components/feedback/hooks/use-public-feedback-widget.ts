"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { SETTING_KEY } from "@/modules/system/constants/setting-key";
import { usePublicSettings } from "@/modules/system/hooks/use-public-settings";
import {
  FLOATING_LAUNCHER_SIZES,
  resolveFloatingLauncherSize,
} from "@/shares/constants/floating-widget";
import { useFloatingWidget } from "@/shares/hooks/use-floating-widget";
import { toSafeImageSrc } from "@/shares/lib/safe-url";
import {
  FEEDBACK_WIDGET_POSITION_KEY,
  FEEDBACK_POPUP_SIZE_KEY,
  FEEDBACK_POPUP_DIMENSIONS,
  FEEDBACK_POPUP_MIN_DIMENSIONS,
} from "../../../constants/feedback-widget";
import { useSubmitPublicFeedback } from "../../../hooks/use-submit-public-feedback";
import {
  createPublicFeedbackFormSchema,
  type PublicFeedbackFormValues,
} from "../../../schemas/page-feedback.schema";
import type { PageFeedbackTargetType } from "../../../types/page-feedback.types";

/**
 * Nối form góp ý ẩn danh với cấu hình hiển thị và engine nút nổi dùng chung.
 *
 * @param options - Đối tượng trang/link đang nhận góp ý.
 * @param options.targetType - Loại PAGE hoặc SHORT_LINK.
 * @param options.targetId - ID tài nguyên khi đã có dữ liệu công khai.
 * @param options.slug - Slug dùng để xác định trang hoặc link.
 * @param options.targetTitle - Tiêu đề thật của trang/link.
 * @returns Form, trạng thái gửi và handler nút nổi/popup.
 */
export function usePublicFeedbackWidget({
  targetType,
  targetId,
  slug,
  targetTitle,
}: {
  targetType: PageFeedbackTargetType;
  targetId?: string;
  slug?: string;
  targetTitle?: string;
}) {
  const t = useTranslations("utilities.publicFeedback");
  const settings = usePublicSettings().data?.settings;
  const rawAvatarUrl = settings?.[SETTING_KEY.publicFeedbackAvatarUrl];
  const avatarUrl = toSafeImageSrc(typeof rawAvatarUrl === "string" ? rawAvatarUrl : undefined);
  const launcherSize = resolveFloatingLauncherSize(
    settings?.[SETTING_KEY.publicFeedbackLauncherSize],
  );
  const widget = useFloatingWidget({
    positionKey: FEEDBACK_WIDGET_POSITION_KEY,
    popupSizeKey: FEEDBACK_POPUP_SIZE_KEY,
    buttonSize: FLOATING_LAUNCHER_SIZES[launcherSize],
    popupDimensions: FEEDBACK_POPUP_DIMENSIONS,
    minPopupDimensions: FEEDBACK_POPUP_MIN_DIMENSIONS,
  });
  const launcherRef = useRef<HTMLButtonElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const schema = useMemo(
    () =>
      createPublicFeedbackFormSchema({
        messageMin: t("validation.messageMin"),
        messageMax: t("validation.messageMax"),
        emailInvalid: t("validation.emailInvalid"),
      }),
    [t],
  );

  const mutation = useSubmitPublicFeedback();

  const form = useForm<PublicFeedbackFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      feedbackType: "BROKEN_LINK",
      message: "",
      senderName: "",
      senderEmail: "",
      website: "",
    },
  });

  const submit = form.handleSubmit(async (values) => {
    const currentUrl = window.location.href;
    form.clearErrors("root");
    try {
      await mutation.mutateAsync({
        targetType,
        targetId: targetId || undefined,
        slug: slug || undefined,
        targetUrl: currentUrl,
        targetTitle: targetTitle || undefined,
        feedbackType: values.feedbackType,
        message: values.message,
        senderName: values.senderName || undefined,
        senderEmail: values.senderEmail || undefined,
        website: values.website || undefined,
      });
    } catch {
      // Hiện lỗi tại form, giữ nguyên nội dung để người gửi thử lại.
      form.setError("root", { message: t("submitFailed") });
      return;
    }
    setSubmitted(true);
    toast.success(t("submittedToast"));
    form.reset({
      feedbackType: "BROKEN_LINK",
      message: "",
      senderName: "",
      senderEmail: "",
      website: "",
    });
  });

  /**
   * Đồng bộ trạng thái mở và dọn dữ liệu tạm khi cần đóng.
   *
   * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
   */
  const handleOpenChange = (next: boolean) => {
    widget.setIsOpen(next);
    if (!next) setSubmitted(false);
  };

  /**
   * Trả focus về nút mở sau khi đóng form, gồm cả Escape.
   *
   * @param event - Sự kiện autofocus của Dialog khi đóng.
   */
  function restoreLauncherFocus(event: Event) {
    event.preventDefault();
    launcherRef.current?.focus();
  }

  /**
   * Đặt focus vào khung thay vì nút đóng; không tự bật bàn phím điện thoại.
   *
   * @param event - Sự kiện autofocus khi Dialog mở.
   */
  function focusPopup(event: Event) {
    event.preventDefault();
    if (event.target instanceof HTMLElement) event.target.focus({ preventScroll: true });
  }

  return {
    ...widget,
    avatarUrl,
    launcherSize,
    launcherRef,
    restoreLauncherFocus,
    focusPopup,
    open: widget.isOpen,
    setOpen: handleOpenChange,
    submitted,
    setSubmitted,
    form,
    submit,
    isPending: mutation.isPending,
  };
}
