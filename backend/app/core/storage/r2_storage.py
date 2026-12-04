"""Storage backend cho Cloudflare R2 Object Storage (chuẩn S3 API, Zero Egress)."""

from copy import copy
from typing import Any

from botocore.config import Config  # type: ignore[import-untyped]  # Botocore hiện có sẵn nhưng không kèm stub kiểu.
from django.conf import settings
from storages.backends.s3 import S3Storage

from app.core.constants.cache_control import PUBLIC_CACHE_CONTROL

_CONNECT_TIMEOUT_SECONDS = 3.0
_READ_TIMEOUT_SECONDS = 5.0


class R2Storage(S3Storage):
    """Storage adapter chuyên dụng cho Cloudflare R2.

    Kế thừa `S3Storage` và áp dụng các cấu hình tối ưu của Cloudflare R2:
    - Signature Version: s3v4
    - Default ACL: None (Cloudflare R2 không dùng ACLs như AWS S3)
    - Querystring Auth: False (URL public tĩnh dạng https://<custom_domain>/<path>)
    - File Overwrite: False (không ghi đè file trùng tên)
    - Addressing Style: path
    - Region Name: auto
    - Cache-Control công khai 1 năm, `immutable`: khóa file là UUID mới mỗi lần tải lên/thay nội dung
      nên không bao giờ cache nhầm bản cũ; Cloudflare (media.toannx.com) trả lượt xem lặp từ cache, không
      tốn thao tác loại B của R2 (gói free 10 triệu/tháng).
    """

    default_acl = None
    signature_version = "s3v4"
    querystring_auth = False
    file_overwrite = False
    region_name = "auto"
    addressing_style = "path"
    # django-storages khai báo Config động; giữ Any tại ranh giới SDK không có stub kiểu.
    client_config: Any
    transfer_config: Any

    def __init__(self, **settings_dict: Any) -> None:
        """Khởi tạo R2 và giới hạn thời gian mỗi bước mạng, không để SDK tự thử lại ngầm.

        Args:
            **settings_dict: Tùy chọn S3Storage ghi đè settings Django. Giữ cấu hình signer,
                addressing style và proxy; timeout kết nối/đọc bị giới hạn tối đa 3/5 giây.
        """
        account_id = getattr(settings, "CLOUDFLARE_R2_ACCOUNT_ID", "")
        endpoint_url = getattr(settings, "CLOUDFLARE_R2_ENDPOINT_URL", "")
        if not endpoint_url and account_id:
            endpoint_url = f"https://{account_id}.r2.cloudflarestorage.com"

        settings_dict.setdefault("access_key", getattr(settings, "CLOUDFLARE_R2_ACCESS_KEY_ID", ""))
        settings_dict.setdefault("secret_key", getattr(settings, "CLOUDFLARE_R2_SECRET_ACCESS_KEY", ""))
        settings_dict.setdefault("bucket_name", getattr(settings, "CLOUDFLARE_R2_BUCKET_NAME", ""))
        settings_dict.setdefault("endpoint_url", endpoint_url)

        custom_domain = getattr(settings, "CLOUDFLARE_R2_CUSTOM_DOMAIN", "")
        if custom_domain:
            cleaned_domain = custom_domain.replace("https://", "").replace("http://", "").rstrip("/")
            settings_dict.setdefault("custom_domain", cleaned_domain)

        settings_dict.setdefault("object_parameters", {"CacheControl": PUBLIC_CACHE_CONTROL})
        super().__init__(**settings_dict)
        # Merge sau khi S3Storage dựng Config để giữ nguyên signer/path-style/proxy đã cấu hình.
        # SDK không retry ngầm: caller quản lý lỗi và thử lại trong ngân sách serverless.
        self.client_config = self.client_config.merge(
            Config(
                connect_timeout=min(
                    self.client_config.connect_timeout or _CONNECT_TIMEOUT_SECONDS, _CONNECT_TIMEOUT_SECONDS
                ),
                read_timeout=min(
                    self.client_config.read_timeout or _READ_TIMEOUT_SECONDS, _READ_TIMEOUT_SECONDS
                ),
                retries={"total_max_attempts": 1},
            )
        )
        # Download stream có lớp retry riêng ngoài botocore; sao chép để không sửa Config dùng chung.
        self.transfer_config = copy(self.transfer_config)
        self.transfer_config.num_download_attempts = 1
