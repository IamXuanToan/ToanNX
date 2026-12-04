"""Model Nhắc việc cá nhân (hỗ trợ lặp định kỳ)."""

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q

from app.core.models.core_model import CoreModel
from app.core.tracking.journal_tracker import JournalTracker


class Reminder(JournalTracker, CoreModel):
    """Công việc cần làm / nhắc hẹn theo múi giờ người dùng."""

    journal_fields = (
        "title",
        "due_date",
        "calendar_type",
        "lunar_day",
        "lunar_month",
        "lunar_year",
        "lunar_is_leap_month",
        "lunar_missing_day_policy",
        "lunar_leap_policy",
        "due_time",
        "priority",
        "is_completed",
        "recurrence",
        "reminder_days_before",
        "topic",
    )

    class Priority(models.TextChoices):
        """Mức độ ưu tiên."""

        LOW = "LOW", "Thấp"
        MEDIUM = "MEDIUM", "Trung bình"
        HIGH = "HIGH", "Cao"
        URGENT = "URGENT", "Khẩn cấp"

    class CalendarType(models.TextChoices):
        """Loại lịch dùng để nhập và tính chu kỳ."""

        SOLAR = "SOLAR", "Dương lịch"
        LUNAR = "LUNAR", "Âm lịch Việt Nam"

    class MissingDayPolicy(models.TextChoices):
        """Khi kỳ tiếp theo không có ngày 30."""

        LAST_DAY = "LAST_DAY", "Ngày cuối tháng"
        SKIP = "SKIP", "Bỏ qua kỳ đó"

    class LeapPolicy(models.TextChoices):
        """Cách lặp hàng năm cho sự kiện thuộc tháng nhuận."""

        LEAP_ONLY = "LEAP_ONLY", "Chỉ năm có đúng tháng nhuận"
        REGULAR_FALLBACK = "REGULAR_FALLBACK", "Dùng tháng thường khi không có tháng nhuận"

    calendar_type = models.CharField(
        max_length=8,
        choices=CalendarType.choices,
        default=CalendarType.SOLAR,
        verbose_name="Loại lịch",
        help_text="Chọn nhập ngày âm hoặc ngày dương.",
        db_comment="Loại lịch nhắc việc",
    )
    lunar_day = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(30)],
        null=True,
        blank=True,
        verbose_name="Ngày âm",
        help_text="Ngày âm từ 1 đến 30.",
        db_comment="Ngày âm gốc",
    )
    lunar_month = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(12)],
        null=True,
        blank=True,
        verbose_name="Tháng âm",
        help_text="Tháng âm từ 1 đến 12.",
        db_comment="Tháng âm gốc",
    )
    lunar_year = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1900), MaxValueValidator(2100)],
        null=True,
        blank=True,
        verbose_name="Năm âm",
        help_text="Năm âm từ 1900 đến 2100.",
        db_comment="Năm âm gốc",
    )
    lunar_is_leap_month = models.BooleanField(
        default=False,
        verbose_name="Tháng nhuận",
        help_text="Phân biệt tháng thường và tháng nhuận cùng số.",
        db_comment="Nhắc việc trong tháng nhuận",
    )
    lunar_missing_day_policy = models.CharField(
        max_length=12,
        choices=MissingDayPolicy.choices,
        default=MissingDayPolicy.LAST_DAY,
        verbose_name="Khi thiếu ngày",
        help_text="Cách xử lý tháng chỉ có 29 ngày khi lặp ngày 30.",
        db_comment="Chính sách thiếu ngày âm",
    )
    lunar_leap_policy = models.CharField(
        max_length=20,
        choices=LeapPolicy.choices,
        default=LeapPolicy.LEAP_ONLY,
        verbose_name="Lặp tháng nhuận",
        help_text="Chính sách lặp hàng năm từ tháng nhuận.",
        db_comment="Chính sách lặp tháng nhuận",
    )

    class Recurrence(models.TextChoices):
        """Chu kỳ lặp nhắc việc."""

        NONE = "NONE", "Không lặp"
        DAILY = "DAILY", "Hàng ngày"
        WEEKLY = "WEEKLY", "Hàng tuần"
        MONTHLY = "MONTHLY", "Hàng tháng"
        YEARLY = "YEARLY", "Hàng năm"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="workspace_reminders",
        verbose_name="Chủ sở hữu",
        help_text="Người sở hữu nhắc việc.",
        db_comment="Chủ sở hữu nhắc việc",
    )
    title = models.CharField(
        max_length=255,
        verbose_name="Tiêu đề",
        help_text="Nội dung nhắc việc ngắn gọn.",
        db_comment="Tiêu đề nhắc việc",
    )
    description = models.TextField(
        blank=True,
        default="",
        verbose_name="Mô tả chi tiết",
        help_text="Ghi chú thêm cho công việc.",
        db_comment="Mô tả nhắc việc",
    )
    due_date = models.DateField(
        db_index=True,
        verbose_name="Ngày đến hạn",
        help_text="Ngày thực hiện công việc.",
        db_comment="Ngày đến hạn",
    )
    due_time = models.TimeField(
        null=True,
        blank=True,
        verbose_name="Giờ đến hạn",
        help_text="Giờ cụ thể trong ngày (để trống nếu nhắc cả ngày).",
        db_comment="Giờ đến hạn",
    )
    notify_minutes_before = models.PositiveSmallIntegerField(
        default=0,
        verbose_name="Nhắc trước (phút)",
        help_text="Số phút thông báo trước thời điểm đến hạn.",
        db_comment="Nhắc trước phút",
    )
    reminder_days_before = models.JSONField(
        default=list,
        blank=True,
        verbose_name="Số ngày nhắc trước",
        help_text="Danh sách số ngày thông báo trước hạn (ví dụ [7, 3, 1]).",
        db_comment="Danh sách ngày nhắc trước",
    )
    priority = models.CharField(
        max_length=16,
        choices=Priority.choices,
        default=Priority.MEDIUM,
        verbose_name="Độ ưu tiên",
        help_text="Mức độ quan trọng của việc.",
        db_comment="Độ ưu tiên",
    )
    is_completed = models.BooleanField(
        default=False,
        db_index=True,
        verbose_name="Đã hoàn thành",
        help_text="Trạng thái hoàn thành công việc.",
        db_comment="Đã hoàn thành",
    )
    completed_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="Hoàn thành lúc",
        help_text="Thời điểm đánh dấu hoàn thành.",
        db_comment="Thời điểm hoàn thành",
    )
    recurrence = models.CharField(
        max_length=16,
        choices=Recurrence.choices,
        default=Recurrence.NONE,
        verbose_name="Lặp lại",
        help_text="Chu kỳ tự động tạo việc kế tiếp khi hoàn thành.",
        db_comment="Chu kỳ lặp lại",
    )
    topic = models.ForeignKey(
        "workspace.ReminderTopic",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reminders",
        verbose_name="Chủ đề",
        help_text="Chủ đề phân loại nhắc việc.",
        db_comment="Chủ đề nhắc việc",
    )

    class Meta:
        """Khai báo bảng, thứ tự và ràng buộc lưu trữ của model Reminder."""

        db_table = "workspace_reminder"
        indexes = (
            models.Index(
                fields=("owner", "is_completed", "due_date"),
                condition=Q(deleted_at__isnull=True),
                name="idx_ws_reminder_owner_due",
            ),
        )
        verbose_name = "Nhắc việc"
        verbose_name_plural = "Nhắc việc"

    def __str__(self) -> str:
        """Tiêu đề nhắc việc.

        Returns:
            Nhãn văn bản dùng để nhận diện bản ghi trong log và giao diện quản trị.
        """
        return self.title
