"""Giữ dữ liệu seed từ data migration qua các test `transaction=True`.

Test transactional `flush` toàn bộ bảng khi kết thúc (`serialized_rollback` chỉ nạp lại lúc *bắt đầu* test),
nên dữ liệu seed (cấu hình, tiền tệ, chủ đề nhắc việc hệ thống, nền tảng...) mất ở các test sau và mất luôn
trong DB `--reuse-db` cho lần chạy kế tiếp. Module này chụp snapshot toàn bộ dữ liệu ngay sau khi dựng DB test
rồi khôi phục sau mỗi test transactional, không phải chép tay danh sách seed của từng migration.
"""

from typing import Any

import psycopg
import pytest
from django.conf import settings
from django.core.management import call_command
from django.db import DEFAULT_DB_ALIAS, connections
from psycopg import sql
from pytest_django.plugin import validate_django_db

from app.system.models.setting import Setting


def get_test_db_name(alias: str = DEFAULT_DB_ALIAS) -> str:
    """Tên DB test theo cấu hình (`DATABASES[alias]["TEST"]["NAME"]` hoặc `test_<NAME>`).

    Args:
        alias: Bí danh kết nối DB test trong cấu hình Django. Mặc định DEFAULT_DB_ALIAS.

    Returns:
        Tên DB test từ TEST.NAME, dự phòng test_<NAME> của bí danh kết nối.
    """
    config = settings.DATABASES[alias]
    return str(config.get("TEST", {}).get("NAME") or f"test_{config['NAME']}")


def uses_transactional_db(item: pytest.Item) -> bool:
    """True nếu test chạy kiểu transactional (sẽ `flush` DB khi teardown).

    Args:
        item: Ca kiểm thử pytest hiện tại cần đối chiếu marker và fixture.

    Returns:
        True khi marker hoặc fixture của test yêu cầu DB transactional có flush khi teardown.
    """
    marker = item.get_closest_marker("django_db")
    if marker is not None:
        transaction, reset_sequences, *_ = validate_django_db(marker)
        if transaction or reset_sequences:
            return True
    fixtures = getattr(item, "fixturenames", ())
    return "transactional_db" in fixtures or "live_server" in fixtures


def serialize_seed_data(alias: str = DEFAULT_DB_ALIAS) -> str:
    """Chụp toàn bộ dữ liệu hiện có trong DB test (lúc này chỉ có dữ liệu seed từ migration).

    Args:
        alias: Bí danh kết nối DB test trong cấu hình Django. Mặc định DEFAULT_DB_ALIAS.

    Returns:
        Chuỗi snapshot dữ liệu DB test theo serializer của Django, dùng để khôi phục sau flush.
    """
    return str(connections[alias].creation.serialize_db_to_string())


def restore_seed_data(snapshot: str, alias: str = DEFAULT_DB_ALIAS) -> None:
    """Xóa sạch DB test rồi nạp lại snapshot seed.

    Flush thêm một lần với `inhibit_post_migrate` vì flush của test đã phát `post_migrate` (tạo lại quyền, vai
    trò... với khóa chính mới), nạp snapshot chồng lên sẽ trùng khóa duy nhất.

    Args:
        snapshot: Dữ liệu chụp tại thời điểm đọc để so sánh hoặc xuất báo cáo.
        alias: Bí danh kết nối DB test trong cấu hình Django. Mặc định DEFAULT_DB_ALIAS.

    Raises:
        RuntimeError: Kết nối không trỏ vào DB test (chặn xóa nhầm DB dev).
    """
    connection = connections[alias]
    current = connection.settings_dict["NAME"]
    if current != get_test_db_name(alias):
        raise RuntimeError(f"Từ chối khôi phục seed: kết nối đang trỏ tới {current!r}, không phải DB test.")
    call_command("flush", database=alias, interactive=False, inhibit_post_migrate=True, verbosity=0)
    connection.creation.deserialize_db_from_string(snapshot)


def reused_test_db_lost_seed(alias: str = DEFAULT_DB_ALIAS) -> bool:
    """True nếu DB test dùng lại (`--reuse-db`) đã có bảng nhưng mất dữ liệu seed (bị flush ở lần chạy trước).

    Dùng bảng cấu hình hệ thống làm mốc vì data migration luôn seed sẵn bản ghi ở đó. DB chưa tồn tại hoặc
    chưa migrate xong thì trả False để pytest-django tự xử lý như bình thường.

    Args:
        alias: Bí danh kết nối DB test trong cấu hình Django. Mặc định DEFAULT_DB_ALIAS.

    Returns:
        True khi DB test dùng lại đã có bảng nhưng mất seed; False nếu còn seed hoặc DB chưa sẵn sàng.
    """
    config: dict[str, Any] = settings.DATABASES[alias]
    try:
        with psycopg.connect(
            dbname=get_test_db_name(alias),
            user=config.get("USER") or None,
            password=config.get("PASSWORD") or None,
            host=config.get("HOST") or "localhost",
            port=config.get("PORT") or None,
            connect_timeout=5,
        ) as conn:
            row = conn.execute("SELECT to_regclass(%s) IS NOT NULL", [Setting._meta.db_table]).fetchone()
            if not row or not row[0]:
                return False
            query = sql.SQL("SELECT EXISTS (SELECT 1 FROM {})").format(sql.Identifier(Setting._meta.db_table))
            exists = conn.execute(query).fetchone()
            return not (exists and exists[0])
    except psycopg.OperationalError:
        return False
