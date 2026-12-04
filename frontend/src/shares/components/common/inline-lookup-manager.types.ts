import type { ReactNode } from "react";
import type { InlineLookupEntry, InlineLookupSelectProps } from "./inline-lookup-select.types";

/** Contract popup quản lý chung, form tài nguyên được truyền vào để giữ đầy đủ nghiệp vụ. */
export type InlineLookupManagerProps = {
  label: string;
  open: boolean;
  editingId?: string;
  triggerTestId?: string;
  dialogTestId?: string;
  onOpenChange: (open: boolean) => void;
  can: InlineLookupSelectProps["can"];
  entries: InlineLookupEntry[];
  selectedId?: string;
  disabled?: boolean;
  pending?: boolean;
  isLoading?: boolean;
  loadError?: boolean;
  /** Tải lại danh sách tại chỗ sau lỗi; giữ form và dòng đang sửa. */
  onRetry?: () => void;
  onCreate: () => void;
  onEdit: (entry: InlineLookupEntry) => void;
  onDelete: (entry: InlineLookupEntry) => void;
  onSelect?: (entry: InlineLookupEntry) => void;
  children: ReactNode;
};
