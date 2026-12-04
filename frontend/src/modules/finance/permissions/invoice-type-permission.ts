import { PERMISSION_ACTION } from "@/shares/constants/permission-actions";
import { createResourcePermissions } from "@/shares/lib/permissions/resource-permissions";
import { FINANCE_SCOPE } from "../constants/query-keys";

/** Quyền tương ứng InvoiceTypePermission của backend. */
export const INVOICE_TYPE_PERMISSIONS = createResourcePermissions(FINANCE_SCOPE, "invoice_type", {
  read: PERMISSION_ACTION.read,
  create: PERMISSION_ACTION.create,
  update: PERMISSION_ACTION.update,
  delete: PERMISSION_ACTION.delete,
  manageAll: PERMISSION_ACTION.manageAll,
});
