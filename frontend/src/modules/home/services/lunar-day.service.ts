import { safeFetch } from "@/shares/lib/api/safe-fetch";

import { HOME_EXTERNAL_APIS } from "../constants/api-endpoints";

/**
 * Dữ liệu gồm `chi`, `khung`, `ten`, dùng trong phần xử lý tương ứng của module.
 */
export interface LiuAuspiciousHour {
  chi: string;
  khung: string;
  ten: string;
}

/**
 * Dữ liệu gồm `ngay_duong`, `thu`, `ngay_am`, `am_lich`, `can_chi`, `nap_am`, `truc`, `sao_28`, `hoang_dao`, `hac_dao`, `muc`, `danh_gia`, `gio_hoang_dao`, `viec_nen_lam`, `viec_nen_tranh`, `huong`, `tuoi_hop`, `tuoi_ky`, `ban_quyen`, dùng trong phần xử lý tương ứng của module.
 */
export interface LiuDayDetail {
  ngay_duong: string;
  thu: string;
  ngay_am: string;
  am_lich: {
    ngay: number;
    thang: number;
    nam: number;
  };
  can_chi: {
    ngay: string;
    thang: string;
    nam: string;
  };
  nap_am: string;
  truc: string;
  sao_28: string;
  hoang_dao: string | null;
  hac_dao: string | null;
  muc: string;
  danh_gia: string;
  gio_hoang_dao: LiuAuspiciousHour[];
  viec_nen_lam: string[];
  viec_nen_tranh: string[];
  huong: {
    hy: string;
    tai: string;
    xung: string;
  };
  tuoi_hop: string[];
  tuoi_ky: string[];
  ban_quyen?: string;
}

/**
 * Service gọi API miễn phí LIUGEMS (`liu.com.vn/api/ngay/{YYYY-MM-DD}`) trực tiếp từ trình duyệt
 * để lấy thông tin ngày tốt/xấu, Can Chi, Giờ Hoàng Đạo, việc nên làm/tránh.
 */
export const lunarDayService = {
  /**
   * Tra cứu chi tiết phong thủy & lịch vạn niên của một ngày dương lịch.
   *
   * @param isoDate - Chuỗi ngày `YYYY-MM-DD`.
   * @param signal - Tín hiệu hủy request từ React Query.
   * @returns Chi tiết ngày tốt/xấu từ LIUGEMS hoặc `null` nếu lỗi/timeout.
   */
  async fetchDayDetail(isoDate: string, signal?: AbortSignal): Promise<LiuDayDetail | null> {
    try {
      const res = await safeFetch(`${HOME_EXTERNAL_APIS.liuDayApi}/${isoDate}`, { signal });
      if (!res.ok) return null;
      return (await res.json()) as LiuDayDetail;
    } catch {
      return null;
    }
  },
};
