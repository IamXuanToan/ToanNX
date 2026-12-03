/**
 * Hook quản lý form thể loại (tạo mới hoặc chỉnh sửa).
 */

import { useRouter } from "@/i18n/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";

import { NOVEL_ROUTES } from "../../../constants/routes";
import { useCreateGenre } from "../../../hooks/use-create-genre";
import { useUpdateGenre } from "../../../hooks/use-update-genre";
import {
  GENRE_DEFAULTS,
  type GenreFormValues,
  fromGenre,
  genreSchema,
  toGenreInput,
} from "../../../schemas/genre.schema";
import type { Genre } from "../../../types/genre.types";

/**
 * Quản lý form thể loại.
 *
 * @param props - Thể loại có sẵn (khi sửa) và callback sau khi lưu thành công.
 * @param props.genre - Thể loại được chọn để hiển thị hoặc thao tác.
 * @param props.onSaved - Callback: đồng bộ dữ liệu và đóng trạng thái chỉnh sửa sau khi lưu thành công.
 * @returns Instance form, submit handler và cờ trạng thái submitting.
 */
export function useGenreForm({
  genre,
  onSaved,
}: {
  genre?: Genre;
  onSaved?: (genre: Genre) => unknown;
} = {}) {
  const router = useRouter();
  const tValidation = useTranslations("novel.validation");
  const errorMessage = useApiErrorMessage();
  const create = useCreateGenre();
  const update = useUpdateGenre(genre?.id ?? "");

  const form = useForm<GenreFormValues>({
    resolver: zodResolver(genreSchema(tValidation)),
    defaultValues: genre ? fromGenre(genre) : GENRE_DEFAULTS,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const payload = toGenreInput(values);
      let saved: Genre;
      if (genre) {
        saved = (await update.mutateAsync(payload)) as Genre;
      } else {
        saved = (await create.mutateAsync(payload)) as Genre;
      }
      if (onSaved) onSaved(saved);
      // Tạo mới xong mà nơi dùng không tự xử lý → về danh sách.
      else if (!genre) router.push(NOVEL_ROUTES.adminGenres);
    } catch (error) {
      form.setError("root", { message: errorMessage(error) });
    }
  });

  return {
    form,
    onSubmit,
    isSubmitting: create.isPending || update.isPending,
  };
}
