"use client";

import { Coins, ExternalLink, Globe, RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";

import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shares/components/ui/card";
import { Skeleton } from "@/shares/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shares/components/ui/table";
import { formatExplicitDate } from "@/shares/lib/date-time-format";
import { formatDisplayNumber, formatVndText } from "@/shares/lib/number-format";

import { GOLD_BRAND_LINKS } from "../../constants/gold-brand-links";
import type { GoldPriceEntry } from "../../services/gold-price.service";
import { type GoldUnit, useGoldCrypto } from "./hooks/use-gold-crypto";

const GLASS_CARD_CLASS =
  "rounded-2xl border-white/50 bg-white/45 shadow-lg shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-black/40 dark:shadow-black/20";

/**
 * Quy đổi và định dạng giá vàng theo đơn vị đang chọn (`chi` = giá lượng / 10, `luong` = giá gốc).
 * Vàng thế giới (`USD`) luôn giữ nguyên đơn vị USD/Ounce.
 *
 * @param value - Giá trị gốc từ API (VNĐ/lượng hoặc USD/oz).
 * @param currency - Mã tiền tệ (`VND` hoặc `USD`).
 * @param unit - Đơn vị hiển thị cho vàng trong nước (`chi` | `luong`).
 * @returns Chuỗi giá đã định dạng.
 */
function formatGoldPrice(value: number, currency: string, unit: GoldUnit): string {
  if (currency === "USD") {
    return `$${formatDisplayNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  const scaled = unit === "chi" ? value / 10 : value;
  return formatVndText(scaled);
}

/**
 * Tìm một mã vàng nổi bật từ danh sách theo thứ tự ưu tiên.
 *
 * @param items - Danh sách mã vàng.
 * @param codes - Danh sách mã cần tìm.
 * @returns Phần tử đầu tiên khớp hoặc `null`.
 */
function findHighlightItem(items: GoldPriceEntry[], codes: string[]): GoldPriceEntry | null {
  for (const code of codes) {
    const found = items.find((item) => item.code === code);
    if (found) return found;
  }
  return null;
}

/**
 * Giao diện Bảng giá vàng (Vang.today) tối ưu UI/UX:
 * - 3 thẻ nổi bật phía trên (SJC 9999, Nhẫn SJC 9999, Thế giới XAU/USD).
 * - Bảng chi tiết phía dưới có sticky header kính mờ đồng điệu, bỏ badge lặp lại.
 * - Vừa khít 100vh không scroll toàn trang, mặc định hiển thị Theo Chỉ (1 lượng = 10 chỉ).
 *
 * @returns Panel Bảng giá vàng.
 */
export function GoldCryptoPanel() {
  const tUtil = useTranslations("common.home.utilities");
  const { unit, setUnit, snapshot, isLoading, isFetching, isError, refetch } = useGoldCrypto();

  const items = snapshot?.goldItems ?? [];
  const sjcHighlight = findHighlightItem(items, ["SJL1L10", "VNGSJC"]);
  const ringHighlight = findHighlightItem(items, ["SJ9999"]);
  const worldHighlight = findHighlightItem(items, ["XAUUSD"]);
  const highlights = [sjcHighlight, ringHighlight, worldHighlight].filter(
    (entry): entry is GoldPriceEntry => entry !== null,
  );

  const unitShortLabel = unit === "chi" ? tUtil("goldUnitChiLabel") : tUtil("goldUnitLuongLabel");

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{tUtil("goldTitle")}</h1>
          <p className="text-foreground/75 text-xs font-medium">{tUtil("goldSubtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full border border-white/50 bg-white/45 p-1 backdrop-blur-md dark:border-white/10 dark:bg-black/30">
            <Button
              type="button"
              size="sm"
              variant={unit === "chi" ? "default" : "ghost"}
              onClick={() => setUnit("chi")}
              className="h-8 rounded-full px-3 text-xs"
            >
              {tUtil("goldUnitChi")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={unit === "luong" ? "default" : "ghost"}
              onClick={() => setUnit("luong")}
              className="h-8 rounded-full px-3 text-xs"
            >
              {tUtil("goldUnitLuong")}
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-9 rounded-full border-white/50 bg-white/45 backdrop-blur-md dark:border-white/10 dark:bg-black/30"
          >
            <RotateCw className={`mr-1.5 size-3.5 ${isFetching ? "animate-spin" : ""}`} />
            {tUtil("refresh")}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="min-h-0 flex-1 rounded-2xl" />
      ) : isError || !snapshot ? (
        <Card className={GLASS_CARD_CLASS}>
          <CardContent className="text-foreground/75 py-8 text-center text-sm">
            {tUtil("loadError")}
          </CardContent>
        </Card>
      ) : (
        <>
          {highlights.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {highlights.map((entry) => {
                const isWorld = entry.currency === "USD";
                return (
                  <Card key={entry.code} className={GLASS_CARD_CLASS}>
                    <CardContent className="space-y-1.5 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-foreground/80 flex items-center gap-1.5 text-xs font-semibold">
                          {isWorld ? (
                            <Globe className="size-3.5 text-sky-500" />
                          ) : (
                            <Coins className="size-3.5 text-amber-500" />
                          )}
                          {entry.name}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            entry.changeSell === 0
                              ? "text-foreground/60"
                              : entry.changeSell > 0
                                ? "text-emerald-600"
                                : "text-destructive"
                          }`}
                        >
                          {entry.changeSell > 0 ? "+" : ""}
                          {entry.changeSell === 0
                            ? "0"
                            : formatGoldPrice(entry.changeSell, entry.currency, unit)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-lg font-bold sm:text-xl">
                          {formatGoldPrice(entry.sell, entry.currency, unit)}
                        </span>
                        <span className="text-foreground/65 font-mono text-[11px]">
                          {isWorld ? tUtil("goldUnitOunceLabel") : unitShortLabel}
                        </span>
                      </div>
                      <div className="text-foreground/70 flex items-center justify-between border-t border-black/10 pt-1.5 text-[11px] dark:border-white/10">
                        <span>{tUtil("goldBuy")}</span>
                        <span className="font-mono font-medium">
                          {formatGoldPrice(entry.buy, entry.currency, unit)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : null}

          <Card className={`${GLASS_CARD_CLASS} flex min-h-0 flex-1 flex-col`}>
            <CardHeader className="flex flex-row items-center justify-between px-4 pt-3.5 pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <span>{tUtil("goldSectionTitle")}</span>
                <Badge variant="outline" className="font-mono text-[11px] font-medium">
                  {unitShortLabel}
                </Badge>
              </CardTitle>
              {snapshot.goldDate ? (
                <Badge variant="outline" className="font-mono text-xs">
                  {snapshot.goldTime ? `${snapshot.goldTime} · ` : ""}
                  {formatExplicitDate(snapshot.goldDate)}
                </Badge>
              ) : null}
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col px-4 pb-3">
              {snapshot.goldError || items.length === 0 ? (
                <p className="text-foreground/75 py-4 text-sm">{tUtil("loadError")}</p>
              ) : (
                <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-white/50 bg-white/25 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.03] [&_[data-slot=table-container]]:h-full [&_[data-slot=table-container]]:overflow-y-auto">
                  <Table>
                    <TableHeader className="sticky top-0 z-10 bg-white/45 backdrop-blur-xl dark:bg-black/45 [&_tr]:border-b [&_tr]:border-white/50 dark:[&_tr]:border-white/10">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-foreground/70 h-10 px-3 text-[11px] font-semibold tracking-wider uppercase sm:px-4">
                          {tUtil("goldType")}
                        </TableHead>
                        <TableHead className="text-foreground/70 h-10 px-3 text-right text-[11px] font-semibold tracking-wider uppercase sm:px-4">
                          {tUtil("goldBuy")}
                        </TableHead>
                        <TableHead className="text-foreground/70 h-10 px-3 text-right text-[11px] font-semibold tracking-wider uppercase sm:px-4">
                          {tUtil("goldSell")}
                        </TableHead>
                        <TableHead className="text-foreground/70 h-10 px-3 text-right text-[11px] font-semibold tracking-wider uppercase sm:px-4">
                          {tUtil("goldChange")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item) => {
                        const brandLink = GOLD_BRAND_LINKS[item.code];
                        return (
                          <TableRow
                            key={item.code}
                            className="border-black/5 hover:bg-white/35 dark:border-white/10 dark:hover:bg-white/[0.05]"
                          >
                            <TableCell className="py-2 font-medium">
                              {brandLink ? (
                                <AppTooltip content={`${brandLink.brand} (${brandLink.url})`}>
                                  <a
                                    href={brandLink.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:text-primary inline-flex items-center gap-1.5 text-xs font-semibold transition-colors hover:underline sm:text-sm"
                                  >
                                    <span>{item.name}</span>
                                    <ExternalLink className="size-3 opacity-60" />
                                  </a>
                                </AppTooltip>
                              ) : (
                                <div className="text-xs font-semibold sm:text-sm">{item.name}</div>
                              )}
                              <div className="text-foreground/60 font-mono text-[10px]">
                                {item.code}
                                {item.currency === "USD" ? ` · ${tUtil("goldUnitOunceLabel")}` : ""}
                              </div>
                            </TableCell>
                            <TableCell className="py-2 text-right font-mono text-xs sm:text-sm">
                              {formatGoldPrice(item.buy, item.currency, unit)}
                            </TableCell>
                            <TableCell className="py-2 text-right font-mono text-xs font-semibold sm:text-sm">
                              {formatGoldPrice(item.sell, item.currency, unit)}
                            </TableCell>
                            <TableCell className="py-2 text-right font-mono text-xs">
                              {item.changeSell === 0 ? (
                                <span className="text-foreground/60">0</span>
                              ) : (
                                <span
                                  className={
                                    item.changeSell > 0 ? "text-emerald-600" : "text-destructive"
                                  }
                                >
                                  {item.changeSell > 0 ? "+" : ""}
                                  {formatGoldPrice(item.changeSell, item.currency, unit)}
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
              <p className="text-foreground/65 mt-2 text-right text-[11px] font-medium">
                {tUtil("goldSource")}
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
