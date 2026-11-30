"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";

import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { isApiError } from "@/shares/lib/api/api-error";
import { keysToCamel } from "@/shares/lib/api/case-conversion";

import type { InlineLookupEntry, InlineLookupSelectProps } from "../inline-lookup-select.types";

/** State tạo/xem/sửa/xóa danh mục; callback dữ liệu do hook của module cung cấp. */
export function useInlineLookupSelect(props: InlineLookupSelectProps) {
  const nameElement = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useCallback((node: HTMLInputElement | null) => {
    nameElement.current = node;
  }, []);
  const focusName = () => {
    queueMicrotask(() => nameElement.current?.focus());
  };
  const t = useTranslations("common.inlineLookup");
  const errorMessage = useApiErrorMessage();
  const [mode, setMode] = useState<"create" | "view" | "edit" | null>(null);
  const [editingEntry, setEditingEntry] = useState<InlineLookupEntry | null>(null);
  const [deleteEntry, setDeleteEntry] = useState<InlineLookupEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [replacementId, setReplacementId] = useState("");
  const [replacementAvailable, setReplacementAvailable] = useState(false);
  const [pending, setPending] = useState(false);
  const [name, setName] = useState("");
  const [semanticCode, setSemanticCode] = useState("");
  const [defaultManageUrl, setDefaultManageUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const open = (next: NonNullable<typeof mode>, target?: InlineLookupEntry) => {
    const entry = next === "create" ? null : (target ?? props.selected);
    setEditingEntry(entry ?? null);
    setName(entry?.name ?? "");
    setSemanticCode(
      entry?.semanticCode ?? props.defaultSemanticCode ?? props.semanticOptions?.[0]?.value ?? "",
    );
    setDefaultManageUrl(entry?.defaultManageUrl ?? "");
    setIsActive(entry?.isActive ?? true);
    setError("");
    setFieldErrors({});
    setMode(next);
    if (!editingEntry) focusName();
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (
      mode === "view" ||
      pending ||
      (mode === "edit" ? !props.can.update || editingEntry?.canUpdate === false : !props.can.create)
    )
      return;
    if (!name.trim()) {
      setFieldErrors({ name: t("nameRequired") });
      return;
    }
    setPending(true);
    setError("");
    setFieldErrors({});
    try {
      const entry = await props.onSave(
        { name: name.trim(), isActive, semanticCode, defaultManageUrl },
        mode === "edit" ? editingEntry?.id : undefined,
      );
      props.onSaved(entry, mode === "edit" ? editingEntry?.id : undefined);
      open("create");
    } catch (failure) {
      const fields = isApiError(failure)
        ? keysToCamel<Record<string, string>>(failure.fieldErrors())
        : {};
      setFieldErrors(fields);
      if (!fields.name && !fields.defaultManageUrl) setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  };
  const remove = async () => {
    if (!deleteEntry || pending || !props.can.delete || deleteEntry.canDelete === false) return;
    setPending(true);
    setError("");
    try {
      if (replacementId && props.onReplace) {
        await props.onReplace(deleteEntry.id, replacementId);
        props.onReplaced?.(deleteEntry.id, replacementId);
      } else {
        await props.onDelete(deleteEntry.id);
        props.onDeleted(deleteEntry.id);
      }
      setDeleting(false);
    } catch (failure) {
      setReplacementAvailable(isApiError(failure) && failure.status === 409);
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  };
  return {
    editingEntry,
    nameInputRef,
    replacementId,
    setReplacementId,
    replacementAvailable,
    deleteEntry,
    openDelete: (entry?: InlineLookupEntry) => {
      setDeleteEntry(entry ?? props.selected ?? null);
      setDeleting(true);
      setError("");
      setReplacementId("");
      setReplacementAvailable(false);
    },
    mode,
    setMode,
    deleting,
    setDeleting,
    pending,
    name,
    setName,
    semanticCode,
    setSemanticCode,
    defaultManageUrl,
    setDefaultManageUrl,
    isActive,
    setIsActive,
    error,
    fieldErrors,
    open,
    submit,
    remove,
  };
}
