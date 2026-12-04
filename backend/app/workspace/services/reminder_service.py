"""Nghiệp vụ Nhắc việc cá nhân: lặp định kỳ và làm mới lịch W4."""

from datetime import date, timedelta
from typing import Any

from django.db import transaction
from django.utils import timezone

from app.core.constants.defaults import DEFAULT_TIMEZONE
from app.core.exceptions.validation_error import ValidationError
from app.core.services.core_crud_service import CoreCrudService
from app.workspace.constants.workspace_defaults import AI_TOOL_ITEM_LIMIT
from app.workspace.models.reminder import Reminder
from app.workspace.permissions.reminder_permission import ReminderPermission
from app.workspace.repositories.reminder_repository import ReminderRepository
from app.workspace.repositories.reminder_topic_repository import ReminderTopicRepository
from app.workspace.services.lunar_calendar_service import LunarCalendarService
from app.workspace.services.workspace_alerts_cache_service import WorkspaceAlertsCacheService
from app.workspace.services.workspace_timezone_service import WorkspaceTimezoneService
from app.workspace.utils.date_math import add_months_clamped


class ReminderService(CoreCrudService[Reminder, ReminderRepository]):
    """Quản lý nhắc việc, tự sinh bản kỳ kế tiếp khi hoàn thành & cập nhật Redis `alerts_next_due`."""

    repository_class = ReminderRepository
    owner_field = "owner"
    manage_all_permission = ReminderPermission.MANAGE_ALL.code

    def __init__(
        self,
        repository: ReminderRepository | None = None,
        topic_repository: ReminderTopicRepository | None = None,
        alerts_cache_service: WorkspaceAlertsCacheService | None = None,
        tz_service: WorkspaceTimezoneService | None = None,
    ) -> None:
        """Khởi tạo phụ thuộc repository nhắc việc, chủ đề, dịch vụ múi giờ và cache W4.

        Args:
            repository: Repository truy cập dữ liệu của service. None để khởi tạo `ReminderRepository` mặc
                định.
            topic_repository: Repository `ReminderTopicRepository` truy cập dữ liệu phụ thuộc. None để khởi
                tạo
                `ReminderTopicRepository` mặc định.
            alerts_cache_service: Service `WorkspaceAlertsCacheService` cung cấp nghiệp vụ phụ thuộc. None để
                khởi tạo `WorkspaceAlertsCacheService` mặc định.
            tz_service: Service `WorkspaceTimezoneService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `WorkspaceTimezoneService` mặc định.
        """
        super().__init__(repository or ReminderRepository())
        self.topic_repository = topic_repository or ReminderTopicRepository()
        self.alerts_cache_service = alerts_cache_service or WorkspaceAlertsCacheService()
        self.tz_service = tz_service or WorkspaceTimezoneService()
        self.lunar_calendar_service = LunarCalendarService()

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> Reminder:
        """Tạo nhắc việc mới.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Bản ghi Reminder sau khi thao tác được lưu thành công.
        """
        payload = dict(data)
        self._prepare_calendar(payload)
        self._resolve_topic(actor, payload)
        if "reminder_days_before" in payload:
            payload["reminder_days_before"] = self._normalize_days_before(payload["reminder_days_before"])
        reminder = super().create(actor, payload)
        self.alerts_cache_service.schedule_alerts_next_due_on_commit()
        return reminder

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> Reminder:
        """Đánh dấu hoàn thành (`is_completed=True`) → ghi `completed_at` và sinh kỳ lặp tiếp theo.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            pk: Khóa chính bản ghi cần xử lý.
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Bản ghi Reminder sau khi thao tác được lưu thành công.
        """
        reminder = self.get_for_write(actor, pk)
        payload = dict(data)
        self._prepare_calendar(payload, reminder)
        self._resolve_topic(reminder.owner, payload)
        was_completed = reminder.is_completed
        target_completed = bool(payload.get("is_completed", was_completed))

        if "is_completed" in payload:
            if target_completed and not was_completed:
                payload["completed_at"] = timezone.now()
            elif not target_completed and was_completed:
                payload["completed_at"] = None

        if "reminder_days_before" in payload:
            payload["reminder_days_before"] = self._normalize_days_before(payload["reminder_days_before"])

        updated = self.repository.update(reminder, actor=actor, **payload)

        if not was_completed and target_completed and updated.recurrence != Reminder.Recurrence.NONE:
            calendar_fields = self._next_calendar_fields(updated)
            self.repository.create(
                actor=actor,
                owner=updated.owner,
                title=updated.title,
                description=updated.description,
                **calendar_fields,
                due_time=updated.due_time,
                notify_minutes_before=updated.notify_minutes_before,
                reminder_days_before=list(updated.reminder_days_before or []),
                priority=updated.priority,
                is_completed=False,
                recurrence=updated.recurrence,
                topic=updated.topic,
            )

        self.alerts_cache_service.schedule_alerts_next_due_on_commit()
        return updated

    def _prepare_calendar(self, payload: dict[str, Any], current: Reminder | None = None) -> None:
        """Ngày dương được tính lại từ ngày âm, không tin cặp ngày client gửi.

        Args:
            payload: Payload đã nhận hoặc chuẩn bị để chuyển sang bước xử lý tiếp theo.
            current: Trạng thái hoặc bản ghi hiện tại dùng làm mốc so sánh. Mặc định None.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        kind = payload.get("calendar_type", current.calendar_type if current else Reminder.CalendarType.SOLAR)
        lunar_fields = ("lunar_day", "lunar_month", "lunar_year", "lunar_is_leap_month")
        if kind == Reminder.CalendarType.SOLAR:
            if any(payload.get(name) for name in lunar_fields):
                raise ValidationError(details={"calendar_type": ["Chọn âm lịch để nhập ngày âm."]})
            payload.update(lunar_day=None, lunar_month=None, lunar_year=None, lunar_is_leap_month=False)
            if current is None and "due_date" not in payload:
                raise ValidationError(details={"due_date": ["Vui lòng nhập ngày dương."]})
            return
        if current and not any(name in payload for name in (*lunar_fields, "calendar_type", "due_date")):
            return
        values = [payload.get(name, getattr(current, name, None)) for name in lunar_fields]
        if any(value is None for value in values[:3]):
            raise ValidationError(details={"lunar_day": ["Nhập đủ ngày, tháng và năm âm."]})
        calendar_data = {
            name: payload.get(name, getattr(current, name, None))
            for name in (
                *lunar_fields,
                "recurrence",
                "lunar_missing_day_policy",
                "lunar_leap_policy",
            )
        }
        due_date = self.lunar_calendar_service.resolve_date(calendar_data)
        if "due_date" in payload and payload["due_date"] != due_date:
            raise ValidationError(details={"due_date": ["Ngày dương không khớp ngày âm đã nhập."]})
        payload["due_date"] = due_date

    def _next_calendar_fields(self, reminder: Reminder) -> dict[str, Any]:
        """Tính kỳ kế tiếp theo loại lịch, giữ ngày 30 gốc khi phải chốt ngày 29.

        Args:
            reminder: Bản ghi nhắc việc cần tính hạn hoặc dựng nội dung.

        Returns:
            Các trường lịch của nhắc việc cho kỳ lặp tiếp theo, gồm ngày dương và thông tin âm lịch khi cần.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        lunar = reminder.calendar_type == Reminder.CalendarType.LUNAR
        fields = {
            name: getattr(reminder, name)
            for name in (
                "calendar_type",
                "lunar_day",
                "lunar_month",
                "lunar_year",
                "lunar_is_leap_month",
                "lunar_missing_day_policy",
                "lunar_leap_policy",
            )
        }
        if not lunar or reminder.recurrence in (Reminder.Recurrence.DAILY, Reminder.Recurrence.WEEKLY):
            fields["due_date"] = self._next_due_date(reminder.due_date, reminder.recurrence)
            if lunar:
                day, month, year, leap = self.lunar_calendar_service.to_lunar(fields["due_date"])
                fields.update(lunar_day=day, lunar_month=month, lunar_year=year, lunar_is_leap_month=leap)
            return fields
        original_day = int(reminder.lunar_day or 1)
        _, current_month, current_year, _ = self.lunar_calendar_service.to_lunar(reminder.due_date)
        # Duyệt từng tháng từ thư viện, kể cả hai lần cùng số tháng khi có tháng nhuận.
        for year in range(current_year, 2101):
            months = (
                (range(current_month, 13) if year == current_year else range(1, 13))
                if reminder.recurrence == Reminder.Recurrence.MONTHLY
                else (int(reminder.lunar_month or 1),)
            )
            for month in months:
                for leap in (False, True):
                    days = [original_day]
                    if (
                        original_day == 30
                        and reminder.lunar_missing_day_policy == Reminder.MissingDayPolicy.LAST_DAY
                    ):
                        days.append(29)
                    for day in days:
                        try:
                            due = self.lunar_calendar_service.to_solar(day, month, year, leap)
                        except ValidationError:
                            continue
                        if due > reminder.due_date:
                            fields.update(
                                due_date=due,
                                lunar_month=month,
                                lunar_year=year,
                                lunar_is_leap_month=leap,
                            )
                            return fields
        raise ValidationError(
            details={"recurrence": ["Không tìm được kỳ âm lịch kế tiếp trong phạm vi 1900–2100."]}
        )

    def _resolve_topic(self, owner: Any, payload: dict[str, Any]) -> None:
        """Kiểm tra `topic_id` thuộc hệ thống hoặc thuộc chính `owner`.

        Args:
            owner: Người sở hữu dữ liệu hoặc cấu hình đang được xử lý.
            payload: Payload đã nhận hoặc chuẩn bị để chuyển sang bước xử lý tiếp theo.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        if "topic_id" not in payload:
            return
        topic_id = payload.pop("topic_id")
        if topic_id is None:
            payload["topic"] = None
            return
        topic = self.topic_repository.find_usable_for_actor(owner.pk, topic_id)
        if topic is None:
            raise ValidationError(details={"topic_id": ["Chủ đề không tồn tại hoặc không thuộc quyền dùng."]})
        payload["topic"] = topic

    @transaction.atomic
    def delete(self, actor: Any, pk: Any) -> None:
        """Xóa mềm nhắc việc và tính lại `alerts_next_due`.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            pk: Khóa chính bản ghi cần xử lý.
        """
        super().delete(actor, pk)
        self.alerts_cache_service.schedule_alerts_next_due_on_commit()

    def get_pending(self, actor: Any, *, scope: str = "today") -> tuple[list[Reminder], int]:
        """Lấy danh sách việc chưa xong của `actor` (`overdue`/`today`/`week`/`all`).

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            scope: Phạm vi dữ liệu hoặc thông báo cá nhân/hệ thống. Mặc định 'today'.

        Returns:
            Cặp danh sách nhắc việc chưa hoàn thành và tổng số kết quả trong khoảng ngày.
        """
        today_local = self.tz_service.local_today(DEFAULT_TIMEZONE)
        if scope == "overdue":
            return self.repository.list_pending_between(
                actor.pk, end_date=today_local - timedelta(days=1), limit=AI_TOOL_ITEM_LIMIT
            )
        if scope == "today":
            return self.repository.list_pending_between(
                actor.pk, start_date=today_local, end_date=today_local, limit=AI_TOOL_ITEM_LIMIT
            )
        if scope == "week":
            return self.repository.list_pending_between(
                actor.pk,
                start_date=today_local,
                end_date=today_local + timedelta(days=7),
                limit=AI_TOOL_ITEM_LIMIT,
            )
        return self.repository.list_pending_between(actor.pk, limit=AI_TOOL_ITEM_LIMIT)

    def _next_due_date(self, current_due: date, recurrence: str) -> date:
        """Tính ngày đến hạn tiếp theo theo chu kỳ lặp của nhắc việc.

        Args:
            current_due: Ngày đến hạn hiện tại cần tính lần lặp tiếp theo.
            recurrence: Chu kỳ lặp lại của nhắc việc.

        Returns:
            Ngày đến hạn của kỳ lặp tiếp theo; giữ ngày hiện tại khi không thuộc chu kỳ hỗ trợ.
        """
        if recurrence == Reminder.Recurrence.DAILY:
            return current_due + timedelta(days=1)
        if recurrence == Reminder.Recurrence.WEEKLY:
            return current_due + timedelta(days=7)
        if recurrence == Reminder.Recurrence.MONTHLY:
            return add_months_clamped(current_due, 1)
        if recurrence == Reminder.Recurrence.YEARLY:
            return add_months_clamped(current_due, 12)
        return current_due

    @staticmethod
    def _normalize_days_before(raw_days: Any) -> list[int]:
        """Chuẩn hóa các mốc nhắc trước, giữ giá trị trong phạm vi được hỗ trợ.

        Args:
            raw_days: Danh sách thô các mốc ngày nhắc trước.

        Returns:
            Các số ngày từ 1 đến 365 không trùng, giảm dần; rỗng nếu đầu vào không phải list hoặc không có
                số hợp lệ.
        """
        if not isinstance(raw_days, list):
            return []
        unique: set[int] = set()
        for item in raw_days:
            val = int(item)
            if 1 <= val <= 365:
                unique.add(val)
        return sorted(unique, reverse=True)
