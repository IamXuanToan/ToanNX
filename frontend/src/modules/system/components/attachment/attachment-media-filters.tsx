"use client";

import { useTranslations } from "next-intl";

import { FilterSelect } from "@/shares/components/common/filter-select";

import { mediaFormatsFor } from "../../constants/media-types";

/**
 * Hiển thị phần giao diện file đính kèm và kết nối các tương tác của component.
 *
 * @param props - Loại/định dạng được state chủ quản điều khiển.
 * @param props.kinds - Các nhóm loại file được phép chọn.
 * @param props.formats - Các định dạng file được hỗ trợ hoặc đang lọc.
 * @param props.onKindsChange - Callback cho tương tác `onKindsChange`, do component cha cung cấp.
 * @param props.onFormatsChange - Callback cho tương tác `onFormatsChange`, do component cha cung cấp.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @returns Hai bộ lọc phụ thuộc nhau, dùng
 * chung cho trang và dialog.
 */
export function AttachmentMediaFilters({
  kinds,
  formats,
  onKindsChange,
  onFormatsChange,
  disabled,
}: {
  kinds: readonly string[];
  formats: readonly string[];
  onKindsChange: (values: string[]) => void;
  onFormatsChange: (values: string[]) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("system.attachment");
  return (
    <>
      <FilterSelect
        label={t("kind")}
        value={kinds}
        onValueChange={onKindsChange}
        disabled={disabled}
        options={[
          { value: "IMAGE", label: t("image") },
          { value: "VIDEO", label: t("video") },
          { value: "DOCUMENT", label: t("document") },
        ]}
      />
      <FilterSelect
        label={t("format")}
        value={formats}
        onValueChange={onFormatsChange}
        disabled={disabled}
        options={mediaFormatsFor(kinds).map(({ value, label }) => ({ value, label }))}
      />
    </>
  );
}
