"use client";

import { useState } from "react";

import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";

import { useDeletePlatform } from "../../../hooks/use-delete-platform";
import { useFinanceRoutes } from "../../../hooks/use-finance-routes";
import { usePlatformOptions } from "../../../hooks/use-platform-options";
import { PLATFORM_PERMISSIONS } from "../../../permissions/platform-permission";
import { RULE_PERMISSIONS } from "../../../permissions/rule-permission";
import type { Platform, PlatformSelectProps } from "../../../types/platform.types";

/** CRUD tại ô chọn, không điều hướng mất form thu nhập đang nhập. */
export function usePlatformSelect(props: PlatformSelectProps) {
  const user = useCurrentUser();
  const ownerId = props.ownerId ?? user.data?.user.id;
  const canRead = usePermission(PLATFORM_PERMISSIONS.read);
  const canCreate = usePermission(PLATFORM_PERMISSIONS.create);
  const canUpdate = usePermission(PLATFORM_PERMISSIONS.update);
  const canDelete = usePermission(PLATFORM_PERMISSIONS.delete);
  const canReadRules = usePermission(RULE_PERMISSIONS.read);
  const canCreateRule = usePermission(RULE_PERMISSIONS.create);
  const canUpdateRule = usePermission(RULE_PERMISSIONS.update);
  const canDeleteRule = usePermission(RULE_PERMISSIONS.delete);
  const options = usePlatformOptions(Boolean(ownerId));
  const remove = useDeletePlatform();
  const routes = useFinanceRoutes();
  const errorMessage = useApiErrorMessage();
  const [isSaving, setIsSaving] = useState(false);
  const [mode, setMode] = useState<"create" | "view" | "edit" | null>(null);
  const [editingEntry, setEditingEntry] = useState<Platform | undefined>();
  const [deleteEntry, setDeleteEntry] = useState<Platform | undefined>();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const selected = options.data?.find((entry) => entry.id === props.value);
  const onSaved = (entry: Platform) => {
    setIsSaving(false);
    if (mode === "create" || editingEntry?.id === props.value) props.onValueChange(entry.id);
    setMode(null);
  };
  const onDelete = async () => {
    if (!deleteEntry || !canDelete) return;
    try {
      await remove.mutateAsync(deleteEntry.id);
      if (deleteEntry.id === props.value) props.onValueChange("");
      setDeleting(false);
    } catch (failure) {
      setError(errorMessage(failure));
    }
  };
  return {
    ownerId,
    isSaving,
    setIsSaving,
    options,
    selected,
    editingEntry,
    deleteEntry,
    openCreate: () => {
      setEditingEntry(undefined);
      setMode("create");
    },
    openEdit: (id: string) => {
      setEditingEntry(options.data?.find((entry) => entry.id === id));
      setMode("edit");
    },
    openDelete: (id: string) => {
      setDeleteEntry(options.data?.find((entry) => entry.id === id));
      setError("");
      setDeleting(true);
    },
    mode,
    setMode,
    deleting,
    setDeleting,
    onSaved,
    onDelete,
    error,
    isDeleting: remove.isPending,
    can: {
      read: canRead,
      create: canCreate,
      update: canUpdate,
      delete: canDelete,
    },
    rulePermissions: { canReadRules, canCreateRule, canUpdateRule, canDeleteRule },
    fullHref: editingEntry ? routes.platformDetail(editingEntry.id) : routes.platforms,
  };
}
