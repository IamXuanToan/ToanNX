import { FileAccessGate } from "../../components/attachment/file-access-gate";

/**
 * Trang mở tệp qua bước kiểm quyền phía client.
 *
 * @param props - Id file.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @returns Màn mở file riêng tư theo quyền.
 */
export function FileAccessView({ id }: { id: string }) {
  return <FileAccessGate id={id} />;
}
