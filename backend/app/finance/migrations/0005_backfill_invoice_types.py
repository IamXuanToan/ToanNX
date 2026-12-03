"""Gắn loại hóa đơn legacy vào danh mục riêng theo owner."""

from typing import Any

from django.db import migrations


def backfill_invoice_types(apps: Any, schema_editor: Any) -> None:
    """Gắn FK còn trống theo owner/mã legacy, giữ nguyên mã loại và số báo cáo.

    Args:
        apps: Registry model lịch sử của migration, không dùng model runtime.
        schema_editor: Ngữ cảnh migration do Django truyền; không chạy SQL thủ công.
    """
    invoice_model = apps.get_model("finance", "Invoice")
    type_model = apps.get_model("finance", "InvoiceType")
    choices = dict(invoice_model._meta.get_field("doc_type").choices)
    cache: dict[tuple[Any, str], Any] = {}
    batch: list[Any] = []
    rows = (
        invoice_model.objects.filter(deleted_at__isnull=True, doc_type_ref_id__isnull=True)
        .order_by("pk")
        .values("id", "owner_id", "doc_type")
        .iterator(chunk_size=500)
    )
    for row_number, row in enumerate(rows, 1):
        code = row["doc_type"]
        if code not in choices:
            continue
        key = (row["owner_id"], code)
        if key not in cache:
            entry = type_model.objects.filter(
                owner_id=row["owner_id"], name__iexact=choices[code], deleted_at__isnull=True
            ).first()
            if entry is None:
                entry = type_model.objects.create(
                    owner_id=row["owner_id"], name=choices[code], semantic_code=code
                )
            cache[key] = entry
        if cache[key].semantic_code == code:
            batch.append(invoice_model(id=row["id"], doc_type_ref_id=cache[key].pk))
        if row_number % 500 == 0:
            invoice_model.objects.bulk_update(batch, ["doc_type_ref"], batch_size=100)
            batch.clear()
            cache.clear()
    if batch:
        invoice_model.objects.bulk_update(batch, ["doc_type_ref"], batch_size=100)


class Migration(migrations.Migration):
    """Tạo danh mục từ dữ liệu hiện có, không tạo danh mục trên lượt đăng nhập."""

    dependencies = [("finance", "0004_invoicetype_invoice_doc_type_ref_and_more")]
    operations = [migrations.RunPython(backfill_invoice_types, migrations.RunPython.noop)]
