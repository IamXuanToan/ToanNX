# Tái hiện trước sửa G116

Lệnh: `DATABASE_URL=postgresql://postgres:123456@localhost:5432/toannx?sslmode=prefer uv run pytest --reuse-db app/workspace/tests/test_asset_create_api.py -k derived_decimal_overflow` (backend, PostgreSQL local).

Kết quả tool: 2 failed, 3 deselected. USD giá 999999999999.99 × tỷ giá 1000001 vượt precision 18/0; VND 9999999999999999.99 sau làm tròn vượt precision 18/2. Cả hai trả HTTP 500/DataError thay kỳ vọng 400. Đây là bản ghi tóm tắt từ output tool, không phải stdout thô được thu bằng script.
