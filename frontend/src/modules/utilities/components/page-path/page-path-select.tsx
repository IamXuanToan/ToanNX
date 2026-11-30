"use client";

import { useTranslations } from "next-intl";
import { InlineLookupManager } from "@/shares/components/common/inline-lookup-manager";
import { ConfirmDialog } from "@/shares/components/common/confirm-dialog";
import { SelectField } from "@/shares/components/common/select-field";
import type { PagePath } from "../../types/page-path.types";
import { PagePathForm } from "./page-path-form";
import { usePagePathSelect } from "./hooks/use-page-path-select";

/**
 * Ô chọn đường dẫn có một nút cộng mở common Thêm/Danh sách, dùng lại PagePathForm đầy đủ.
 *
 * @param props - Giá trị chọn, danh mục, quyền và callback của form cha.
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
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  paths: PagePath[];
  disabled?: boolean;
  invalid?: boolean;
  canCreate: boolean;
  canUpdate: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages");
  const tp = useTranslations("utilities.customPages.paths");
  const tc = useTranslations("common.inlineLookup");
  const state = usePagePathSelect(paths, value, onChange);
  return (
    <div className="flex min-w-0 items-center gap-2">
      <SelectField
        id={id}
        className="min-w-0 flex-1"
        value={value || undefined}
        onValueChange={onChange}
        disabled={disabled}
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
        can={{ read: state.canRead, create: canCreate, update: canUpdate, delete: state.canDelete }}
        entries={paths.map((path) => ({ ...path, name: `/${path.segment} — ${path.name}` }))}
        selectedId={value}
        disabled={disabled}
        pending={state.pending}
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
