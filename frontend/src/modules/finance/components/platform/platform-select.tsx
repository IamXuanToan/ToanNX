"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { ConfirmDialog } from "@/shares/components/common/confirm-dialog";
import { InlineLookupManager } from "@/shares/components/common/inline-lookup-manager";
import { SelectField } from "@/shares/components/common/select-field";

import type { PlatformSelectProps } from "../../types/platform.types";
import { usePlatformSelect } from "./hooks/use-platform-select";
import { PlatformForm } from "./platform-form";

/** Ô chọn nền tảng có nút CRUD ngay cạnh, tái sử dụng form đầy đủ. */
export function PlatformSelect(props: PlatformSelectProps) {
  const t = useTranslations("common.inlineLookup");
  const state = usePlatformSelect(props);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="min-w-32 flex-1">
          <SelectField
            id={props.id}
            value={props.value}
            onValueChange={props.onValueChange}
            options={[
              { value: "", label: props.emptyLabel },
              ...(state.options.data ?? []).map((entry) => ({
                value: entry.id,
                label: entry.name,
                disabled: !entry.isActive && entry.id !== props.value,
              })),
            ]}
            disabled={props.disabled}
            invalid={props.invalid}
            searchable
          />
        </div>
        <InlineLookupManager
          label={props.label}
          can={state.can}
          open={state.mode !== null}
          onOpenChange={(open) => {
            if (!open && !state.isSaving) state.setMode(null);
          }}
          entries={state.options.data ?? []}
          selectedId={props.value}
          disabled={props.disabled}
          pending={state.isDeleting || state.isSaving}
          isLoading={state.options.isLoading}
          loadError={state.options.isError}
          onCreate={state.openCreate}
          onEdit={(entry) => state.openEdit(entry.id)}
          onDelete={(entry) => state.openDelete(entry.id)}
          onSelect={(entry) => props.onValueChange(entry.id)}
        >
          {state.mode ? (
            <PlatformForm
              key={`${state.mode}-${state.editingEntry?.id ?? "new"}`}
              platform={state.mode === "create" ? undefined : state.editingEntry}
              ownerId={state.ownerId}
              onPendingChange={state.setIsSaving}
              disabled={state.mode === "view"}
              onSaved={state.onSaved}
              onCancel={() => state.setMode(null)}
              {...state.rulePermissions}
            />
          ) : null}
          <Link
            href={state.fullHref as never}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary mt-4 inline-flex min-h-10 items-center text-sm underline"
          >
            {t("openFullPage")}
          </Link>
        </InlineLookupManager>
      </div>
      {state.options.isError ? (
        <p role="alert" className="text-destructive text-sm">
          {t("loadError")}
        </p>
      ) : null}
      <ConfirmDialog
        open={state.deleting}
        onOpenChange={state.setDeleting}
        title={t("deleteTitle", { name: state.deleteEntry?.name ?? "" })}
        description={state.error || t("deleteDescription")}
        confirmLabel={t("delete")}
        isPending={state.isDeleting}
        onConfirm={() => void state.onDelete()}
      />
    </div>
  );
}
