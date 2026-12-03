"use client";

import { authKeys } from "@/modules/system/constants/query-keys";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { accountKeys } from "../constants/query-keys";
import { userService } from "../services/user.service";
import type { CreateUserInput } from "../types/user.types";

const INVALIDATE = [accountKeys.all, authKeys.me()];

/**
 * Mutation tạo người dùng mới.
 *
 * @returns Mutation tạo người dùng.
 */
export function useCreateUser() {
  return useResourceMutation({
    /**
     * Thực hiện `userService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `userService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: CreateUserInput) => userService.create(input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
