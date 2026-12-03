import type { SelectOption } from "./select-field";

/** Phần dữ liệu chung của danh mục được quản lý ngay cạnh ô chọn. */
export type InlineLookupEntry = {
  id: string;
  name: string;
  isActive: boolean;
  semanticCode?: string;
  defaultManageUrl?: string;
  color?: string;
  canUpdate?: boolean;
  canDelete?: boolean;
  description?: string;
};

/** Nháp các trường cơ bản; mã ngữ nghĩa/trạng thái giữ kín theo cấu hình adapter. */
export type InlineLookupInput = {
  name: string;
  isActive: boolean;
  semanticCode: string;
  defaultManageUrl: string;
};

/** Contract selector CRUD dùng chung; dữ liệu chỉ từ API, callback lưu phải trả bản ghi đã xác nhận. */
export type InlineLookupSelectProps = {
  id?: string;
  label: string;
  placeholder?: string;
  value: string;
  options: SelectOption[];
  selected?: InlineLookupEntry | null;
  entries: InlineLookupEntry[];
  /** Chọn giá trị DB hiện có, không gửi form cha. */
  onValueChange: (value: string) => void;
  /** Lưu nháp; id có giá trị khi sửa và chỉ resolve sau khi API lưu thành công. */
  onSave: (input: InlineLookupInput, id?: string) => Promise<InlineLookupEntry>;
  /** Xóa đúng UUID nguồn, reject để giữ xác nhận và cho phép thử lại. */
  onDelete: (id: string) => Promise<void>;
  /** Đồng bộ lựa chọn sau lưu; editedId phân biệt thêm mới với sửa một dòng khác. */
  onSaved: (entry: InlineLookupEntry, editedId?: string) => void;
  /** Bỏ lựa chọn nếu dòng đang chọn vừa bị API xóa. */
  onDeleted: (id: string) => void;
  replacementOptions?: SelectOption[];
  /** Thay thế tham chiếu rồi xóa nguồn trong transaction API. */
  onReplace?: (sourceId: string, replacementId: string) => Promise<void>;
  /** Đồng bộ form sau khi API xác nhận thay thế thành công. */
  onReplaced?: (sourceId: string, replacementId: string) => void;
  semanticOptions?: SelectOption[];
  defaultSemanticCode?: string;
  showManageUrl?: boolean;
  nameMaxLength?: number;
  disabled?: boolean;
  invalid?: boolean;
  isLoading?: boolean;
  loadError?: boolean;
  /** Tải lại danh mục sau lỗi; không reset nháp hoặc gửi form cha. */
  onRetry?: () => void;
  can: { read: boolean; create: boolean; update: boolean; delete: boolean };
};
