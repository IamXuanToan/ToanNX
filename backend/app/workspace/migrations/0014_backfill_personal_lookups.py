"""Gắn dữ liệu legacy vào danh mục theo từng chủ sở hữu, không sửa snapshot cũ."""

from typing import Any

from django.db import migrations


def backfill_lookups(apps: Any, schema_editor: Any) -> None:
    """Đọc theo lô 500; cache danh mục trong từng lô, cập nhật FK theo lô 100."""
    option_model = apps.get_model("workspace", "WorkspaceOption")
    provider_model = apps.get_model("workspace", "SubscriptionProvider")
    bindings = (
        (
            "Asset",
            (
                ("brand", "ASSET_BRAND"),
                ("category", "ASSET_CATEGORY"),
                ("status", "ASSET_STATUS"),
                ("purchase_channel", "ASSET_PURCHASE_CHANNEL"),
                ("warranty_type", "ASSET_WARRANTY_TYPE"),
            ),
        ),
        ("Subscription", (("provider", None), ("category", "SUBSCRIPTION_CATEGORY"))),
        ("VaultItem", (("category", "VAULT_CATEGORY"),)),
    )
    for model_name, fields in bindings:
        model = apps.get_model("workspace", model_name)
        selected = [
            "id",
            "owner_id",
            *(name for name, _ in fields),
            *(f"{name}_ref_id" for name, _ in fields),
        ]
        if model_name == "Subscription":
            selected.append("manage_url")
        rows = (
            model.objects.filter(deleted_at__isnull=True)
            .order_by("pk")
            .values(*selected)
            .iterator(chunk_size=500)
        )
        batch: list[Any] = []
        cache: dict[tuple[Any, ...], Any] = {}
        for row_number, row in enumerate(rows, 1):
            updated: dict[str, Any] = {}
            for field, kind in fields:
                raw = str(row[field] or "").strip()
                if not raw or row[f"{field}_ref_id"] is not None:
                    continue
                choices = dict(model._meta.get_field(field).choices or ())
                if choices and raw not in choices:
                    continue
                name = str(choices.get(raw, raw))
                code = raw if choices else ""
                key = (row["owner_id"], kind, name.lower())
                if key not in cache:
                    lookup = provider_model if kind is None else option_model
                    filters = {"owner_id": row["owner_id"], "deleted_at__isnull": True, "name__iexact": name}
                    if kind is not None:
                        filters["kind"] = kind
                    entry = lookup.objects.filter(**filters).first()
                    if entry is None:
                        values = {"owner_id": row["owner_id"], "name": name}
                        if kind is None:
                            values["default_manage_url"] = row.get("manage_url") or ""
                        else:
                            values.update(kind=kind, semantic_code=code)
                        entry = lookup.objects.create(**values)
                    cache[key] = entry
                entry = cache[key]
                if kind is not None and entry.semantic_code != code:
                    continue
                updated[f"{field}_ref_id"] = entry.pk
            if updated:
                batch.append(
                    model(
                        id=row["id"],
                        **{
                            f"{name}_ref_id": updated.get(f"{name}_ref_id", row[f"{name}_ref_id"])
                            for name, _ in fields
                        },
                    )
                )
            if row_number % 500 == 0:
                model.objects.bulk_update(batch, [f"{name}_ref" for name, _ in fields], batch_size=100)
                batch.clear()
                cache.clear()
        if batch:
            model.objects.bulk_update(batch, [f"{name}_ref" for name, _ in fields], batch_size=100)


class Migration(migrations.Migration):
    """Không seed mọi enum cho mọi user; chỉ tạo danh mục có dữ liệu đang dùng."""

    dependencies = [("workspace", "0013_alter_subscription_manage_url")]
    operations = [migrations.RunPython(backfill_lookups, migrations.RunPython.noop)]
