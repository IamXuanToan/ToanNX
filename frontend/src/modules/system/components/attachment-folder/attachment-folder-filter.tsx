"use client";

import { useTranslations } from "next-intl";

import { FilterSelect } from "@/shares/components/common/filter-select";
import { ErrorState } from "@/shares/components/errors/error-state";

import { UNFILED_FOLDER } from "../../constants/media-types";
import { useAttachmentFolders } from "../../hooks/use-attachment-folders";
import { folderPath } from "../../utils/folder-path";

/**
 * Lọc tệp theo cây trong phạm vi được đọc, luôn cho chọn chưa phân loại.
 *
 * @param props - Quyền đọc hiện tại, lựa chọn, callback và phạm vi người tạo.
 * @param props.canRead - Cờ quyền `canRead` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.scope - Phạm vi dữ liệu hoặc nhóm khóa cache hiện tại.
 * @returns Bộ lọc nhiều thư mục; không hiển thị cache cây khi đã mất quyền đọc.
 */
export function AttachmentFolderFilter({
  canRead,
  value,
  onChange,
  disabled,
  scope,
}: {
  canRead: boolean;
  value: readonly string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  scope?: readonly string[];
}) {
  const t = useTranslations("system.attachment");
  const query = useAttachmentFolders(canRead, scope);
  // enabled=false vẫn giữ cache của React Query; quyền hiện tại phải chặn cả dữ liệu cũ.
  const folders = canRead ? (query.data ?? []) : [];
  if (canRead && query.isError) return <ErrorState onRetry={() => query.refetch()} />;
  return (
    <FilterSelect
      label={t("folder")}
      value={value}
      onValueChange={onChange}
      disabled={disabled || (canRead && query.isPending)}
      searchable
      options={[
        { value: UNFILED_FOLDER, label: t("unfiled") },
        ...folders.map((folder) => ({
          value: folder.id,
          label: folderPath(folder, folders),
          description: t("folderCount", { count: folder.fileCount }),
        })),
      ]}
    />
  );
}
