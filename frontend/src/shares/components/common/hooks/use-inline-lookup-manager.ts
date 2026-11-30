"use client";

import { useEffect, useRef } from "react";
import type { InlineLookupManagerProps } from "../inline-lookup-manager.types";
import type { InlineLookupEntry } from "../inline-lookup-select.types";

/**
 * Gửi form tại dòng đang sửa và khôi phục focus sau khi sửa hoặc đóng popup.
 *
 * @param props - Contract điều khiển popup quản lý danh mục.
 * @returns Ref nội dung, thao tác mở/sửa/lưu và callback trả focus.
 */
export function useInlineLookupManager(props: InlineLookupManagerProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const previousEditingId = useRef<string | undefined>(undefined);
  const previousPending = useRef(false);
  useEffect(() => {
    const previous = previousEditingId.current;
    const wasPending = previousPending.current;
    previousPending.current = Boolean(props.pending);
    if (!props.open) {
      previousEditingId.current = undefined;
      return;
    }
    if (props.pending) return;
    previousEditingId.current = props.editingId;
    if (props.editingId && props.editingId !== previous) {
      const input = bodyRef.current?.querySelector<HTMLInputElement>(
        '[data-lookup-editing="true"] input:not([type="hidden"])',
      );
      input?.focus();
      input?.select();
    } else if (!props.editingId && previous) {
      const row = Array.from(
        bodyRef.current?.querySelectorAll<HTMLElement>("[data-lookup-id]") ?? [],
      ).find((element) => element.dataset.lookupId === previous);
      row?.querySelector<HTMLButtonElement>("[data-lookup-edit]")?.focus();
    } else if (!props.editingId && wasPending) {
      bodyRef.current?.querySelector<HTMLInputElement>('input:not([type="hidden"])')?.focus();
    }
  }, [props.editingId, props.open, props.pending]);
  const save = () => {
    if (!props.pending && props.can.update) {
      const form = bodyRef.current?.querySelector<HTMLFormElement>(
        '[data-lookup-editing="true"] form',
      );
      form?.querySelector<HTMLInputElement>('input:not([type="hidden"])')?.focus();
      form?.requestSubmit();
    }
  };
  const open = () => {
    props.onCreate();
    props.onOpenChange(true);
  };
  const edit = (entry: InlineLookupEntry) => {
    props.onEdit(entry);
  };
  const restoreFocus = (event: Event) => {
    event.preventDefault();
    triggerRef.current?.querySelector("button")?.focus();
  };
  return { triggerRef, bodyRef, open, edit, save, restoreFocus };
}
