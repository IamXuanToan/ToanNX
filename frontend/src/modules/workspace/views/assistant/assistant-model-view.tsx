"use client";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { useEditMode } from "@/shares/hooks/use-edit-mode";
import { EditModeProvider } from "@/shares/components/common/edit-mode-provider";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";
import { ASSISTANT_CONFIG_PERMISSIONS } from "../../permissions/assistant-config-permission";
import { AssistantModelPanel } from "../../components/assistant/assistant-model-panel";

/**
 * Kiểm quyền ba tầng cho màn model AI, mặc định chỉ xem.
 * @returns Màn model hoặc trạng thái không được phép.
 */
export function AssistantModelView() {
  const canRead = usePermission(ASSISTANT_CONFIG_PERMISSIONS.read);
  const canUpdate = usePermission(ASSISTANT_CONFIG_PERMISSIONS.update);
  const editing = useEditMode(canUpdate);
  if (!canRead) return <ForbiddenView />;
  return (
    <EditModeProvider canEdit={canUpdate}>
      <AssistantModelPanel canUpdate={editing} />
    </EditModeProvider>
  );
}
