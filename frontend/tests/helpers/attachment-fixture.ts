import type { Attachment } from "@/modules/system/types/attachment.types";

/**
 * Tạo metadata tệp riêng tư giả đầy đủ cho test form, không tạo file hoặc đọc nội dung.
 * @param id - ID dễ nhận diện của tệp trong case test, mặc định file-a.
 * @returns Metadata chỉ có đường dẫn API kiểm quyền, không có URL storage hoặc bí mật.
 */
export function attachmentFixture(id = "file-a"): Attachment {
  return {
    id,
    url: `/api/v1/system/attachments/${id}/content`,
    visibility: "private",
    originalName: `qa-${id}.pdf`,
    altText: "",
    contentType: "application/pdf",
    size: 10,
    createdAt: "2026-12-03T00:00:00Z",
    createdById: "owner",
    uploaderName: "QA (qa)",
    folderId: null,
    folderName: "",
  };
}
