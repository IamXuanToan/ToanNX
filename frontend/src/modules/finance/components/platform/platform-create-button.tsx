"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { Button } from "@/shares/components/ui/button";

import { useFinanceRoutes } from "../../hooks/use-finance-routes";

/**
 * Nút tạo nền tảng mới tự động điều hướng theo context Portal hoặc Admin.
 *
 * @returns Cây React hiển thị nền tảng thu nhập theo dữ liệu và trạng thái hiện tại.
 */
export function PlatformCreateButton() {
  const t = useTranslations("finance.platforms");
  const routes = useFinanceRoutes();

  return (
    <Button asChild>
      <Link href={routes.platformCreate}>
        <Plus />
        {t("create")}
      </Link>
    </Button>
  );
}
