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
