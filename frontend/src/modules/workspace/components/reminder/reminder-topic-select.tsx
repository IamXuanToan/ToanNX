"use client";

import { useTranslations } from "next-intl";
import { InlineLookupManager } from "@/shares/components/common/inline-lookup-manager";
import { ConfirmDialog } from "@/shares/components/common/confirm-dialog";
import { Form } from "@/shares/components/common/form";
import { FormSubmitButton } from "@/shares/components/common/form-submit-button";
import { FormActions } from "@/shares/components/common/form-actions";
import { SelectField } from "@/shares/components/common/select-field";
import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { useReminderTopicManager } from "./hooks/use-reminder-topic-manager";
import { REMINDER_TOPIC_COLORS } from "../../constants/reminder-topic";

/**
 * Chọn chủ đề dùng chung qua một nút cộng, giữ tên/màu và quyền CRUD danh mục.
 *
 * @param props - Giá trị chủ đề, callback và trạng thái khóa của form cha.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ. Mặc định `false`.
 * @returns Ô chọn và popup quản lý chủ đề theo quyền.
 */
export function ReminderTopicSelect({
  id,
  value,
  onChange,
  disabled = false,
  invalid = false,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const t = useTranslations("workspace.reminders");
  const tm = useTranslations("workspace.reminders.topicManager");
  const tc = useTranslations("common.inlineLookup");
  const mgr = useReminderTopicManager(onChange, value);
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <SelectField
          id={id}
          value={value || "__none__"}
          onValueChange={(next) => onChange(next === "__none__" ? "" : next)}
          disabled={disabled || mgr.isLoading}
          invalid={invalid}
          searchable
          options={[
            { value: "__none__", label: t("topicNone") },
            ...mgr.topics.map((topic) => ({
              value: topic.id,
              label: topic.name,
              color: topic.color,
            })),
          ]}
        />
      </div>
      <InlineLookupManager
        label={t("fields.topic")}
        open={mgr.dialogOpen}
        editingId={mgr.editing?.id}
        onOpenChange={(open) => (open ? mgr.openDialog() : mgr.closeDialog())}
        can={{
          read: mgr.canRead,
          create: mgr.canCreate,
          update: mgr.canUpdate,
          delete: mgr.canDelete,
        }}
        entries={mgr.topics.map((topic) => ({
          ...topic,
          isActive: true,
          canUpdate: mgr.canUpdate,
          canDelete: mgr.canDelete,
        }))}
        selectedId={value}
        disabled={disabled}
        pending={mgr.isSaving || mgr.isDeleting}
        isLoading={mgr.isLoading}
        loadError={mgr.isError}
        onRetry={mgr.refetch}
        onCreate={mgr.resetEditor}
        onEdit={(entry) => {
          const topic = mgr.topics.find((topic) => topic.id === entry.id);
          if (topic) mgr.startEdit(topic);
        }}
        onDelete={(entry) => {
          const topic = mgr.topics.find((topic) => topic.id === entry.id);
          if (topic) mgr.openDelete(topic);
        }}
        onSelect={(entry) => onChange(entry.id)}
      >
        <Form
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void mgr.submitTopic();
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor={`${id}-topic-name`}>{tm("nameLabel")}</Label>
            <Input
              id={`${id}-topic-name`}
              value={mgr.name}
              maxLength={80}
              required
              autoFocus
              readOnly={mgr.isSaving || (mgr.editing ? !mgr.canUpdate : !mgr.canCreate)}
              onChange={(event) => mgr.setName(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-topic-color`}>{tm("colorLabel")}</Label>
            <div className="flex flex-wrap items-center gap-2">
              {REMINDER_TOPIC_COLORS.map((color) => (
                <Button
                  key={color}
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10"
                  aria-label={color}
                  aria-pressed={mgr.color === color}
                  disabled={mgr.isSaving}
                  onClick={() => mgr.setColor(color)}
                >
                  <span className="size-5 rounded-full" style={{ backgroundColor: color }} />
                </Button>
              ))}
              <Input
                id={`${id}-topic-color`}
                type="color"
                value={mgr.color}
                disabled={mgr.isSaving}
                onChange={(event) => mgr.setColor(event.target.value)}
                className="h-10 w-14 cursor-pointer p-1"
              />
            </div>
          </div>
          {mgr.formError ? (
            <p role="alert" className="text-destructive text-sm">
              {mgr.formError}
            </p>
          ) : null}
          <FormActions>
            <Button
              type="button"
              variant="outline"
              disabled={mgr.isSaving}
              onClick={mgr.closeDialog}
            >
              {tm("closeButton")}
            </Button>
            <FormSubmitButton
              disabled={mgr.isSaving || (mgr.editing ? !mgr.canUpdate : !mgr.canCreate)}
            >
              {mgr.editing ? tm("saveButton") : tm("addButton")}
            </FormSubmitButton>
          </FormActions>
        </Form>
      </InlineLookupManager>
      <ConfirmDialog
        open={Boolean(mgr.deletingTopic)}
        onOpenChange={(open) => {
          if (!open) mgr.setDeletingTopic(null);
        }}
        title={tc("deleteTitle", { name: mgr.deletingTopic?.name ?? "" })}
        description={mgr.deleteError || tc("deleteDescription")}
        confirmLabel={tc("delete")}
        isPending={mgr.isDeleting}
        onConfirm={() => void mgr.removeTopic()}
      />
    </div>
  );
}
