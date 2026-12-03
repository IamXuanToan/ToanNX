import type { PublicShortLink } from "../../types/short-link.types";
import { ShortLinkLandingCard } from "../../components/short-link/short-link-landing-card";

/**
 * Trang trung gian công khai của một link rút gọn (dữ liệu tải phía client qua React Query).
 *
 * @param props - Dữ liệu và callback của component, gồm `slug`, `link`.
 * @param props.slug - Slug công khai dùng để tra cứu tài nguyên.
 * @param props.link - Link rút gọn hoặc liên kết đang được hiển thị.
 * @returns Cây React hiển thị link rút gọn theo dữ liệu và trạng thái hiện tại.
 */
export function ShortLinkLandingView({ slug, link }: { slug: string; link?: PublicShortLink }) {
  return (
    <div className="animate-in fade-in zoom-in-95 w-full max-w-lg duration-200">
      <ShortLinkLandingCard slug={slug} link={link} />
    </div>
  );
}
