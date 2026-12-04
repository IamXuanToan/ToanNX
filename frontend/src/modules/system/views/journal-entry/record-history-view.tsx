import type { MessageKey } from "@/shares/types/navigation.types";

import { RecordHistory } from "../../components/journal-entry/record-history";

/**
 * Lịch sử thay đổi của một bản ghi, ghép vào trang chi tiết của module khác qua slot `history`.
 *
 * @param props - Path `…/{id}/history` và tiền tố nhãn field.
 * @param props.path - Đường dẫn hoặc khóa truy cập tới dữ liệu cần xử lý.
 * @param props.fieldPrefix - Tiền tố khóa dịch tương ứng trường model trong lịch sử.
 * @returns Card lịch sử.
 */
export function RecordHistoryView({
  path,
  fieldPrefix,
}: {
  path: string;
  fieldPrefix: MessageKey;
}) {
  return <RecordHistory path={path} fieldPrefix={fieldPrefix} />;
}
