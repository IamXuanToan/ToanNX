"use client";

import { FileText, Paperclip, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

import { AttachmentPicker } from "@/modules/system/components/attachment/attachment-picker";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { ATTACHMENT_PERMISSIONS } from "@/modules/system/permissions/attachment-permission";
import type { Attachment } from "@/modules/system/types/attachment.types";
import { Button } from "@/shares/components/ui/button";

import type { InvoiceAttachment } from "../../types/invoice-attachment.types";
import { useInvoiceAttachmentsField } from "./hooks/use-invoice-attachments-field";

/**
 * File chứng từ: chọn nhiều từ Thư viện ở chế độ riêng tư (khóa), mở bằng URL có kiểm quyền.
 *
 * @param props - File đã chọn, thêm/bỏ, khóa sửa, lỗi.
 * @param props.files - Các file người dùng vừa chọn để upload.
 * @param props.onAdd - Callback cho tương tác `onAdd`, do component cha cung cấp.
 * @param props.onRemove - Callback cho tương tác `onRemove`, do component cha cung cấp.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.error - Lỗi nhận được từ request hoặc bước xử lý trước.
 * @returns Danh sách file + nút chọn.
 */
export function InvoiceAttachmentsField({
  files,
  onAdd,
  onRemove,
  disabled,
  error,
}: {
  files: InvoiceAttachment[];
  onAdd: (files: InvoiceAttachment[]) => void;
  onRemove: (id: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const t = useTranslations("finance.invoices");
  const canReadAttachments = usePermission(ATTACHMENT_PERMISSIONS.read);
  const state = useInvoiceAttachmentsField();
  /**
   * Giữ metadata tệp riêng tư cần cho hóa đơn, không đọc nội dung từ storage.
   *
   * @param file - Tệp đã được thư viện trả về với URL kiểm quyền.
   * @returns Metadata hiển thị và UUID để lưu liên kết chứng từ.
   */
  const toFile = (file: Attachment): InvoiceAttachment => ({
    id: file.id,
    url: file.url,
    visibility: file.visibility,
    originalName: file.originalName,
    contentType: file.contentType,
    size: file.size,
  });
  return (
    <div className="space-y-2">
      <ul className="space-y-1">
        {files.map((file) => (
          <li key={file.id} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
            <FileText className="text-muted-foreground size-4 shrink-0" aria-hidden />
            <Link
              href={file.url as never}
              target="_blank"
              rel="noreferrer"
              className="min-w-0 flex-1 truncate underline-offset-4 hover:underline"
            >
              {file.originalName || file.id}
            </Link>
            {disabled ? null : (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("removeFile")}
                onClick={() => onRemove(file.id)}
              >
                <X />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {disabled || !canReadAttachments ? null : (
        <Button type="button" variant="outline" onClick={() => state.setOpen(true)}>
          <Paperclip />
          {t("addFiles")}
        </Button>
      )}
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      {state.open ? (
        <AttachmentPicker
          canUpload={state.canUpload}
          accept={["DOCUMENT", "IMAGE"]}
          visibility="private"
          lockVisibility
          visibilityFilter="private"
          multiple
          onSelect={(file) => onAdd([toFile(file)])}
          onSelectMany={(selected) => onAdd(selected.map(toFile))}
          onClose={() => state.setOpen(false)}
        />
      ) : null}
    </div>
  );
}
