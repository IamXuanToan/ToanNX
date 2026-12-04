"use client";

import { cn } from "cn";
import { useTranslations } from "next-intl";

import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { ErrorState } from "@/shares/components/errors/error-state";

import { InlineLookupManager } from "./inline-lookup-manager";
import { ConfirmDialog } from "./confirm-dialog";
import { Form } from "./form";
import { FormSubmitButton } from "./form-submit-button";
import { useInlineLookupSelect } from "./hooks/use-inline-lookup-select";
import type { InlineLookupSelectProps } from "./inline-lookup-select.types";
import { SelectField } from "./select-field";

/**
 * Ghép ô chọn với popup CRUD dùng quyền danh mục độc lập với quyền form cha.
 *
 * @param props - Danh mục DB, callback CRUD/chọn, quyền, nháp và trạng thái query.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.placeholder - Nội dung gợi ý khi control chưa có giá trị.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.options - Cấu hình tùy chọn cho thao tác hoặc hook.
 * @param props.selected - Tập giá trị hoặc bản ghi đang được chọn.
 * @param props.onValueChange - Chọn giá trị DB hiện có, không gửi form cha.
 * @param props.onSave - Lưu nháp; id có giá trị khi sửa và chỉ resolve sau khi API lưu thành công.
 * @param props.onDelete - Xóa đúng UUID nguồn, reject để giữ xác nhận và cho phép thử lại.
 * @param props.onSaved - Đồng bộ lựa chọn sau lưu; editedId phân biệt thêm mới với sửa một dòng khác.
 * @param props.onDeleted - Bỏ lựa chọn nếu dòng đang chọn vừa bị API xóa.
 * @param props.onReplace - Thay thế tham chiếu rồi xóa nguồn trong transaction API.
 * @param props.onReplaced - Đồng bộ form sau khi API xác nhận thay thế thành công.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.isLoading - Cờ truy vấn dữ liệu đang tải.
 * @param props.onRetry - Tải lại danh mục sau lỗi; không reset nháp hoặc gửi form cha.
 * @param props.can - Các quyền cập nhật/xóa dùng để khóa nút thao tác theo bản ghi.
 * @param props.entries - Các mục danh mục hoặc bản ghi cần hiển thị trong danh sách hiện tại.
 * @param props.replacementOptions - Các mục được phép chọn làm đích thay thế tham chiếu.
 * @param props.semanticOptions - Các lựa chọn theo mã nghiệp vụ để đối chiếu giá trị danh mục.
 * @param props.defaultSemanticCode - Mã nghiệp vụ mặc định khi nơi sử dụng chưa cung cấp lựa chọn riêng.
 * @param props.showManageUrl - Cờ hiển thị liên kết tới trang quản lý danh mục.
 * @param props.nameMaxLength - Số ký tự tối đa của tên mục danh mục khi tạo hoặc chỉnh sửa inline.
 * @param props.loadError - Cờ tải dữ liệu danh mục thất bại để hiển thị trạng thái lỗi.
 * @returns Ô chọn có search, một nút quản lý, lỗi/thử lại và xác nhận xóa/thay thế.
 */
export function InlineLookupSelect(props: InlineLookupSelectProps) {
  const t = useTranslations("common.inlineLookup");
  const {
    mode,
    editingEntry,
    pending,
    setMode,
    open,
    openDelete,
    submit,
    name,
    nameInputRef,
    setName,
    defaultManageUrl,
    setDefaultManageUrl,
    error,
    fieldErrors,
    deleting,
    setDeleting,
    deleteEntry,
    replacementId,
    remove,
    replacementAvailable,
    setReplacementId,
  } = useInlineLookupSelect(props);
  const locked = mode === "view" || (mode === "edit" ? !props.can.update : !props.can.create);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="min-w-32 flex-1">
          <SelectField
            id={props.id}
            placeholder={props.placeholder}
            value={props.value}
            onValueChange={props.onValueChange}
            options={props.options}
            disabled={props.disabled || props.isLoading}
            invalid={props.invalid}
            searchable
          />
        </div>
        <InlineLookupManager
          label={props.label}
          open={mode !== null}
          editingId={mode === "edit" ? editingEntry?.id : undefined}
          onOpenChange={(open) => {
            if (!open && !pending) setMode(null);
          }}
          can={props.can}
          entries={props.entries}
          selectedId={props.selected?.id}
          disabled={props.disabled}
          pending={pending}
          isLoading={props.isLoading}
          loadError={props.loadError}
          onRetry={props.onRetry}
          onCreate={() => open("create")}
          onEdit={(entry) => open("edit", entry)}
          onDelete={openDelete}
          onSelect={(entry) =>
            props.onValueChange(
              props.options.find(
                (option) => option.value === entry.id || option.value === `ref:${entry.id}`,
              )?.value ?? entry.id,
            )
          }
        >
          <Form
            onSubmit={(event) => void submit(event)}
            className={cn(
              "grid items-start gap-3",
              props.showManageUrl
                ? "sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                : "sm:grid-cols-[minmax(0,1fr)_auto]",
            )}
          >
            <div className="space-y-2">
              <Label htmlFor={`${props.id}-lookup-name`}>{t("name")}</Label>
              <Input
                id={`${props.id}-lookup-name`}
                value={name}
                maxLength={props.nameMaxLength ?? 100}
                required
                ref={nameInputRef}
                readOnly={locked || pending}
                onChange={(event) => setName(event.target.value)}
                autoComplete="off"
                autoFocus
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? `${props.id}-lookup-name-error` : undefined}
              />
              {fieldErrors.name ? (
                <p
                  id={`${props.id}-lookup-name-error`}
                  role="alert"
                  className="text-destructive text-sm"
                >
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>
            {props.showManageUrl ? (
              <div className="space-y-2">
                <Label htmlFor={`${props.id}-lookup-url`}>{t("manageUrl")}</Label>
                <Input
                  id={`${props.id}-lookup-url`}
                  type="url"
                  value={defaultManageUrl}
                  maxLength={2048}
                  onChange={(event) => setDefaultManageUrl(event.target.value)}
                  readOnly={locked || pending}
                  placeholder="https://example.com/billing"
                  aria-invalid={Boolean(fieldErrors.defaultManageUrl)}
                  aria-describedby={
                    fieldErrors.defaultManageUrl ? `${props.id}-lookup-url-error` : undefined
                  }
                />
                {fieldErrors.defaultManageUrl ? (
                  <p
                    id={`${props.id}-lookup-url-error`}
                    role="alert"
                    className="text-destructive text-sm"
                  >
                    {fieldErrors.defaultManageUrl}
                  </p>
                ) : null}
              </div>
            ) : null}
            {error ? (
              <p role="alert" className="text-destructive text-sm sm:col-span-full">
                {error}
              </p>
            ) : null}
            {mode !== "edit" ? (
              <div className="flex items-end justify-end gap-2 sm:pt-7">
                {mode === "view" && props.can.create ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    onClick={() => open("create")}
                  >
                    {t("create")}
                  </Button>
                ) : null}
                {mode !== "view" ? (
                  <FormSubmitButton isSubmitting={pending}>{t("create")}</FormSubmitButton>
                ) : null}
              </div>
            ) : null}
          </Form>
        </InlineLookupManager>
      </div>
      {props.loadError ? <ErrorState title={t("loadError")} onRetry={props.onRetry} /> : null}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t("deleteTitle", { name: deleteEntry?.name ?? "" })}
        description={error || t("deleteDescription")}
        confirmLabel={replacementId ? t("replaceAndDelete") : t("delete")}
        isPending={pending}
        onConfirm={() => void remove()}
      >
        {replacementAvailable &&
        props.can.update &&
        props.onReplace &&
        props.replacementOptions?.length ? (
          <div className="space-y-2">
            <Label htmlFor={`${props.id}-replacement`}>{t("replacement")}</Label>
            <SelectField
              id={`${props.id}-replacement`}
              value={replacementId}
              onValueChange={setReplacementId}
              disabled={pending}
              options={props.replacementOptions?.filter(
                (option) => option.value !== deleteEntry?.id,
              )}
              searchable
            />
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
