"""Nghiệp vụ quản lý Mẫu Email (EmailTemplate), nhân bản, trộn biến an toàn và xem trước."""

import html
import re
from typing import Any

from django.db.models import QuerySet

from app.core.exceptions.authorization_error import AuthorizationError
from app.core.exceptions.business_rule_error import BusinessRuleError
from app.core.exceptions.conflict_error import ConflictError
from app.core.exceptions.not_found_error import NotFoundError
from app.core.services.core_crud_service import CoreCrudService
from app.system.constants.email_template_error_code import EmailTemplateErrorCode
from app.system.models.email_template import EmailTemplate
from app.system.permissions.email_template_permission import EmailTemplatePermission as P
from app.system.repositories.email_template_repository import EmailTemplateRepository
from app.system.repositories.email_template_translation_repository import (
    EmailTemplateTranslationRepository,
)
from app.system.repositories.language_repository import LanguageRepository
from app.system.utils.email_html_sanitizer import EmailHtmlSanitizer

_VAR_PLACEHOLDER_RE = re.compile(r"\{\{\s*([a-zA-Z0-9_]+)\s*\}\}")
_TAG_STRIP_RE = re.compile(r"<[^>]+>")


class EmailTemplateService(CoreCrudService[EmailTemplate, EmailTemplateRepository]):
    """Quản lý mẫu email SYSTEM/PERSONAL với phân quyền 3 tầng và trộn biến chống XSS."""

    repository_class = EmailTemplateRepository
    owner_field = "owner"
    manage_all_permission = P.MANAGE_ALL.code

    def __init__(
        self,
        repository: EmailTemplateRepository | None = None,
        translation_repository: EmailTemplateTranslationRepository | None = None,
        language_repository: LanguageRepository | None = None,
    ) -> None:
        """Khởi tạo các repository mẫu, bản dịch và ngôn ngữ.

        Args:
            repository: Repository mẫu; mặc định tạo mới.
            translation_repository: Repository bản dịch; mặc định tạo mới.
            language_repository: Repository ngôn ngữ; mặc định tạo mới.
        """
        super().__init__(repository=repository)
        self.translation_repository = translation_repository or EmailTemplateTranslationRepository()
        self.language_repository = language_repository or LanguageRepository()

    def get_queryset_for(self, actor: Any) -> QuerySet[EmailTemplate]:
        """Lấy tập mẫu đọc được trong ngữ cảnh API thông thường.

        Args:
            actor: Người đọc; manage_all mở phạm vi quản trị.

        Returns:
            Mọi mẫu cho Admin hoặc tập mẫu Portal cho thành viên.
        """
        if self.can_manage_all(actor):
            return self.get_queryset().select_related("owner")
        return self.repository.accessible_queryset(actor)

    def get_queryset_for_portal(self, actor: Any) -> QuerySet[EmailTemplate]:
        """Trả tập mẫu Portal không mở rộng theo quyền Admin.

        Args:
            actor: Người đang xem Portal.

        Returns:
            Queryset đã khóa nhóm mẫu và chủ sở hữu.
        """
        return self.repository.accessible_queryset(actor)

    def get_by_id_for(self, actor: Any, pk: Any, *, portal_only: bool = False) -> EmailTemplate:
        """Trả chi tiết theo ngữ cảnh quản trị hoặc Portal.

        Args:
            actor: Người đọc mẫu.
            pk: Khóa chính của mẫu.
            portal_only: Giữ phạm vi Portal kể cả actor có manage_all hoặc là superuser.

        Returns:
            Mẫu nằm trong phạm vi cho phép.

        Raises:
            NotFoundError: Mẫu không tồn tại hoặc nằm ngoài phạm vi.
        """
        if portal_only:
            template = self.repository.get_portal_by_id(actor, pk)
            if template is None:
                raise NotFoundError()
            return template
        instance = self.get_by_id(pk)
        if self.can_manage_all(actor) or instance.owner_id == actor.pk:
            return instance
        if (
            instance.scope == EmailTemplate.Scope.SYSTEM
            and instance.status == EmailTemplate.Status.ACTIVE
            and instance.category in (EmailTemplate.Category.FEEDBACK_THANKS, EmailTemplate.Category.CUSTOM)
        ):
            return instance
        raise NotFoundError()

    def create(self, actor: Any, data: dict[str, Any]) -> EmailTemplate:
        """Tạo mẫu email và đồng bộ bản dịch; SYSTEM chỉ dành cho manage_all.

        Args:
            actor: Người tạo mẫu.
            data: Payload đã validate.

        Returns:
            Mẫu đã tạo cùng các hàng bản dịch.

        Raises:
            AuthorizationError: Người dùng không được tạo mẫu SYSTEM.
            ConflictError: Mã mẫu đã tồn tại trong phạm vi.
        """
        payload = dict(data)
        scope = str(payload.get("scope") or EmailTemplate.Scope.PERSONAL)
        if scope == EmailTemplate.Scope.SYSTEM:
            if not self.can_manage_all(actor):
                raise AuthorizationError("Chỉ quản trị viên mới có quyền tạo mẫu email toàn hệ thống.")
            payload["owner"] = None
        else:
            payload["scope"] = EmailTemplate.Scope.PERSONAL
            payload["owner"] = actor

        code = str(payload.get("code") or "").strip()
        locale = str(payload.get("locale") or "vi").strip()
        if self.repository.exists_code(
            code=code,
            locale=locale,
            scope=payload["scope"],
            owner=payload["owner"],
        ):
            raise ConflictError(
                "Mã mẫu email đã tồn tại trong phạm vi và ngôn ngữ này.",
                code=EmailTemplateErrorCode.CODE_CONFLICT,
            )

        payload["html_body"] = self.sanitize_html(str(payload.get("html_body") or ""))
        self._sync_translations(payload, primary_locale=locale)
        instance = self.repository.create(**payload)
        self._persist_translation_rows(instance)
        return instance

    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> EmailTemplate:
        """Cập nhật nội dung mẫu và bản dịch trong phạm vi được sửa.

        Args:
            actor: Người sửa mẫu.
            pk: ID mẫu cần sửa.
            data: Payload đã validate.

        Returns:
            Mẫu sau cập nhật và đồng bộ bản dịch.

        Raises:
            AuthorizationError: Không có quyền sửa hoặc chuyển sang SYSTEM.
            NotFoundError: Mẫu thuộc người khác khi không có manage_all.
            ConflictError: Mã mẫu trùng trong phạm vi đích.
        """
        instance = self.get_by_id(pk)
        is_manager = self.can_manage_all(actor)
        if not is_manager:
            if instance.scope == EmailTemplate.Scope.SYSTEM:
                raise AuthorizationError("Không thể chỉnh sửa trực tiếp mẫu email hệ thống.")
            if instance.owner_id != actor.pk:
                raise NotFoundError()

        payload = dict(data)
        next_scope = str(payload.get("scope") or instance.scope)
        if next_scope == EmailTemplate.Scope.SYSTEM and not is_manager:
            raise AuthorizationError("Chỉ quản trị viên mới có quyền đặt phạm vi toàn hệ thống.")
        if "scope" in payload:
            payload["owner"] = None if next_scope == EmailTemplate.Scope.SYSTEM else (instance.owner or actor)

        code = str(payload.get("code") or instance.code).strip()
        locale = str(payload.get("locale") or instance.locale).strip()
        owner_check = (
            None if next_scope == EmailTemplate.Scope.SYSTEM else (payload.get("owner") or instance.owner)
        )
        if self.repository.exists_code(
            code=code,
            locale=locale,
            scope=next_scope,
            owner=owner_check,
            exclude_pk=instance.pk,
        ):
            raise ConflictError(
                "Mã mẫu email đã tồn tại trong phạm vi và ngôn ngữ này.",
                code=EmailTemplateErrorCode.CODE_CONFLICT,
            )

        if "html_body" in payload:
            payload["html_body"] = self.sanitize_html(str(payload["html_body"] or ""))
        if "translations" in payload or "html_body" in payload or "subject" in payload or "name" in payload:
            self._sync_translations(payload, existing=instance, primary_locale=locale)
        updated = self.repository.update(instance, **payload)
        self._persist_translation_rows(updated)
        return updated

    def delete(self, actor: Any, pk: Any) -> None:
        """Xóa mềm mẫu email và giữ chốt bảo vệ mẫu mặc định.

        Args:
            actor: Người xóa mẫu.
            pk: ID mẫu cần xóa.

        Raises:
            AuthorizationError: Người thường xóa mẫu SYSTEM.
            NotFoundError: Mẫu cá nhân thuộc người khác.
            BusinessRuleError: Mẫu mặc định phải lưu trữ thay vì xóa.
        """
        instance = self.get_by_id(pk)
        is_manager = self.can_manage_all(actor)
        if not is_manager:
            if instance.scope == EmailTemplate.Scope.SYSTEM:
                raise AuthorizationError("Không thể xóa mẫu email hệ thống.")
            if instance.owner_id != actor.pk:
                raise NotFoundError()
        if instance.is_system_default:
            raise BusinessRuleError(
                "Không thể xóa mẫu email mặc định của hệ thống; hãy chuyển trạng thái sang Lưu trữ.",
                code=EmailTemplateErrorCode.SYSTEM_DEFAULT_PROTECTED,
            )
        self.repository.delete(instance)

    def duplicate(self, actor: Any, pk: Any) -> EmailTemplate:
        """Nhân bản mẫu được đọc thành mẫu PERSONAL của actor.

        Args:
            actor: Chủ sở hữu bản sao.
            pk: ID mẫu nguồn.

        Returns:
            Mẫu mới có mã không trùng và bản dịch được đồng bộ.

        Raises:
            NotFoundError: Mẫu nguồn nằm ngoài phạm vi được đọc.
        """
        source = self.get_by_id_for(actor, pk)
        base_code = f"{source.code}_copy"[:70]
        candidate = base_code
        idx = 2
        while self.repository.exists_code(
            code=candidate,
            locale=source.locale,
            scope=EmailTemplate.Scope.PERSONAL,
            owner=actor,
        ):
            candidate = f"{base_code}_{idx}"[:80]
            idx += 1

        cloned = self.repository.create(
            code=candidate,
            name=f"{source.name} (Bản sao)"[:150],
            description=source.description,
            locale=source.locale,
            scope=EmailTemplate.Scope.PERSONAL,
            category=source.category,
            status=EmailTemplate.Status.ACTIVE,
            owner=actor,
            subject=source.subject,
            content=source.content,
            html_body=source.html_body,
            translations=source.translations or {},
            variables=source.variables,
            is_system_default=False,
        )
        self._persist_translation_rows(cloned)
        return cloned

    def preview(
        self,
        actor: Any,
        pk: Any,
        context: dict[str, Any],
        *,
        locale: str = "vi",
    ) -> dict[str, str]:
        """Trộn dữ liệu mẫu theo ngôn ngữ để xem trước, không gửi email.

        Args:
            actor: Người xem trước.
            pk: ID mẫu email.
            context: Giá trị biến trộn thử nghiệm.
            locale: Ngôn ngữ nội dung.

        Returns:
            subject, html_body và text_body sau làm sạch.

        Raises:
            NotFoundError: Mẫu nằm ngoài phạm vi được đọc.
        """
        template = self.get_by_id_for(actor, pk)
        return self.render_template(template, context, locale=locale)

    def find_active_thank_you_template(self, actor: Any, locale: str = "vi") -> EmailTemplate | None:
        """Tìm mẫu cảm ơn cá nhân, dự phòng về mẫu SYSTEM đang ACTIVE.

        Args:
            actor: Người gửi lời cảm ơn.
            locale: Ngôn ngữ ưu tiên khi tìm mẫu SYSTEM.

        Returns:
            Mẫu phù hợp hoặc None nếu chưa có.
        """
        personal = (
            self.repository.get_queryset()
            .filter(
                owner=actor,
                scope=EmailTemplate.Scope.PERSONAL,
                category=EmailTemplate.Category.FEEDBACK_THANKS,
                status=EmailTemplate.Status.ACTIVE,
            )
            .order_by("-updated_at")
            .first()
        )
        if personal is not None:
            return personal
        qs = self.repository.get_queryset().filter(
            scope=EmailTemplate.Scope.SYSTEM,
            category=EmailTemplate.Category.FEEDBACK_THANKS,
            status=EmailTemplate.Status.ACTIVE,
        )
        return qs.filter(locale=locale).first() or qs.first()

    def find_active_system_template(self, code: str, locale: str) -> EmailTemplate | None:
        """Tìm mẫu hệ thống cho EmailService.

        Args:
            code: Mã mẫu hệ thống.
            locale: Ngôn ngữ ưu tiên.

        Returns:
            Mẫu SYSTEM ACTIVE theo mã hoặc None.
        """
        return self.repository.find_active_system_template(code, locale)

    def render_template(
        self,
        template: EmailTemplate,
        context: dict[str, Any],
        *,
        locale: str = "vi",
    ) -> dict[str, str]:
        """Trộn biến theo locale, escape dữ liệu và làm sạch HTML kết quả.

        Args:
            template: Mẫu đã kiểm phạm vi truy cập.
            context: Giá trị thay vào biến; giá trị HTML được escape.
            locale: Ngôn ngữ ưu tiên trước ngôn ngữ gốc của mẫu.

        Returns:
            subject giới hạn 200 ký tự, html_body và text_body.
        """
        safe_str_map = {str(k): str(v if v is not None else "") for k, v in context.items()}
        safe_html_map = {k: html.escape(v, quote=True) for k, v in safe_str_map.items()}

        translations = template.translations if isinstance(template.translations, dict) else {}
        entry = (
            translations.get(locale)
            or translations.get(template.locale)
            or next(iter(translations.values()), None)
            or {}
        )
        raw_subject = str(entry.get("subject") or template.subject or "")
        raw_html = str(entry.get("html_body") or template.html_body or "")

        rendered_subject = _VAR_PLACEHOLDER_RE.sub(
            lambda m: safe_str_map.get(m.group(1), ""),
            raw_subject,
        )
        rendered_html = _VAR_PLACEHOLDER_RE.sub(
            lambda m: safe_html_map.get(m.group(1), ""),
            raw_html,
        )
        rendered_html = self.sanitize_html(rendered_html)
        lowered = rendered_html.lower()
        if rendered_html and "<body" not in lowered and "font-family" not in lowered:
            rendered_html = (
                "<div style=\"font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',"
                'Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.65;color:#18181b;">'
                f"{rendered_html}</div>"
            )
        text_body = re.sub(r"\n{3,}", "\n\n", _TAG_STRIP_RE.sub("", rendered_html)).strip()
        return {
            "subject": rendered_subject[:200],
            "html_body": rendered_html,
            "text_body": text_body,
        }

    def _sync_translations(
        self,
        payload: dict[str, Any],
        *,
        primary_locale: str = "vi",
        existing: EmailTemplate | None = None,
    ) -> None:
        """Chuẩn hóa bản dịch và sửa payload tại chỗ để đồng bộ trường top-level.

        Args:
            payload: Payload sẽ nhận translations đã làm sạch và trường dự phòng.
            primary_locale: Ngôn ngữ gốc được ưu tiên.
            existing: Mẫu hiện tại dùng để giữ dữ liệu chưa thay đổi.
        """
        raw_map = payload.get("translations")
        if raw_map is None and existing is not None:
            raw_map = dict(existing.translations or {})
        cleaned: dict[str, dict[str, Any]] = {}
        if isinstance(raw_map, dict):
            for lang, entry in raw_map.items():
                if not isinstance(entry, dict):
                    continue
                code = str(lang).strip().lower()[:10]
                if not code:
                    continue
                cleaned[code] = {
                    "name": str(entry.get("name") or "")[:150],
                    "subject": str(entry.get("subject") or "")[:200],
                    "content": entry.get("content") if isinstance(entry.get("content"), dict) else {},
                    "html_body": self.sanitize_html(str(entry.get("html_body") or "")),
                }

        if not cleaned:
            base_name = str(payload.get("name") or (existing.name if existing else "") or "")[:150]
            base_subject = str(payload.get("subject") or (existing.subject if existing else "") or "")[:200]
            base_content = payload.get("content") or (existing.content if existing else {}) or {}
            base_html = str(payload.get("html_body") or (existing.html_body if existing else "") or "")
            cleaned[primary_locale] = {
                "name": base_name,
                "subject": base_subject,
                "content": base_content,
                "html_body": self.sanitize_html(base_html),
            }

        payload["translations"] = cleaned
        primary = cleaned.get(primary_locale) or cleaned.get("vi") or next(iter(cleaned.values()))
        if not payload.get("name"):
            payload["name"] = (
                primary.get("name") or (existing.name if existing else "") or payload.get("code", "")
            )
        if not payload.get("subject"):
            payload["subject"] = primary.get("subject") or (existing.subject if existing else "") or ""
        if not payload.get("content"):
            payload["content"] = primary.get("content") or (existing.content if existing else {}) or {}
        if not payload.get("html_body"):
            payload["html_body"] = primary.get("html_body") or (existing.html_body if existing else "") or ""

    def _persist_translation_rows(self, template: EmailTemplate) -> None:
        """Đồng bộ bản dịch vào DB và bỏ mapping ngôn ngữ không còn trong mẫu.

        Args:
            template: Mẫu đã lưu, có translations cần đồng bộ.
        """
        translations = template.translations if isinstance(template.translations, dict) else {}
        keep_language_ids: list[Any] = []
        for lang_code, entry in translations.items():
            if not isinstance(entry, dict):
                continue
            language = self.language_repository.find_by_code(str(lang_code))
            if language is None:
                continue
            raw_content = entry.get("content")
            self.translation_repository.upsert_translation(
                template=template,
                language=language,
                name=str(entry.get("name") or template.name)[:150],
                subject=str(entry.get("subject") or template.subject)[:200],
                content=raw_content if isinstance(raw_content, dict) else {},
                html_body=str(entry.get("html_body") or ""),
            )
            keep_language_ids.append(language.pk)
        if keep_language_ids:
            self.translation_repository.remove_missing_languages(template, keep_language_ids)

    def sanitize_html(self, raw_html: str) -> str:
        """Dựng lại HTML bằng allowlist sau khi giải entity và kiểm scheme của URL.

        Args:
            raw_html: HTML đầu vào cần làm sạch.

        Returns:
            Chuỗi HTML sau lọc và bỏ khoảng trắng hai đầu.
        """
        # Parser có trạng thái; mỗi lượt dùng một instance để không trộn nội dung giữa email chạy song song.
        return EmailHtmlSanitizer().sanitize(raw_html or "")
