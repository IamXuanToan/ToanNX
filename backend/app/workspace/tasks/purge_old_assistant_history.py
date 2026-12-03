"""Task dọn lịch sử hội thoại AI quá hạn giữ (khai trong `ModuleDescriptor.cleanup_tasks`)."""

from app.workspace.services.workspace_cleanup_service import WorkspaceCleanupService


def purge_old_assistant_history() -> int:
    """Lớp vỏ task chỉ gọi `WorkspaceCleanupService` theo quy ước kiến trúc backend.

    Returns:
        Tổng số bản ghi tin nhắn và hội thoại hết hạn được service dọn dẹp báo đã xóa.
    """
    return WorkspaceCleanupService().purge_old_assistant_history()
