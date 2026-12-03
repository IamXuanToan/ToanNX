"use client";

import type { ReactNode } from "react";

import { FormPage } from "@/shares/components/common/form-page";
import { RecordDetailTabs } from "@/shares/components/common/record-detail-tabs";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { formatUserDisplayName } from "@/shares/lib/user-display";

import { SYSTEM_ROUTES } from "../../constants/routes";
import { UserForm } from "./user-form";
import { useUserProfile } from "./hooks/use-user-profile";

/**
 * Chi tiết người dùng: đúng `UserForm` của trang tạo (cùng bố cục, cùng trường) cộng card Hoạt động;
 * phần của module khác (vai trò từ IAM) cắm qua `extensions` và lưu cùng nút Lưu.
 *
 * @param props - Id người dùng, quyền sửa, slot mở rộng và slot lịch sử thay đổi.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.canEdit - Cờ quyền `canEdit` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canUpdateInfo - Cờ quyền `canUpdateInfo` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `canEdit`.
 * @param props.extensions - Nội dung mở rộng do nơi sử dụng cung cấp cho form hoặc khung giao diện.
 * @param props.history - Nội dung lịch sử thay đổi của bản ghi, thường hiển thị trong tab riêng.
 * @returns Trang chi tiết người dùng.
 */
export function UserProfile({
  id,
  canEdit,
  canUpdateInfo = canEdit,
  extensions,
  history,
}: {
  id: string;
  canEdit: boolean;
  canUpdateInfo?: boolean;
  extensions?: ReactNode;
  history?: ReactNode;
}) {
  const { user } = useUserProfile(id);

  if (user.isPending) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <Skeleton className="h-10 w-64 rounded-lg" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }
  if (user.isError)
    return (
      <QueryErrorState
        error={user.error}
        onRetry={() => user.refetch()}
        backHref={SYSTEM_ROUTES.users}
      />
    );

  return (
    <FormPage title={formatUserDisplayName(user.data)} backHref={SYSTEM_ROUTES.users}>
      <RecordDetailTabs
        general={
          <UserForm
            user={user.data}
            canEdit={canEdit}
            canUpdateInfo={canUpdateInfo}
            extensions={extensions}
          />
        }
        history={history}
      />
    </FormPage>
  );
}
