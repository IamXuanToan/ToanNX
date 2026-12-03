"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";

import { useUploadAttachment } from "../../../hooks/use-upload-attachment";
import type { Attachment, AttachmentVisibility } from "../../../types/attachment.types";
import { type MediaKind, UNFILED_FOLDER, isAcceptedKind } from "../../../constants/media-types";
import { useAttachmentFolders } from "../../../hooks/use-attachment-folders";

/**
 * Dữ liệu gồm `id`, `name`, `status`, `error`, dùng trong phần xử lý tương ứng của module.
 */
type UploadJob = {
  id: string;
  name: string;
  status: "waiting" | "uploading" | "uploaded" | "failed";
  error?: string;
};

/**
 * Điều phối dữ liệu và các tương tác của giao diện file đính kèm.
 *
 * @param props - Chế độ upload và callback của nơi dùng.
 * @param props.accept - Các nhóm MIME hoặc loại file mà nơi sử dụng cho phép chọn.
 * @param props.visibility - Chế độ file công khai hoặc riêng tư theo contract của nơi sử dụng.
 * @param props.lockVisibility - Cờ khóa thay đổi chế độ công khai/riêng tư.
 * @param props.multiple - Cờ cho phép chọn nhiều phần tử.
 * @param props.onUploaded - Callback cho tương tác `onUploaded`, do component cha cung cấp.
 * @param props.onBusyChange - Callback cho tương tác `onBusyChange`, do component cha cung cấp.
 * @param props.canReadFolders - Cờ quyền `canReadFolders` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @returns Hàng đợi tuần tự, trạng thái từng tệp và
 * input.
 */
export function useAttachmentUpload({
  accept,
  visibility,
  lockVisibility,
  multiple,
  onUploaded,
  onBusyChange,
  canReadFolders = false,
}: {
  accept?: readonly MediaKind[];
  visibility: AttachmentVisibility;
  lockVisibility: boolean;
  multiple: boolean;
  onUploaded?: (file: Attachment) => void;
  onBusyChange?: (busy: boolean) => void;
  canReadFolders?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const busyRef = useRef(false);
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [busy, setBusy] = useState(false);
  const [folderId, setFolderId] = useState(UNFILED_FOLDER);
  const [chosenVisibility, setUploadVisibility] = useState<AttachmentVisibility>(visibility);
  // Nơi dùng khóa chế độ thì luôn theo props, không theo lựa chọn cũ.
  const uploadVisibility = lockVisibility ? visibility : chosenVisibility;
  const folderQuery = useAttachmentFolders(canReadFolders, ["MINE"]);
  if (
    folderId !== UNFILED_FOLDER &&
    folderQuery.data &&
    !folderQuery.data.some((folder) => folder.id === folderId)
  ) {
    setFolderId(UNFILED_FOLDER);
  }
  const mutation = useUploadAttachment();
  const errorMessage = useApiErrorMessage();
  const t = useTranslations("system.attachment");

  /**
   * Đăng ký ref ô chọn file cho luồng upload dùng chung.
   *
   * @param node - Node nội dung hiện tại cần đọc hoặc chuyển đổi.
   */
  const registerInput = (node: HTMLInputElement | null) => {
    inputRef.current = node;
  };

  /**
   * Mở hộp chọn file cho file đính kèm.
   */
  const openFileChooser = () => {
    inputRef.current?.click();
  };

  /**
   * Tải các file đã chọn qua luồng upload dùng chung.
   *
   * @param files - Các file người dùng vừa chọn để upload.
   */
  const upload = async (files: File[]) => {
    if (busyRef.current || !files.length) return;
    const picked = multiple ? files : files.slice(0, 1);
    const nextJobs: UploadJob[] = picked.map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      status: "waiting",
    }));
    setJobs(nextJobs);
    busyRef.current = true;
    setBusy(true);
    onBusyChange?.(true);
    try {
      for (const [index, file] of picked.entries()) {
        const id = nextJobs[index].id;
        setJobs((current) =>
          current.map((job) => (job.id === id ? { ...job, status: "uploading" } : job)),
        );
        try {
          const uploaded = await mutation.mutateAsync({
            file,
            folderId: folderId === UNFILED_FOLDER ? null : folderId,
            visibility: uploadVisibility,
          });
          if (accept && !isAcceptedKind(uploaded.contentType, accept)) {
            const error =
              accept.length === 1 && accept[0] === "IMAGE" ? t("imageOnly") : t("fileNotAccepted");
            setJobs((current) =>
              current.map((job) => (job.id === id ? { ...job, status: "failed", error } : job)),
            );
            continue;
          }
          setJobs((current) =>
            current.map((job) => (job.id === id ? { ...job, status: "uploaded" } : job)),
          );
          onUploaded?.(uploaded);
        } catch (error) {
          setJobs((current) =>
            current.map((job) =>
              job.id === id ? { ...job, status: "failed", error: errorMessage(error) } : job,
            ),
          );
        }
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
  };

  return {
    registerInput,
    openFileChooser,
    busy,
    jobs,
    upload,
    folderId,
    setFolderId,
    folderQuery,
    uploadVisibility,
    setUploadVisibility,
  };
}
