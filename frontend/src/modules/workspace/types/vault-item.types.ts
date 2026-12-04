import type { ApiModel } from "@/shares/types/api-schema";
import type { ListParams } from "@/shares/types/api.types";

import type { VAULT_CATEGORIES } from "../constants/defaults";

/** Mã nhóm nghiệp vụ của mục két sắt, tách khỏi nhãn danh mục tùy chỉnh. */
export type VaultCategory = (typeof VAULT_CATEGORIES)[number];

/** Mục két sắt bí mật (không bao giờ trả secret rõ khi list/retrieve; khớp `VaultItemResponse`). */
export type VaultItem = {
  categoryRef?: ApiModel<"WorkspaceOptionResponse"> | null;
  id: string;
  ownerId: string;
  ownerEmail: string;
  ownerName: string;
  ownerUsername: string | null;
  title: string;
  category: VaultCategory;
  username: string;
  secretLast4: string;
  url: string;
  notes: string;
  tags: string[];
  lastRevealedAt: string | null;
  lastRevealedById: string | null;
  lastRevealedByEmail: string;
  lastRevealedByName: string;
  lastRevealedByUsername: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Kết quả giải mã có kiểm quyền `workspace.vault_item.reveal` (khớp `VaultItemRevealResponse`). */
export type VaultItemReveal = {
  id: string;
  title: string;
  username: string;
  secret: string;
  url: string;
  revealedAt: string;
  revealedByEmail: string;
  revealedByName: string;
  revealedByUsername: string | null;
};

/** Đầu vào tạo mục két sắt. */
export type VaultItemCreateInput = {
  categoryRefId?: string | null;
  title: string;
  category?: VaultCategory;
  username?: string;
  secret: string;
  url?: string;
  notes?: string;
  tags?: string[];
};

/** Đầu vào cập nhật mục két sắt (chỉ đổi secret khi nhập giá trị mới). */
export type VaultItemUpdateInput = {
  categoryRefId?: string | null;
  title?: string;
  category?: VaultCategory;
  username?: string;
  secret?: string;
  url?: string;
  notes?: string;
  tags?: string[];
};

/** Bộ lọc Két sắt. */
export type VaultItemFilters = ListParams & {
  category?: readonly string[];
  owner?: string;
};
