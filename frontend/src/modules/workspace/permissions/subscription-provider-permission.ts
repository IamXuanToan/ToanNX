import { PERMISSION_ACTION } from "@/shares/constants/permission-actions";
import { createResourcePermissions } from "@/shares/lib/permissions/resource-permissions";
import { WORKSPACE_SCOPE } from "../constants/query-keys";

/** Quyền tương ứng SubscriptionProviderPermission của backend. */
export const SUBSCRIPTION_PROVIDER_PERMISSIONS = createResourcePermissions(
  WORKSPACE_SCOPE,
  "subscription_provider",
  {
    read: PERMISSION_ACTION.read,
    create: PERMISSION_ACTION.create,
    update: PERMISSION_ACTION.update,
    delete: PERMISSION_ACTION.delete,
    manageAll: PERMISSION_ACTION.manageAll,
  },
);
