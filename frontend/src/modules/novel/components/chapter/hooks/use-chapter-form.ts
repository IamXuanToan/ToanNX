/**
 * Hook quản lý form chương truyện (tạo mới hoặc chỉnh sửa).
 */

import { useRouter } from "@/i18n/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";

import { NOVEL_ROUTES } from "../../../constants/routes";
import { useCreateChapter } from "../../../hooks/use-create-chapter";
import { useUpdateChapter } from "../../../hooks/use-update-chapter";
import { useNovelOptions } from "../../../hooks/use-novel-options";
import {
  CHAPTER_DEFAULTS,
  type ChapterFormValues,
  chapterSchema,
  fromChapter,
  toChapterInput,
} from "../../../schemas/chapter.schema";
import type { ChapterDetail, ChapterListItem } from "../../../types/chapter.types";

/**
 * Quản lý form chương truyện.
 *
 * @param props - Chi tiết chương có sẵn, novelId và callback sau khi lưu thành công.
 * @param props.chapter - Chương truyện được chọn để hiển thị hoặc thao tác.
 * @param props.novelId - Khóa chính truyện liên quan tới danh sách chương hoặc lịch sử.
 * @param props.onSaved - Callback: đồng bộ dữ liệu và đóng trạng thái chỉnh sửa sau khi lưu thành công.
 * @returns Instance form, submit handler và cờ trạng thái submitting.
 */
export function useChapterForm({
  chapter,
  novelId,
  onSaved,
}: {
  chapter?: ChapterDetail | ChapterListItem;
  novelId?: string;
  onSaved?: (chapter: ChapterDetail | ChapterListItem) => unknown;
} = {}) {
  const router = useRouter();
  const tValidation = useTranslations("novel.validation");
  const errorMessage = useApiErrorMessage();
  const create = useCreateChapter();
  const update = useUpdateChapter(chapter?.id ?? "");
  const novels = useNovelOptions(!chapter);

  const form = useForm<ChapterFormValues>({
    resolver: zodResolver(chapterSchema(tValidation)),
    defaultValues: chapter
      ? fromChapter(chapter)
      : {
          ...CHAPTER_DEFAULTS,
          novelId: novelId ?? "",
        },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const payload = toChapterInput(values);
      let saved: ChapterDetail | ChapterListItem;
      if (chapter) {
        saved = (await update.mutateAsync(payload)) as ChapterDetail;
      } else {
        saved = (await create.mutateAsync(payload)) as ChapterDetail;
      }
      if (onSaved) onSaved(saved);
      // Tạo mới xong mà nơi dùng không tự xử lý → về danh sách.
      else if (!chapter) router.push(NOVEL_ROUTES.adminChapters);
    } catch (error) {
      form.setError("root", { message: errorMessage(error) });
    }
  });

  return {
    form,
    onSubmit,
    isSubmitting: create.isPending || update.isPending,
    novelOptions:
      chapter && "novelTitle" in chapter
        ? [{ value: chapter.novelId, label: chapter.novelTitle }]
        : novels.options,
    novelOptionsLoading: !chapter && novels.isPending,
  };
}
