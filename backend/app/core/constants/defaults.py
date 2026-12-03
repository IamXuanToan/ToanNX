"""Hằng số mặc định dùng chung toàn hệ thống (ngôn ngữ, múi giờ, tiền tệ, HTTP)."""

DEFAULT_LOCALE = "vi"
ENGLISH_LOCALE = "en"
SUPPORTED_LOCALES = (DEFAULT_LOCALE, ENGLISH_LOCALE)

DEFAULT_TIMEZONE = "Asia/Ho_Chi_Minh"
DEFAULT_CURRENCY_CODE = "VND"

DEFAULT_HTTP_ACCEPT_LANGUAGE = "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7"
DEFAULT_HTTP_ENCODING = "utf-8"
CONTENT_TYPE_JSON = "application/json"
CONTENT_TYPE_CSV = "text/csv"
CONTENT_TYPE_BINARY = "application/octet-stream"
LOOKUP_REPLACEMENT_LIMIT = 100
# Chặn phân trang quá sâu và phép nhân OFFSET vượt bigint trên các luồng phân trang thủ công.
MAX_DEEP_PAGE_NUMBER = 10_000
