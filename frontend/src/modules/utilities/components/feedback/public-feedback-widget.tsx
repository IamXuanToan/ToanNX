"use client";

import { cn } from "cn";
import { CheckCircle2, Loader2, MessageSquareWarning, RotateCcw, Send, X } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { FloatingWidgetResizeHandles } from "@/shares/components/common/floating-widget-resize-handles";
import { FormField } from "@/shares/components/common/form-field";
import { SelectField } from "@/shares/components/common/select-field";
import { Button } from "@/shares/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/shares/components/ui/dialog";
import { Input } from "@/shares/components/ui/input";
import { Textarea } from "@/shares/components/ui/textarea";
import type { PageFeedbackTargetType } from "../../types/page-feedback.types";
import { usePublicFeedbackWidget } from "./hooks/use-public-feedback-widget";

/**
 * Nút góp ý công khai kéo/thả, đổi cỡ và form ẩn danh gửi tới đúng chủ trang/link.
 *
 * @param props - Đối tượng đang được góp ý.
 * @param props.targetType - Loại trang hoặc link rút gọn.
 * @param props.targetId - ID tài nguyên công khai.
 * @param props.slug - Slug dùng để xác định tài nguyên.
 * @param props.targetTitle - Tiêu đề thật để người gửi nhận biết ngữ cảnh.
 * @returns Nút nổi và popup có header/footer cố định, chỉ thân form cuộn.
 */
export function PublicFeedbackWidget({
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
  const { launcherRef, ...state } = usePublicFeedbackWidget({
    targetType,
    targetId,
    slug,
    targetTitle,
  });
  const { form } = state;
  return (
    <>
      <Dialog modal={false} open={state.open} onOpenChange={state.setOpen}>
        <DialogContent
          data-testid="feedback-popup-panel"
          data-placement={state.placement}
          style={{ ...state.popupStyle, translate: "none" }}
          showCloseButton={false}
          onCloseAutoFocus={state.restoreLauncherFocus}
          onOpenAutoFocus={state.focusPopup}
          onInteractOutside={(event) => event.preventDefault()}
          className={cn(
            "bg-card border-border fixed z-50 flex max-w-none flex-col gap-0 overflow-hidden rounded-2xl border p-0 shadow-xl ring-0 sm:max-w-none",
            state.isResizing && "select-none",
          )}
        >
          <FloatingWidgetResizeHandles widget={state} testIdPrefix="feedback" />
          <header className="flex shrink-0 items-start gap-3 border-b p-4">
            <div className="bg-primary-light text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
              <MessageSquareWarning className="size-5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <DialogTitle className="leading-6 font-semibold">{t("title")}</DialogTitle>
              <DialogDescription className="text-xs leading-5">{t("subtitle")}</DialogDescription>
            </div>
            <div className="flex shrink-0 items-center">
              {state.isCustomSize ? (
                <AppTooltip content={t("resetSize")}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t("resetSize")}
                    data-testid="feedback-reset-size-btn"
                    onClick={state.resetPopupSize}
                  >
                    <RotateCcw className="size-4" aria-hidden />
                  </Button>
                </AppTooltip>
              ) : null}
              <AppTooltip content={t("close")}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("close")}
                  onClick={() => state.setOpen(false)}
                >
                  <X className="size-4" aria-hidden />
                </Button>
              </AppTooltip>
            </div>
          </header>
          {state.submitted ? (
            <div
              role="status"
              className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-6 text-center"
            >
              <span className="bg-success-bg text-success flex size-14 items-center justify-center rounded-full">
                <CheckCircle2 className="size-7" aria-hidden />
              </span>
              <div className="space-y-2">
                <p className="font-semibold">{t("thankTitle")}</p>
                <p className="text-muted-foreground text-sm leading-6">{t("thankDesc")}</p>
              </div>
              <Button type="button" variant="outline" onClick={() => state.setSubmitted(false)}>
                {t("sendAnother")}
              </Button>
            </div>
          ) : (
            <form onSubmit={state.submit} className="flex min-h-0 flex-1 flex-col" noValidate>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
                {targetTitle ? (
                  <div className="bg-muted/50 space-y-1 rounded-xl px-3 py-2.5">
                    <p className="text-muted-foreground text-xs">{t("targetLabel")}</p>
                    <p className="line-clamp-2 text-sm font-medium text-pretty wrap-anywhere">
                      {targetTitle}
                    </p>
                  </div>
                ) : null}
                <Input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                  {...form.register("website")}
                />
                <FormField
                  control={form.control}
                  name="feedbackType"
                  label={t("typeLabel")}
                  required
                >
                  {(field) => (
                    <SelectField
                      id={field.id}
                      value={field.value}
                      onValueChange={field.onChange}
                      aria-invalid={field["aria-invalid"]}
                      aria-required
                      disabled={state.isPending}
                      options={(
                        ["BROKEN_LINK", "WRONG_INFO", "BUG", "SUGGESTION", "OTHER"] as const
                      ).map((value) => ({ value, label: t(`types.${value}`) }))}
                    />
                  )}
                </FormField>
                <FormField
                  control={form.control}
                  name="message"
                  label={t("messageLabel")}
                  required
                  description={<span className="text-pretty">{t("messageHint")}</span>}
                >
                  {(field) => (
                    <Textarea
                      {...field}
                      rows={5}
                      maxLength={2000}
                      readOnly={state.isPending}
                      placeholder={t("messagePlaceholder")}
                      className="min-h-32 resize-none text-base md:text-sm"
                    />
                  )}
                </FormField>
                <p
                  className="text-muted-foreground text-right text-xs tabular-nums"
                  aria-live="off"
                >
                  {form.watch("message").length}/2000
                </p>
                <div className="space-y-3 border-t pt-4">
                  <p className="text-muted-foreground text-xs leading-5">{t("contactHint")}</p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField control={form.control} name="senderName" label={t("nameLabel")}>
                      {(field) => (
                        <Input
                          {...field}
                          value={field.value ?? ""}
                          maxLength={100}
                          autoComplete="name"
                          readOnly={state.isPending}
                          className="text-base md:text-sm"
                        />
                      )}
                    </FormField>
                    <FormField control={form.control} name="senderEmail" label={t("emailLabel")}>
                      {(field) => (
                        <Input
                          {...field}
                          value={field.value ?? ""}
                          type="email"
                          spellCheck={false}
                          autoComplete="email"
                          readOnly={state.isPending}
                          className="text-base md:text-sm"
                        />
                      )}
                    </FormField>
                  </div>
                </div>
                {form.formState.errors.root?.message ? (
                  <p role="alert" className="text-destructive text-sm">
                    {form.formState.errors.root.message}
                  </p>
                ) : null}
              </div>
              <DialogFooter className="bg-card mx-0 mb-0 shrink-0 flex-row rounded-none">
                <Button type="button" variant="outline" onClick={() => state.setOpen(false)}>
                  {t("close")}
                </Button>
                <Button type="submit" disabled={state.isPending}>
                  {state.isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Send className="size-4" aria-hidden />
                  )}
                  {state.isPending ? t("submitting") : t("submit")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <AppTooltip content={t("tooltip")} suppressContent={state.isDragging}>
        <Button
          ref={launcherRef}
          type="button"
          size="icon"
          aria-label={t("title")}
          aria-expanded={state.open}
          aria-haspopup="dialog"
          data-testid="feedback-floating-trigger"
          data-launcher-size={state.launcherSize}
          data-dragging={state.isDragging ? "true" : undefined}
          style={state.buttonStyle}
          onPointerDown={state.onPointerDown}
          onPointerMove={state.onPointerMove}
          onPointerUp={state.onPointerUp}
          onPointerCancel={state.onPointerCancel}
          onLostPointerCapture={state.onLostPointerCapture}
          onClick={state.onClick}
          className={cn(
            "fixed z-50 touch-none rounded-full p-0 shadow-lg select-none active:translate-y-0",
            state.isDragging
              ? "cursor-grabbing transition-none"
              : "cursor-grab transition-[left,top,box-shadow] duration-200 ease-out motion-reduce:transition-none",
            state.open && "ring-primary/40 ring-2",
          )}
        >
          {state.open ? (
            <X className="size-5" aria-hidden />
          ) : state.avatarUrl ? (
            <Image
              src={state.avatarUrl}
              alt=""
              width={60}
              height={60}
              unoptimized
              draggable={false}
              className="pointer-events-none size-full rounded-full object-cover"
            />
          ) : (
            <MessageSquareWarning
              className={state.launcherSize === "lg" ? "size-7" : "size-5"}
              aria-hidden
            />
          )}
        </Button>
      </AppTooltip>
    </>
  );
}
