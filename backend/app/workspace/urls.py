"""URL module Workspace (/api/v1/workspace/...). Mọi `APIView` khai báo trước `router.urls`."""

from django.urls import URLPattern, URLResolver, path
from rest_framework.routers import SimpleRouter

from app.workspace.views.asset_view_set import AssetViewSet
from app.workspace.views.asset_warranty_claim_view_set import AssetWarrantyClaimViewSet
from app.workspace.views.assistant_bot_profile_view import AssistantBotProfileView
from app.workspace.views.assistant_chat_view import AssistantChatView
from app.workspace.views.assistant_compose_view import AssistantComposeView
from app.workspace.views.assistant_config_view import AssistantConfigView
from app.workspace.views.assistant_model_config_view import AssistantModelConfigView
from app.workspace.views.assistant_thread_view import AssistantThreadView
from app.workspace.views.calendar_convert_date_view import CalendarConvertDateView
from app.workspace.views.reminder_topic_view_set import ReminderTopicViewSet
from app.workspace.views.reminder_view_set import ReminderViewSet
from app.workspace.views.subscription_payment_view_set import SubscriptionPaymentViewSet
from app.workspace.views.subscription_provider_view_set import SubscriptionProviderViewSet
from app.workspace.views.subscription_view_set import SubscriptionViewSet
from app.workspace.views.telegram_assistant_process_view import TelegramAssistantProcessView
from app.workspace.views.vault_item_view_set import VaultItemViewSet
from app.workspace.views.workspace_calendar_view import WorkspaceCalendarView
from app.workspace.views.workspace_cron_dispatch_due_view import WorkspaceCronDispatchDueView
from app.workspace.views.workspace_cron_tick_view import WorkspaceCronTickView
from app.workspace.views.workspace_dashboard_summary_view import WorkspaceDashboardSummaryView
from app.workspace.views.workspace_option_view_set import WorkspaceOptionViewSet

app_name = "workspace"

router = SimpleRouter(trailing_slash=False)
router.register("assets", AssetViewSet, basename="assets")
router.register("warranty-claims", AssetWarrantyClaimViewSet, basename="warranty-claims")
router.register("subscriptions", SubscriptionViewSet, basename="subscriptions")
router.register("subscription-payments", SubscriptionPaymentViewSet, basename="subscription-payments")
router.register("vault-items", VaultItemViewSet, basename="vault-items")
router.register("reminders", ReminderViewSet, basename="reminders")
router.register("reminder-topics", ReminderTopicViewSet, basename="reminder-topics")

router.register("workspace-options", WorkspaceOptionViewSet, basename="workspace-options")

router.register("subscription-providers", SubscriptionProviderViewSet, basename="subscription-providers")

urlpatterns: list[URLPattern | URLResolver] = [
    path("calendar/convert-date", CalendarConvertDateView.as_view(), name="calendar-convert-date"),
    path(
        "dashboard/summary",
        WorkspaceDashboardSummaryView.as_view(),
        name="workspace-dashboard-summary",
    ),
    path("calendar", WorkspaceCalendarView.as_view(), name="workspace-calendar"),
    path("assistant/config", AssistantConfigView.as_view(), name="assistant-config"),
    path("assistant/models", AssistantModelConfigView.as_view(), name="assistant-models"),
    path("assistant/bot-profile", AssistantBotProfileView.as_view(), name="assistant-bot-profile"),
    path("assistant/thread", AssistantThreadView.as_view(), name="assistant-thread"),
    path("assistant/chat", AssistantChatView.as_view(), name="assistant-chat"),
    path("assistant/compose", AssistantComposeView.as_view(), name="assistant-compose"),
    path(
        "assistant/telegram-process",
        TelegramAssistantProcessView.as_view(),
        name="telegram-assistant-process",
    ),
    path("cron/tick", WorkspaceCronTickView.as_view(), name="workspace-cron-tick"),
    path(
        "cron/dispatch-due",
        WorkspaceCronDispatchDueView.as_view(),
        name="workspace-cron-dispatch-due",
    ),
    *router.urls,
]
