"""Định nghĩa một quyền do module khai báo."""

from dataclasses import dataclass


@dataclass(frozen=True)
class PermissionDefinition:
    """Quyền `module.resource.action` kèm tên và mô tả công dụng.

    Attributes:
        code: Mã quyền, ví dụ `system.user.read`.
        name: Tên ngắn hiển thị trên UI.
        description: Quyền này cho phép làm gì (đọc là hiểu, không cần mở code).
    """

    code: str
    name: str
    description: str

    @property
    def parts(self) -> tuple[str, str, str]:
        """Tách ba phân đoạn của mã đã được descriptor kiểm tra.

        Returns:
            Tuple module, resource và action theo đúng thứ tự trong mã quyền.

        Raises:
            ValueError: Mã chưa qua validate và không có đúng ba phân đoạn.
        """
        module, resource, action = self.code.split(".")
        return module, resource, action

    @property
    def action(self) -> str:
        """Đọc phân đoạn hành động từ mã quyền.

        Returns:
            Action ở vị trí cuối của mã module.resource.action.
        """
        return self.parts[2]
