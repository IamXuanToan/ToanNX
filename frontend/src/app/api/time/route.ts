import { NextResponse } from "next/server";

/** Ép Route Handler luôn thực thi động để trả giờ server mới nhất. */
export const dynamic = "force-dynamic";

/**
 * Trả về mốc thời gian chuẩn của server (epoch ms) để đồng bộ đồng hồ Client
 * khi đồng hồ hệ thống của người dùng bị lệch.
 *
 * @returns Phản hồi JSON chứa `nowMs` theo giờ server.
 */
export function GET() {
  return NextResponse.json({ nowMs: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
