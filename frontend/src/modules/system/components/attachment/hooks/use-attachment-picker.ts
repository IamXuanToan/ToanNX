"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";

import { useAttachments } from "../../../hooks/use-attachments";
import { useDeleteAttachments } from "../../../hooks/use-delete-attachments";
import { useUploadAttachment } from "../../../hooks/use-upload-attachment";
import type { Attachment, AttachmentVisibility } from "../../../types/attachment.types";
import {
  type MediaKind,
  UNFILED_FOLDER,
  isAcceptedKind,
  normalizeMediaFormats,
} from "../../../constants/media-types";

const PICKER_PAGE_SIZE = 12;

/**
 * Điều phối dữ liệu và các tương tác của giao diện file đính kèm.
 *
 * @param options - Loại file nhận, chế độ xem của file tải lên mới và bộ lọc chế độ xem của danh sách.
 * @param options.accept - Các nhóm MIME hoặc loại file mà nơi sử dụng cho phép chọn.
 * @param options.visibility - Chế độ file công khai hoặc riêng tư theo contract của nơi sử dụng.
 * @param options.lockVisibility - Cờ khóa thay đổi chế độ công khai/riêng tư.
 * @param options.visibilityFilter - Bộ lọc tất cả file hoặc chỉ một chế độ công khai/riêng tư.
 * @returns State chọn file trong Thư viện, hỗ trợ tải lên trực tiếp và chọn ngay tệp vừa tải.
 */
export function useAttachmentPicker({
  accept,
  visibility,
  lockVisibility,
  visibilityFilter,
}: {
  accept: readonly MediaKind[];
  visibility: AttachmentVisibility;
  lockVisibility: boolean;
  visibilityFilter?: AttachmentVisibility;
}) {
  const t = useTranslations("system.attachment");
  const errorMessage = useApiErrorMessage();
  const uploadMutation = useUploadAttachment();
  const deleteMutation = useDeleteAttachments();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Attachment | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [pendingBulkDelete, setPendingBulkDelete] = useState(false);
  const [kinds, setKinds] = useState<string[]>([...accept]);
  const [chosenVisibility, setUploadVisibility] = useState<AttachmentVisibility>(visibility);
  // Nơi dùng khóa chế độ thì luôn theo props; danh sách có lọc thì file mới phải cùng chế độ để hiện ra.
  const uploadVisibility = lockVisibility ? visibility : (visibilityFilter ?? chosenVisibility);
  const [formats, setFormats] = useState<string[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressName, setUploadProgressName] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Attachment | null>(null);
  const [pendingMoveFiles, setPendingMoveFiles] = useState<Attachment[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [detailFile, setDetailFile] = useState<Attachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const query = useAttachments({
    search,
    page,
    pageSize: PICKER_PAGE_SIZE,
    ordering: "-created_at",
    kind: kinds,
    contentType: formats,
    folder: folders,
    scope: ["MINE"],
    visibility: visibilityFilter ? [visibilityFilter] : undefined,
  });

  // Bỏ lựa chọn đã bị xóa qua quản lý thư mục hoặc không còn trong trang hiện tại.
  if (
    selected &&
    !isUploading &&
    query.isSuccess &&
    !query.isFetching &&
    !query.isPlaceholderData &&
    !query.data.items.some((file) => file.id === selected.id)
  ) {
    setSelected(null);
  }

  /**
   * Tải các file đã chọn qua luồng upload dùng chung.
   *
   * @param files - Các file người dùng vừa chọn để upload.
   * @returns Bản ghi Attachment tải lên thành công, hoặc null khi không có kết quả upload.
   */
  const upload = async (files: File[]): Promise<Attachment | null> => {
    if (!files.length || isUploading) return null;
    const file = files[0];
    setIsUploading(true);
    setUploadProgressName(file.name);
    try {
      const activeFolder =
        folders.length === 1 && folders[0] !== UNFILED_FOLDER ? folders[0] : null;
      const uploaded = await uploadMutation.mutateAsync({
        file,
        folderId: activeFolder,
        visibility: uploadVisibility,
      });

      if (!isAcceptedKind(uploaded.contentType, accept)) {
        toast.error(
          accept.length === 1 && accept[0] === "IMAGE" ? t("imageOnly") : t("fileNotAccepted"),
        );
        return null;
      }

      setSelected(uploaded);
      setPage(1);
      await query.refetch();
      toast.success(t("uploaded"));
      return uploaded;
    } catch (error) {
      toast.error(errorMessage(error));
      return null;
    } finally {
      setIsUploading(false);
      setUploadProgressName(null);
    }
  };

  /**
   * Thực hiện xóa bản ghi sau khi người dùng xác nhận.
   */
  const confirmDelete = () => {
    if (!pendingDelete || deleteMutation.isPending) return;
    const deletingId = pendingDelete.id;
    deleteMutation.mutate([deletingId], {
      /**
       * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
       */
      onSuccess: () => {
        setPendingDelete(null);
        if (selected?.id === deletingId) {
          setSelected(null);
        }
        setSelectedIds((current) => current.filter((id) => id !== deletingId));
        if (page > 1 && query.data?.items.length === 1) {
          setPage(page - 1);
        }
        void query.refetch();
      },
    });
  };

  /**
   * Thêm hoặc bỏ phần tử khỏi tập đang được chọn.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @param isChecked - Trạng thái chọn mới của phần tử.
   */
  const toggleSelect = (id: string, isChecked: boolean) => {
    setSelectedIds((current) =>
      isChecked ? [...current, id] : current.filter((item) => item !== id),
    );
  };

  /**
   * Chọn toàn bộ lựa chọn cho file đính kèm.
   */
  const selectAll = () => {
    const pageIds = query.data?.items.map((file) => file.id) ?? [];
    setSelectedIds(pageIds);
  };

  /**
   * Xóa trạng thái tập phần tử đang chọn cho file đính kèm.
   */
  const clearSelection = () => {
    setSelectedIds([]);
  };

  /**
   * Thực hiện xóa các bản ghi đã chọn sau khi xác nhận.
   */
  const confirmBulkDelete = () => {
    if (!selectedIds.length || deleteMutation.isPending) return;
    deleteMutation.mutate(selectedIds, {
      /**
       * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
       */
      onSuccess: () => {
        const deletedSet = new Set(selectedIds);
        if (selected && deletedSet.has(selected.id)) {
          setSelected(null);
        }
        setSelectedIds([]);
        setPendingBulkDelete(false);
        void query.refetch();
      },
    });
  };

  /**
   * Làm mới trạng thái danh sách sau khi chuyển file sang thư mục khác.
   */
  const handleMoveDone = () => {
    setPendingMoveFiles([]);
    setSelectedIds([]);
    void query.refetch();
  };

  return {
    search,
    page,
    /**
     * Chuyển sang trang dữ liệu được chọn.
     *
     * @param newPage - Số trang mới cần áp dụng.
     */
    setPage: (newPage: number) => {
      setPage(newPage);
      setSelectedIds([]);
    },
    selected,
    setSelected,
    selectedIds,
    toggleSelect,
    selectAll,
    clearSelection,
    pendingBulkDelete,
    setPendingBulkDelete,
    confirmBulkDelete,
    query,
    kinds,
    formats,
    folders,
    isUploading,
    uploadProgressName,
    upload,
    pendingDelete,
    setPendingDelete,
    isDeleting: deleteMutation.isPending,
    confirmDelete,
    pendingMoveFiles,
    setPendingMoveFiles,
    handleMoveDone,
    /**
     * Đổi bộ lọc nhóm loại file và đồng bộ trạng thái danh sách.
     *
     * @param values - Các giá trị trường hiện tại của biểu mẫu hoặc phần tử dữ liệu.
     */
    changeKinds: (values: string[]) => {
      setKinds(values);
      setFormats((current) => normalizeMediaFormats(values, current));
      setPage(1);
      setSelected(null);
      setSelectedIds([]);
    },
    /**
     * Đổi bộ lọc định dạng file và đồng bộ trạng thái danh sách.
     *
     * @param values - Các giá trị trường hiện tại của biểu mẫu hoặc phần tử dữ liệu.
     */
    changeFormats: (values: string[]) => {
      setFormats(values);
      setPage(1);
      setSelected(null);
      setSelectedIds([]);
    },
    /**
     * Đổi bộ lọc thư mục và đồng bộ trạng thái danh sách.
     *
     * @param values - Các giá trị trường hiện tại của biểu mẫu hoặc phần tử dữ liệu.
     */
    changeFolders: (values: string[]) => {
      setFolders(values);
      setPage(1);
      setSelected(null);
      setSelectedIds([]);
    },
    /**
     * Xóa trạng thái bộ lọc danh sách cho file đính kèm.
     */
    clearFilters: () => {
      setSearch("");
      setKinds([...accept]);
      setFormats([]);
      setFolders([]);
      setPage(1);
      setSelected(null);
      setSelectedIds([]);
    },
    /**
     * Áp dụng từ khóa tìm kiếm cho file đính kèm.
     *
     * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
     */
    applySearch: (value: string) => {
      setSearch(value);
      setPage(1);
      setSelected(null);
      setSelectedIds([]);
    },
    isDragging,
    setIsDragging,
    detailFile,
    setDetailFile,
    fileInputRef,
    /**
     * Kích hoạt ô chọn file cho file đính kèm.
     */
    triggerFileInput: () => fileInputRef.current?.click(),
    hasActiveFilters: Boolean(
      search ||
      formats.length ||
      folders.length ||
      kinds.length !== accept.length ||
      kinds.some((kind) => !accept.includes(kind as MediaKind)),
    ),
    uploadVisibility,
    setUploadVisibility,
    /**
     * Kiểm điều kiện `isAccepted` trước khi dùng giá trị hoặc cho phép thao tác file đính kèm.
     *
     * @param file - File người dùng chọn hoặc bản ghi file đang được xử lý.
     * @returns `true` khi contentType của file khớp bộ lọc accept theo isAcceptedKind; ngược lại `false`.
     */
    isAccepted: (file: Attachment) => isAcceptedKind(file.contentType, accept),
  };
}
