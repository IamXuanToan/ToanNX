"use client";

import { useTranslations } from "next-intl";
import { Controller } from "react-hook-form";
import { InlineLookupManager } from "@/shares/components/common/inline-lookup-manager";
import { ConfirmDialog } from "@/shares/components/common/confirm-dialog";
import { Form } from "@/shares/components/common/form";
import { FormSubmitButton } from "@/shares/components/common/form-submit-button";
import { FormActions } from "@/shares/components/common/form-actions";
import { FormField } from "@/shares/components/common/form-field";
import { NumberInput } from "@/shares/components/common/number-input";
import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { Switch } from "@/shares/components/ui/switch";
import type { DraftClassificationRule } from "../../types/classification-rule.types";
import { RuleTester } from "../classification-rule/rule-tester";
import { usePlatformRulesDialog } from "./hooks/use-platform-rules-dialog";

/**
 * Shortcut quy tắc dùng chung một nút cộng và popup Thêm/Danh sách, giữ regex tester và quy tắc nháp.
 *
 * @param props - Nền tảng, quy tắc nháp, quyền, trạng thái mở và triggerTestId tùy chọn cho nút mở tại caller.
 * @param props.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param props.onOpenChange - Callback cập nhật trạng thái mở của hộp thoại hoặc menu.
 * @param props.platformId - Khóa chính nền tảng thu nhập liên quan.
 * @param props.platformName - Tên nền tảng dùng khi hiển thị hoặc kiểm quy tắc.
 * @param props.draftRules - Các quy tắc phân loại đang soạn trước khi lưu nền tảng.
 * @param props.onDraftRulesChange - Callback cho tương tác `onDraftRulesChange`, do component cha cung cấp.
 * @param props.canCreate - Cờ quyền `canCreate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @param props.triggerTestId - Định danh kiểm thử của phần tử mở hộp thoại. Mặc định `"platform-rules-shortcut-btn"`.
 * @returns Common Thêm/Danh sách với editor regex đầy đủ.
 */
export function PlatformRulesDialog({
  open,
  onOpenChange,
  platformId,
  platformName,
  draftRules,
  onDraftRulesChange,
  canCreate = false,
  canUpdate = false,
  canDelete = false,
  disabled = false,
  triggerTestId = "platform-rules-shortcut-btn",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  platformId?: string;
  platformName?: string;
  draftRules?: DraftClassificationRule[];
  onDraftRulesChange?: (next: DraftClassificationRule[]) => void;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  disabled?: boolean;
  triggerTestId?: string;
}) {
  const t = useTranslations("finance.rules");
  const tp = useTranslations("finance.platforms");
  const tActions = useTranslations("common.actions");
  const tc = useTranslations("common.inlineLookup");
  const state = usePlatformRulesDialog({
    open,
    platformId,
    draftRules,
    onDraftRulesChange,
  });
  const { form } = state;
  const rootError = form.formState.errors.root?.message;
  return (
    <>
      <InlineLookupManager
        label={platformName?.trim() ? `${tp("manageRules")} · ${platformName}` : tp("manageRules")}
        open={open}
        onOpenChange={(next) => {
          if (!next) state.closeEditor();
          onOpenChange(next);
        }}
        editingId={state.editingId ?? undefined}
        triggerTestId={triggerTestId}
        dialogTestId="platform-rules-dialog"
        disabled={disabled}
        pending={state.isSaving || state.isDeleting}
        can={{ read: true, create: canCreate, update: canUpdate, delete: canDelete }}
        entries={state.rules.map((row) => ({
          ...row,
          description: `#${row.priority} · ${row.pattern}`,
        }))}
        isLoading={state.isSavedPlatform && state.rulesQuery.isPending}
        loadError={state.isSavedPlatform && state.rulesQuery.isError}
        onRetry={state.isSavedPlatform ? () => void state.rulesQuery.refetch() : undefined}
        onCreate={state.openCreate}
        onEdit={(entry) => {
          const row = state.rules.find((row) => row.id === entry.id);
          if (row) state.openEdit(row);
        }}
        onDelete={(entry) => {
          const row = state.rules.find((row) => row.id === entry.id);
          if (row) state.requestDelete(row);
        }}
      >
        <Form onSubmit={state.onSubmit} className="space-y-4">
          {rootError ? (
            <p role="alert" className="text-destructive text-sm">
              {rootError}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <FormField control={form.control} name="name" label={t("fields.name")} required>
                {(field) => (
                  <Input
                    {...field}
                    maxLength={150}
                    readOnly={state.isSaving}
                    className="h-10"
                    autoFocus
                  />
                )}
              </FormField>
            </div>
            <FormField control={form.control} name="priority" label={t("fields.priority")} required>
              {(field) => (
                <NumberInput
                  {...field}
                  value={field.value}
                  onChange={(value) => field.onChange(String(value))}
                  integer
                  readOnly={state.isSaving}
                  className="h-10"
                />
              )}
            </FormField>
          </div>

          <FormField
            control={form.control}
            name="pattern"
            label={t("fields.pattern")}
            description={t("fields.patternHint")}
            required
          >
            {(field) => (
              <Input
                {...field}
                className="h-10 font-mono"
                maxLength={500}
                readOnly={state.isSaving}
              />
            )}
          </FormField>

          <div className="bg-card rounded-lg border p-3">
            <p className="mb-2 text-xs font-semibold">{t("tester.title")}</p>
            <RuleTester pattern={state.watchedPattern} />
          </div>

          <div className="flex min-h-10 items-center gap-2">
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  id="platform-rule-active"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={state.isSaving}
                />
              )}
            />
            <Label htmlFor="platform-rule-active">{t("fields.isActive")}</Label>
          </div>
          <FormActions>
            <Button
              type="button"
              variant="outline"
              disabled={state.isSaving}
              onClick={() => onOpenChange(false)}
            >
              {tActions("close")}
            </Button>
            <FormSubmitButton
              isSubmitting={state.isSaving}
              disabled={state.editingId ? !canUpdate : !canCreate}
            >
              {tActions("save")}
            </FormSubmitButton>
          </FormActions>
        </Form>
      </InlineLookupManager>
      <ConfirmDialog
        open={Boolean(state.deleteTarget)}
        onOpenChange={(next) => {
          if (!next) state.setDeleteTarget(null);
        }}
        title={tc("delete")}
        description={
          state.deleteTarget ? t("deleteConfirm", { name: state.deleteTarget.name }) : ""
        }
        confirmLabel={tc("delete")}
        isPending={state.isDeleting}
        onConfirm={() => void state.confirmDelete()}
      />
    </>
  );
}
