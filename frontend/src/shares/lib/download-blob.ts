/**
 * Tải Blob qua URL tạm và thu hồi URL sau khi trình duyệt bắt đầu tải.
 *
 * @param blob - Nội dung file đã nhận thành công từ service.
 * @param filename - Tên file tải xuống; caller dùng tên cố định hoặc tên đã được kiểm tra.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
