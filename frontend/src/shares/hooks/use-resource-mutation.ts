"use client";

import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { isCancelledError } from "@/shares/lib/api/api-error";
import { useApiErrorMessage } from "./use-api-error-message";

/** Thông báo thành công chuẩn (`common.feedback`); `false` = không toast (form tự báo). */
export type MutationSuccessMessage = "saved" | "deleted" | "bulkUpdated" | "bulkDeleted" | false;

/**
 * Mutation chuẩn của mọi module: toast thành công theo loại, làm mới đúng các khóa đã khai (không làm mới
 * toàn bộ cache), lỗi thì toast thông báo đã dịch theo mã lỗi. Thay cho handler viết tay ở từng module.
 *
 * ```ts
 * useResourceMutation({
 * mutationFn: (ids: string[]) => shortLinkService.bulkDelete(ids),
 * invalidate: [shortLinkKeys.all],
 * success: "bulkDeleted",
 * });
 * ```
 *
 * @param options - Hàm gọi API, khóa cần làm mới, loại thông báo, có toast lỗi hay không.
 * @param options.mutationFn - Callback `mutationFn` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @param options.invalidate - Khóa hoặc danh sách các khóa cache cần làm mới khi mutation thành công.
 * @param options.success - Thông báo chuẩn hoặc hàm trả câu riêng đã dịch; callback trả false để bỏ thông báo. Mặc định `"saved"`.
 * @param options.toastError - Form tự hiện lỗi theo field thì đặt `false`. Mặc định `true`.
 * @param options.onSuccess - Callback sau khi thao tác hoàn tất thành công.
 * @returns Mutation của React Query.
 */
export function useResourceMutation<TVariables, TResult>({
  mutationFn,
  invalidate,
  success = "saved",
  toastError = true,
  onSuccess,
}: {
  mutationFn: (variables: TVariables) => Promise<TResult>;
  /** Khóa hoặc danh sách các khóa cache cần làm mới khi mutation thành công. */
  invalidate: QueryKey | readonly QueryKey[];
  /** Thông báo chuẩn hoặc hàm trả câu riêng đã dịch; callback trả false để bỏ thông báo. */
  success?: MutationSuccessMessage | ((result: TResult) => string | false);
  /** Form tự hiện lỗi theo field thì đặt `false`. */
  toastError?: boolean;
  onSuccess?: (result: TResult, variables: TVariables) => unknown;
}) {
  const queryClient = useQueryClient();
  const t = useTranslations("common.feedback");
  const errorMessage = useApiErrorMessage();
  return useMutation({
    mutationFn,
    /**
     * Báo thành công, chờ làm mới đúng cache rồi gọi callback của luồng nghiệp vụ.
     *
     * @param result - Kết quả mutation do API trả về.
     * @param variables - Dữ liệu đầu vào của mutation vừa hoàn tất.
     */
    onSuccess: async (result, variables) => {
      if (typeof success === "function") {
        const message = success(result);
        if (message) toast.success(message);
      } else if (success) {
        toast.success(t(success, { count: typeof result === "number" ? result : 0 }));
      }
      const invalidateKeys: readonly QueryKey[] =
        invalidate.length === 0
          ? []
          : Array.isArray(invalidate[0])
            ? (invalidate as readonly QueryKey[])
            : [invalidate as QueryKey];

      await Promise.all(
        invalidateKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      await onSuccess?.(result, variables);
    },
    /**
     * Báo lỗi đã dịch; việc bỏ kết quả đã hủy không phải lỗi cần thông báo cho phiên mới.
     *
     * @param error - Lỗi API hoặc lỗi bất ngờ của mutation.
     */
    onError: toastError
      ? (error: unknown) => {
          if (isCancelledError(error)) return;
          toast.error(errorMessage(error));
        }
      : undefined,
  });
}
