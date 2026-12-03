"use client";

import { useTranslations } from "next-intl";
import { InlineLookupManager } from "@/shares/components/common/inline-lookup-manager";
import { ConfirmDialog } from "@/shares/components/common/confirm-dialog";
import { SelectField } from "@/shares/components/common/select-field";
import { ErrorState } from "@/shares/components/errors/error-state";
import type { PagePath } from "../../types/page-path.types";
import { PagePathForm } from "./page-path-form";
import { usePagePathSelect } from "./hooks/use-page-path-select";

/**
 * Ô chọn đường dẫn có một nút cộng mở common Thêm/Danh sách, dùng lại PagePathForm đầy đủ.
 *
 * @param props - Giá trị chọn, danh mục, quyền và callback của form cha.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.paths - Các đường dẫn giữa được dùng cho trang tùy chỉnh.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.canCreate - Cờ quyền `canCreate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.isLoading - Query đang chờ tải; bỏ qua khi caller thiếu quyền read.
 * @param props.loadError - Query lỗi tải, không thay lựa chọn hiện có của form cha.
 * @param props.onRetry - Tải lại query danh mục tại chỗ, không gửi form cha.
 * @returns Ô chọn cùng shortcut quản lý chung.
 */
export function PagePathSelect({
  id,
  value,
  onChange,
  paths,
  disabled,
  invalid,
  canCreate,
  canUpdate,
  isLoading,
  loadError,
  onRetry,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  paths: PagePath[];
  disabled?: boolean;
  invalid?: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  /** Query đang chờ tải; bỏ qua khi caller thiếu quyền read. */
  isLoading?: boolean;
  /** Query lỗi tải, không thay lựa chọn hiện có của form cha. */
  loadError?: boolean;
  /** Tải lại query danh mục tại chỗ, không gửi form cha. */
  onRetry?: () => void;
}) {
  const t = useTranslations("utilities.customPages.pages");
  const tp = useTranslations("utilities.customPages.paths");
  const tc = useTranslations("common.inlineLookup");
  const state = usePagePathSelect(paths, value, onChange);
  return (
    <div className="space-y-2">
      <div className="flex min-w-0 items-center gap-2">
        <SelectField
          id={id}
          className="min-w-0 flex-1"
          value={value || undefined}
          onValueChange={onChange}
          disabled={disabled || (state.canRead && isLoading)}
          invalid={invalid}
          searchable
          options={paths.map((path) => ({
            value: path.id,
            label: `/${path.segment} — ${path.name}`,
            description: path.isActive ? path.description : t("pathInactive"),
            disabled: !path.isActive && path.id !== value,
          }))}
        />
        <InlineLookupManager
          label={tp("title")}
          open={state.dialog !== null}
          editingId={state.dialog === "edit" ? state.editing?.id : undefined}
          onOpenChange={(open) => {
            if (!open && !state.pending) state.closeDialog();
          }}
          can={{
            read: state.canRead,
            create: canCreate,
            update: canUpdate,
            delete: state.canDelete,
          }}
          entries={paths.map((path) => ({ ...path, name: `/${path.segment} — ${path.name}` }))}
          selectedId={value}
          disabled={disabled}
          pending={state.pending}
          isLoading={state.canRead && isLoading}
          loadError={state.canRead && loadError}
          onRetry={onRetry}
          onCreate={state.openCreate}
          onEdit={(entry) => state.openEdit(entry.id)}
          onDelete={(entry) => state.openDelete(entry.id)}
          onSelect={(entry) => onChange(entry.id)}
        >
          {state.dialog ? (
            <PagePathForm
              key={`${state.dialog}-${state.editing?.id ?? "new"}`}
              path={state.dialog === "edit" ? state.editing : undefined}
              onPendingChange={state.setIsSaving}
              onCancel={state.closeDialog}
              onSaved={state.onSaved}
            />
          ) : null}
        </InlineLookupManager>
      </div>
      {state.canRead && loadError ? <ErrorState title={tc("loadError")} onRetry={onRetry} /> : null}
      <ConfirmDialog
        open={Boolean(state.deleting)}
        onOpenChange={(open) => {
          if (!open) state.setDeleting(undefined);
        }}
        title={tc("deleteTitle", { name: state.deleting?.name ?? "" })}
        description={state.error || tc("deleteDescription")}
        confirmLabel={tc("delete")}
        isPending={state.pending}
        onConfirm={() => void state.onDelete()}
      />
    </div>
  );
}
