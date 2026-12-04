"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { PORTAL_ROUTES } from "@/modules/portal/constants/routes";
import { sanitizeSlugInput } from "@/shares/lib/code-slug-input";
import { withEditMode } from "@/shares/lib/edit-mode";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { PAGE_TYPE } from "../../../constants/page-constants";
import { CREATE_PAGE_TYPE_OPTIONS } from "../../../constants/page-create-options";
import { THEME_PRESETS } from "../../../constants/page-theme-presets";
import { UTILITIES_ROUTES } from "../../../constants/routes";
import { useCreatePage } from "../../../hooks/use-create-page";
import { usePagePathOptions } from "../../../hooks/use-page-path-options";
import { PAGE_FORM_DEFAULTS } from "../../../schemas/page.schema";
import type {
  PageDetail,
  PageInput,
  PageType,
  DonationContentConfig,
} from "../../../types/page.types";

/**
 * Quản lý nháp popup tạo Trang, đường dẫn, cấu hình mẫu và điều hướng sau lưu.
 *
 * @param props - Callback đóng popup, chế độ Portal và callback nhận trang đã tạo.
 * @param props.onOpenChange - Callback cập nhật trạng thái mở của hộp thoại hoặc menu.
 * @param props.portalMode - Cờ dùng bố cục hoặc luồng thao tác dành cho Client Portal. Mặc định `false`.
 * @param props.onSuccess - Callback sau khi thao tác hoàn tất thành công.
 * @returns Nháp, query danh mục, trạng thái lưu và handler dùng bởi popup.
 */
export function usePageCreateDialog({
  onOpenChange,
  portalMode = false,
  onSuccess,
}: {
  onOpenChange: (open: boolean) => void;
  portalMode?: boolean;
  onSuccess?: (created: PageDetail) => void;
}) {
  const tCreate = useTranslations("utilities.customPages.pages.createDialog");
  const router = useRouter();
  const create = useCreatePage();
  const pathQuery = usePagePathOptions();
  const runAction = useActionLock();

  const [selectedType, setSelectedType] = useState<PageType>(PAGE_TYPE.AFFILIATE);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [pathId, setPathId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [donationConfig, setDonationConfig] = useState<DonationContentConfig>({
    creator: { name: "", message: "" },
  });

  // Mục inactive có thể đứng đầu danh mục dùng chung nhưng không được chọn mặc định cho trang mới.
  const effectivePathId = pathId || pathQuery.data?.find((path) => path.isActive)?.id || "";

  // Reset form khi đóng mở dialog
  /** Xóa toàn bộ nháp khi kết thúc tạo trang hoặc đóng dialog. */
  const resetForm = () => {
    setSelectedType(PAGE_TYPE.AFFILIATE);
    setTitle("");
    setSlug("");
    setSlugEdited(false);
    setPathId("");
    setSubmitting(false);
    setDonationConfig({ creator: { name: "", message: "" } });
  };

  /**
   * Đổi trạng thái dialog khi không gửi dữ liệu.
   *
   * @param nextOpen - Trạng thái mở mới.
   */
  const handleOpenChange = (nextOpen: boolean) => {
    if (!submitting) {
      if (!nextOpen) {
        resetForm();
      }
      onOpenChange(nextOpen);
    }
  };

  // Tự động sinh slug từ tiêu đề nếu người dùng chưa sửa tay
  /**
   * Đổi tiêu đề và gợi ý slug khi chưa sửa tay.
   *
   * @param val - Tiêu đề đang nhập.
   */
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugEdited) {
      setSlug(sanitizeSlugInput(val, { preserveCase: true }));
    }
  };

  /**
   * Ghi nhận slug riêng của người dùng.
   *
   * @param val - Slug đang nhập.
   */
  const handleSlugChange = (val: string) => {
    setSlug(val);
    setSlugEdited(true);
  };

  const selectedPath = pathQuery.data?.find((p) => p.id === effectivePathId);
  const selectedSegment = selectedPath ? selectedPath.segment : "p";
  const selectedOption =
    CREATE_PAGE_TYPE_OPTIONS.find((opt) => opt.type === selectedType) ??
    CREATE_PAGE_TYPE_OPTIONS[0];

  /**
   * Tạo trang nháp đúng một lần; lỗi giữ nháp để thử lại, thành công mới reset/điều hướng.
   *
   * @returns Promise hoàn tất validate/lưu/callback, hoặc bỏ lần gửi trùng khi đang bận.
   */
  const handleCreate = () =>
    runAction(async () => {
      if (!title.trim()) {
        toast.error(tCreate("errorTitle"));
        return;
      }
      if (!slug.trim()) {
        toast.error(tCreate("errorSlug"));
        return;
      }
      if (!effectivePathId) {
        toast.error(tCreate("errorPath"));
        return;
      }

      setSubmitting(true);
      try {
        const isLegacy = selectedType === PAGE_TYPE.LEGACY_PAGE;
        const preset = THEME_PRESETS[selectedOption.themePresetIndex] ?? THEME_PRESETS[0];

        // Chuẩn bị payload khởi tạo phù hợp với loại trang được chọn
        const input: PageInput = {
          title: title.trim(),
          slug: slug.trim(),
          pathId: effectivePathId,
          pageType: selectedType,
          status: "DRAFT",
          template: "blank",
          templateKey: selectedOption.templateKey,
          templateVersion: 1,
          contentConfig:
            selectedType === PAGE_TYPE.DONATION
              ? donationConfig
              : isLegacy
                ? {}
                : PAGE_FORM_DEFAULTS.contentConfig,
          theme: {
            ...(isLegacy
              ? { buttonStyle: "rounded" as const }
              : { primaryColor: preset.primary, buttonStyle: preset.buttonStyle }),
            mode: "system" as const,
          },
          styleConfig: isLegacy
            ? {}
            : {
                themePreset: preset.name.toLowerCase().replace(/\s+/g, "_"),
                primaryColor: preset.primary,
              },
          responsiveConfig: isLegacy ? {} : PAGE_FORM_DEFAULTS.responsiveConfig,
          content: { type: "doc", content: [{ type: "paragraph" }] },
        };

        const saved = await create.mutateAsync(input);
        resetForm();
        onOpenChange(false);

        if (onSuccess) {
          onSuccess(saved);
        } else {
          const targetRoute = portalMode
            ? PORTAL_ROUTES.pageDetail(saved.id)
            : UTILITIES_ROUTES.pageDetail(saved.id);
          router.push(withEditMode(targetRoute) as Parameters<typeof router.push>[0]);
        }
      } catch {
        toast.error(tCreate("error"));
      } finally {
        setSubmitting(false);
      }
    });

  return {
    selectedType,
    setSelectedType,
    title,
    slug,
    effectivePathId,
    pathQuery,
    setPathId,
    submitting,
    donationConfig,
    setDonationConfig,
    selectedSegment,
    handleOpenChange,
    handleTitleChange,
    handleSlugChange,
    handleCreate,
  };
}
