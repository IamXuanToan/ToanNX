"use client";

import { Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Controller, useWatch } from "react-hook-form";

import { AttachmentImageUploadView } from "@/modules/system/views/attachment/attachment-image-upload-view";
import { getUserInitials } from "@/shares/components/common/user-avatar";
import { ChoiceList } from "@/shares/components/common/choice-list";
import { EmailInput } from "@/shares/components/common/email-input";
import { Form } from "@/shares/components/common/form";
import { FormExtensionContext } from "@/shares/components/common/hooks/use-form-extension";
import { FormField } from "@/shares/components/common/form-field";
import { FormActions } from "@/shares/components/common/form-actions";
import { FormBackButton } from "@/shares/components/common/form-back-button";
import { FormSubmitButton } from "@/shares/components/common/form-submit-button";
import { FormSection } from "@/shares/components/common/form-section";
import { FormLayout } from "@/shares/components/common/form-layout";
import { PasswordInput } from "@/shares/components/common/password-input";
import { ErrorState } from "@/shares/components/errors/error-state";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { Switch } from "@/shares/components/ui/switch";

import { SYSTEM_ROUTES } from "../../constants/routes";
import type { User } from "../../types/user.types";
import { UserActivitySection } from "./user-activity-section";
import { UserSocialAccountsSection } from "./user-social-accounts-section";
import { useUserForm } from "./hooks/use-user-form";

const FLAGS = ["isActive", "isStaff", "isSuperuser", "isNovel"] as const;

/**
 * Form người dùng **dùng chung cho tạo, sửa và chi tiết** (cùng bố cục, cùng trường):
 * - Cột chính, một card "Thông tin tài khoản": ảnh đại diện, email, tên người dùng, họ, tên, mật khẩu.
 * - Cột phụ: card "Truy cập" (các cờ dạng danh sách công tắc), khi sửa thêm card "Hoạt động".
 * - Dưới hai cột, trải ngang: phần mở rộng của module khác (`extensions`, IAM: vai trò).
 * - Thanh nút dính đáy: Hủy + Tạo/Lưu.
 *
 * @param props - Người dùng (khi sửa), id nguồn khi sao chép, quyền sửa và slot mở rộng.
 * @param props.user - Thông tin người dùng cần hiển thị hoặc thao tác.
 * @param props.copyFrom - Khóa chính bản ghi nguồn dùng khi tạo bản sao.
 * @param props.canEdit - Cờ quyền `canEdit` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `true`.
 * @param props.canUpdateInfo - Cờ quyền `canUpdateInfo` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `canEdit`.
 * @param props.extensions - Nội dung mở rộng do nơi sử dụng cung cấp cho form hoặc khung giao diện.
 * @returns Form người dùng.
 */
export function UserForm({
  user,
  copyFrom,
  canEdit = true,
  canUpdateInfo = canEdit,
  extensions,
}: {
  user?: User;
  copyFrom?: string;
  canEdit?: boolean;
  canUpdateInfo?: boolean;
  extensions?: ReactNode;
}) {
  const t = useTranslations("system.account.users");
  const tCommon = useTranslations("common.actions");
  const state = useUserForm({ user, copyFrom, canUpdateInfo });
  const { form, isSubmitting } = state;
  const { errors } = form.formState;
  const disabled = !canEdit || isSubmitting;
  const infoDisabled = !canUpdateInfo || isSubmitting;
  const flags = useWatch({ control: form.control, name: FLAGS });
  const sendInvitation = useWatch({ control: form.control, name: "sendInvitation" });
  const [fullName, email, username] = useWatch({
    control: form.control,
    name: ["fullName", "email", "username"],
  });
  const initials = getUserInitials({ fullName, email, username });

  if (state.isLoadingSource) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }
  if (state.source.isError) {
    return (
      <ErrorState
        message={state.errorMessage(state.source.error)}
        onRetry={() => state.source.refetch()}
      />
    );
  }

  return (
    <Form onSubmit={state.onSubmit}>
      {errors.root ? (
        <p role="alert" className="text-destructive mb-4 text-sm">
          {errors.root.message}
        </p>
      ) : null}
      <FormLayout
        aside={
          <>
            <FormSection title={t("sections.access")}>
              <ChoiceList
                control="switch"
                items={FLAGS.filter((flag) => flag !== "isSuperuser" || state.canSetSuperuser).map(
                  (flag) => ({
                    value: flag,
                    label: t(`fields.${flag}`),
                    description: t(`fields.${flag}Hint`),
                  }),
                )}
                value={FLAGS.filter((_, index) => flags[index])}
                onToggle={(flag, checked) =>
                  form.setValue(flag as (typeof FLAGS)[number], checked, { shouldDirty: true })
                }
                disabled={infoDisabled}
                aria-label={t("sections.access")}
              />
            </FormSection>
            {user ? <UserSocialAccountsSection user={user} /> : null}
            {user ? <UserActivitySection user={user} /> : null}
          </>
        }
      >
        <FormSection title={t("profile")}>
          <Controller
            control={form.control}
            name="avatar"
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <AttachmentImageUploadView
                  value={field.value}
                  onChange={field.onChange}
                  disabled={infoDisabled}
                  aria-label={t("fields.avatar")}
                  fallback={
                    initials ? (
                      <span className="text-lg font-semibold" aria-hidden>
                        {initials}
                      </span>
                    ) : undefined
                  }
                />
                {fieldState.error ? (
                  <p role="alert" className="text-destructive text-sm">
                    {fieldState.error.message}
                  </p>
                ) : null}
              </div>
            )}
          />
          {!user ? (
            <div className="border-border/60 bg-muted/20 flex items-center justify-between rounded-xl border p-4">
              <div className="space-y-0.5 pr-4">
                <Label
                  htmlFor="send-invitation-switch"
                  className="text-foreground cursor-pointer text-sm font-semibold"
                >
                  {t("fields.sendInvitation")}
                </Label>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {t("fields.sendInvitationHint")}
                </p>
              </div>
              <Controller
                control={form.control}
                name="sendInvitation"
                render={({ field }) => (
                  <Switch
                    id="send-invitation-switch"
                    checked={Boolean(field.value)}
                    onCheckedChange={field.onChange}
                    disabled={infoDisabled}
                  />
                )}
              />
            </div>
          ) : null}
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField control={form.control} name="email" label={t("fields.email")} required>
              {(field) => <EmailInput {...field} autoFocus={!user} disabled={infoDisabled} />}
            </FormField>
            <FormField
              control={form.control}
              name="username"
              label={t("fields.username")}
              required={!user && !sendInvitation}
            >
              {(field) => (
                <Input {...field} autoComplete="off" maxLength={150} disabled={infoDisabled} />
              )}
            </FormField>
            <div className="sm:col-span-2">
              <FormField
                control={form.control}
                name="fullName"
                label={t("fields.fullName")}
                required
              >
                {(field) => <Input {...field} autoComplete="name" disabled={infoDisabled} />}
              </FormField>
            </div>
          </div>
          {sendInvitation && !user ? (
            <div className="border-primary/20 bg-primary/5 rounded-xl border p-4 text-xs">
              <div className="text-primary flex items-center gap-2 font-semibold">
                <Mail className="size-4 shrink-0" />
                <span>{t("invitationEmailNoticeTitle")}</span>
              </div>
              <p className="text-muted-foreground mt-1 leading-relaxed">
                {t("invitationEmailNoticeDesc")}
              </p>
            </div>
          ) : (
            <FormField
              control={form.control}
              name="password"
              label={user ? t("fields.newPassword") : t("fields.password")}
              required={!user}
              description={user ? t("fields.newPasswordHint") : t("fields.passwordHint")}
            >
              {(field) => (
                <PasswordInput {...field} autoComplete="new-password" disabled={infoDisabled} />
              )}
            </FormField>
          )}
        </FormSection>
      </FormLayout>
      {/* Quan hệ (vai trò…) do module khác cắm vào: khối trải hết bề ngang dưới hai cột, vì danh sách có thể dài. */}
      {extensions ? (
        <div className="mt-6">
          <FormExtensionContext.Provider value={{ ...state.extensions, disabled }}>
            {extensions}
          </FormExtensionContext.Provider>
        </div>
      ) : null}
      <FormActions start={canEdit && user && state.isDirty ? tCommon("unsaved") : null}>
        <FormBackButton href={SYSTEM_ROUTES.users} />
        {canEdit ? (
          <FormSubmitButton isSubmitting={isSubmitting} disabled={Boolean(user) && !state.isDirty}>
            {user
              ? tCommon("save")
              : sendInvitation
                ? t("sendInvitationButton")
                : tCommon("create")}
          </FormSubmitButton>
        ) : null}
      </FormActions>
    </Form>
  );
}
