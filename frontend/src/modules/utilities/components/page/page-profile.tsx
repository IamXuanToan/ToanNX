"use client";

import type { ReactNode } from "react";

import { FormPage } from "@/shares/components/common/form-page";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Skeleton } from "@/shares/components/ui/skeleton";

import { UTILITIES_ROUTES } from "../../constants/routes";
import { usePage } from "../../hooks/use-page";
import { PageForm } from "./page-form";

/**
 * Trang soạn: đúng `PageForm` của trang tạo (thêm tab Nội dung/Giao diện/SEO), cộng lịch sử thay đổi.
 *
 * @param props - Id, quyền và lịch sử thay đổi (page ghép qua slot).
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canCreatePath - Cờ quyền `canCreatePath` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canUpdatePath - Cờ quyền `canUpdatePath` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.history - Nội dung lịch sử thay đổi của bản ghi, thường hiển thị trong tab riêng.
 * @returns Trang soạn.
 */
export function PageProfile({
  id,
  canUpdate,
  canCreatePath,
  canUpdatePath,
  history,
}: {
  id: string;
  canUpdate: boolean;
  canCreatePath: boolean;
  canUpdatePath: boolean;
  history?: ReactNode;
}) {
  const query = usePage(id);
  if (query.isPending)
    return <Skeleton className="mx-auto h-[32rem] w-full max-w-6xl rounded-xl" />;
  if (query.isError)
    return (
      <QueryErrorState
        error={query.error}
        onRetry={() => query.refetch()}
        backHref={UTILITIES_ROUTES.pages}
      />
    );
  return (
    <FormPage title={query.data.title}>
      <PageForm
        page={query.data}
        disabled={!canUpdate}
        canCreatePath={canCreatePath}
        canUpdatePath={canUpdatePath}
        history={history}
        onReload={() => query.refetch()}
      />
    </FormPage>
  );
}
