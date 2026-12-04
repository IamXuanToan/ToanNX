/**
 * Form nhập nội dung chương truyện (`ChapterForm`).
 */

"use client";

import { useTranslations } from "next-intl";

import { Form } from "@/shares/components/common/form";
import { FormField } from "@/shares/components/common/form-field";
import { FormActions } from "@/shares/components/common/form-actions";
import { FormBackButton } from "@/shares/components/common/form-back-button";
import { FormSection } from "@/shares/components/common/form-section";
import { FormSubmitButton } from "@/shares/components/common/form-submit-button";
import { FormLayout } from "@/shares/components/common/form-layout";
import { NumberInput } from "@/shares/components/common/number-input";
import { SelectField } from "@/shares/components/common/select-field";
import { SlugInput } from "@/shares/components/common/slug-input";
import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { Textarea } from "@/shares/components/ui/textarea";
import { Switch } from "@/shares/components/ui/switch";

import { NOVEL_ROUTES } from "../../constants/routes";
import type { ChapterDetail, ChapterListItem } from "../../types/chapter.types";
import { useChapterForm } from "./hooks/use-chapter-form";

/**
 * Form chương truyện.
 *
 * @param props - Chi tiết chương, novelId, trạng thái disabled, callback lưu và hủy.
 * @param props.chapter - Chương truyện được chọn để hiển thị hoặc thao tác.
 * @param props.novelId - Khóa chính truyện liên quan tới danh sách chương hoặc lịch sử.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @param props.onSaved - Callback: đồng bộ dữ liệu và đóng trạng thái chỉnh sửa sau khi lưu thành công.
 * @param props.onCancel - Callback: hủy thao tác hiện tại và khôi phục trạng thái giao diện liên quan.
 * @returns Khối form hoàn chỉnh.
 */
export function ChapterForm({
  chapter,
  novelId,
  disabled = false,
  onSaved,
  onCancel,
}: {
  chapter?: ChapterDetail | ChapterListItem;
  novelId?: string;
  disabled?: boolean;
  onSaved?: (chapter: ChapterDetail | ChapterListItem) => unknown;
  onCancel?: () => void;
}) {
  const t = useTranslations("novel.chapters");
  const tActions = useTranslations("common.actions");
  const state = useChapterForm({ chapter, novelId, onSaved });
  const { form, onSubmit, isSubmitting } = state;
  const locked = disabled || isSubmitting;
  const rootError = form.formState.errors.root?.message;

  return (
    <Form onSubmit={onSubmit} className="space-y-6">
      {rootError ? (
        <p role="alert" className="text-destructive text-sm">
          {rootError}
        </p>
      ) : null}

      <FormLayout>
        <FormSection title={t("sections.general")}>
          <FormField control={form.control} name="novelId" label={t("fields.novel")} required>
            {(field) => (
              <SelectField
                id={field.id}
                value={field.value}
                onValueChange={field.onChange}
                options={state.novelOptions}
                placeholder={t("fields.novelPlaceholder")}
                disabled={
                  locked || Boolean(chapter) || Boolean(novelId) || state.novelOptionsLoading
                }
                invalid={field["aria-invalid"]}
              />
            )}
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-1">
              <FormField
                control={form.control}
                name="chapterNumber"
                label={t("fields.chapterNumber")}
                required
              >
                {(field) => (
                  <NumberInput
                    id={field.id}
                    aria-invalid={field["aria-invalid"]}
                    aria-describedby={field["aria-describedby"]}
                    value={field.value}
                    onChange={(val) => field.onChange(typeof val === "number" ? val : 1)}
                    disabled={locked}
                    min={1}
                    integer
                  />
                )}
              </FormField>
            </div>
            <div className="sm:col-span-3">
              <FormField control={form.control} name="title" label={t("fields.title")} required>
                {(field) => (
                  <Input
                    {...field}
                    placeholder={t("fields.titlePlaceholder")}
                    disabled={locked}
                    autoFocus
                  />
                )}
              </FormField>
            </div>
          </div>

          <FormField control={form.control} name="slug" label={t("fields.slug")}>
            {(field) => (
              <SlugInput
                id={field.id}
                aria-invalid={field["aria-invalid"]}
                value={field.value ?? ""}
                onChange={field.onChange}
                placeholder={t("fields.slugPlaceholder")}
                disabled={locked}
              />
            )}
          </FormField>

          <FormField control={form.control} name="content" label={t("fields.content")} required>
            {(field) => (
              <Textarea
                {...field}
                value={field.value ?? ""}
                placeholder={t("fields.contentPlaceholder")}
                disabled={locked}
                rows={14}
                className="font-mono text-sm leading-relaxed"
              />
            )}
          </FormField>
          <FormField control={form.control} name="isPublished" label={t("fields.isPublished")}>
            {(field) => (
              <Switch
                id={field.id}
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={locked}
              />
            )}
          </FormField>
        </FormSection>

        <FormActions>
          {onCancel ? (
            <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
              {tActions("cancel")}
            </Button>
          ) : (
            <FormBackButton href={NOVEL_ROUTES.adminChapters} />
          )}
          {disabled ? null : (
            <FormSubmitButton isSubmitting={isSubmitting}>
              {chapter ? tActions("save") : tActions("create")}
            </FormSubmitButton>
          )}
        </FormActions>
      </FormLayout>
    </Form>
  );
}
