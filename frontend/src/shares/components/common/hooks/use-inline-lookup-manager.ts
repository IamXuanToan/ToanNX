"use client";

import { useRef } from "react";
import type { InlineLookupManagerProps } from "../inline-lookup-manager.types";
import type { InlineLookupEntry } from "../inline-lookup-select.types";

/**
 * Điều khiển tab cục bộ trong popup và khôi phục focus tại nút cộng.
 *
 * @param props - Contract điều khiển popup quản lý danh mục.
 * @returns Tab hiện tại, thao tác mở/sửa và callback trả focus.
 */
export function useInlineLookupManager(props: InlineLookupManagerProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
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
  return { triggerRef, open, edit, restoreFocus };
}
