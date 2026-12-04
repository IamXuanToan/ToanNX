import { NotFoundView } from "@/modules/home/views/errors/not-found-view";

/**
 * Trang 404 theo ngôn ngữ.
 *
 * @returns Cây React hiển thị `not-found` theo dữ liệu và trạng thái hiện tại.
 */
export default function NotFound() {
  return <NotFoundView />;
}
