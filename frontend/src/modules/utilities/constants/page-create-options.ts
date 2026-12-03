import { FileText, Heart, ShoppingBag, UserCheck } from "lucide-react";
import { PAGE_TYPE } from "./page-constants";

/** 4 loại trang tiêu chuẩn hỗ trợ tạo mới */
export const CREATE_PAGE_TYPE_OPTIONS = [
  {
    type: PAGE_TYPE.AFFILIATE,
    typeKey: "affiliate",
    icon: ShoppingBag,
    colorClass: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    themePresetIndex: 0,
    templateKey: "product_grid",
  },
  {
    type: PAGE_TYPE.BIO,
    typeKey: "bio",
    icon: UserCheck,
    colorClass: "text-blue-500 bg-blue-500/10 border-blue-500/20",
    themePresetIndex: 1,
    templateKey: "bio_profile",
  },
  {
    type: PAGE_TYPE.DONATION,
    typeKey: "donation",
    icon: Heart,
    colorClass: "text-rose-500 bg-rose-500/10 border-rose-500/20",
    themePresetIndex: 2,
    templateKey: "donation_vietqr",
  },
  {
    type: PAGE_TYPE.LEGACY_PAGE,
    typeKey: "legacy",
    icon: FileText,
    colorClass: "text-muted-foreground bg-muted border-border",
    themePresetIndex: 0,
    templateKey: "blank",
  },
] as const;
