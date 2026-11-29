"use client";

import { cn } from "cn";
import { useTranslations } from "next-intl";

import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";

import { InlineLookupManager } from "./inline-lookup-manager";
import { ConfirmDialog } from "./confirm-dialog";
import { Form } from "./form";
import { FormSubmitButton } from "./form-submit-button";
import { useInlineLookupSelect } from "./hooks/use-inline-lookup-select";
import type { InlineLookupSelectProps } from "./inline-lookup-select.types";
import { SelectField } from "./select-field";

/** Ô chọn có nút CRUD tại chỗ, dùng đúng quyền của danh mục độc lập với form cha. */
export function InlineLookupSelect(props: InlineLookupSelectProps) {
  const t = useTranslations("common.inlineLookup");
  const ta = useTranslations("common.actions");
  const {
    mode,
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
              "grid items-end gap-3",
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
              />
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
                />
              </div>
            ) : null}
            {error ? (
              <p role="alert" className="text-destructive text-sm sm:col-span-full">
                {error}
              </p>
            ) : null}
            <div className="flex items-end justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => open("create")}
              >
                {t("create")}
              </Button>
              {mode !== "view" ? (
                <FormSubmitButton isSubmitting={pending}>{ta("save")}</FormSubmitButton>
              ) : null}
            </div>
          </Form>
        </InlineLookupManager>
      </div>
      {props.loadError ? (
        <p role="alert" className="text-destructive text-sm">
          {t("loadError")}
        </p>
      ) : null}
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
