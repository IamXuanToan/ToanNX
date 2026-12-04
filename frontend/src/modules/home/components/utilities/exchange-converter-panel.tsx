"use client";

import { ArrowLeftRight, Banknote, ExternalLink, RotateCw, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shares/components/ui/card";
import { Input } from "@/shares/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shares/components/ui/select";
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
import { formatDisplayNumber } from "@/shares/lib/number-format";

import { HOME_EXTERNAL_APIS } from "../../constants/api-endpoints";
import {
  resolveCurrencyDisplayName,
  useExchangeConverter,
  type VcbRateType,
} from "./hooks/use-exchange-converter";

const GLASS_CARD_CLASS =
  "rounded-2xl border-white/50 bg-white/45 shadow-lg shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-black/40 dark:shadow-black/20";

const GLASS_SUB_CLASS =
  "rounded-xl border border-white/50 bg-white/45 dark:border-white/10 dark:bg-white/[0.08]";

const HIGHLIGHT_CODES = ["USD", "EUR", "JPY"] as const;
const QUICK_AMOUNTS = ["1", "100", "1000", "10000"] as const;

/**
 * Định dạng chuỗi số tỷ giá Vietcombank.
 *
 * @param raw - Chuỗi số từ API.
 * @returns Chuỗi đã định dạng hoặc `-` nếu rỗng.
 */
function formatVcbNumber(raw: string): string {
  const num = Number.parseFloat(raw || "0");
  if (!Number.isFinite(num) || num <= 0) return "-";
  return formatDisplayNumber(num, { maximumFractionDigits: 2 });
}

/**
 * Giao diện Bảng tỷ giá Vietcombank & Quy đổi đa quốc gia tối ưu UI/UX:
 * - 3 thẻ nổi bật nhanh (USD, EUR, JPY) ở hàng trên.
 * - Cột trái: Quy đổi đa quốc gia gọn gàng kèm preset số tiền và tỷ giá đơn vị.
 * - Cột phải: Bảng 20 ngoại tệ Vietcombank có ô tìm kiếm nhanh, link chính thức và sticky header kính mờ.
 *
 * @returns Panel Tỷ giá & Quy đổi đa nước.
 */
export function ExchangeConverterPanel() {
  const locale = useLocale();
  const tUtil = useTranslations("common.home.utilities");
  const {
    amountInput,
    setAmountInput,
    fromCurrency,
    setFromCurrency,
    toCurrency,
    setToCurrency,
    rateType,
    setRateType,
    searchQuery,
    setSearchQuery,
    swapCurrencies,
    currencyOptions,
    unitRate,
    convertedAmount,
    filteredVcbItems,
    vcbData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useExchangeConverter();

  const highlights = HIGHLIGHT_CODES.flatMap((code) => {
    const found = vcbData?.items.find((item) => item.code === code);
    return found ? [found] : [];
  });

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{tUtil("ratesTitle")}</h1>
          <p className="text-foreground/75 text-xs font-medium">{tUtil("ratesSubtitle")}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={refetch}
          disabled={isFetching}
          className="h-9 rounded-full border-white/50 bg-white/45 backdrop-blur-md dark:border-white/10 dark:bg-black/30"
        >
          <RotateCw className={`mr-1.5 size-3.5 ${isFetching ? "animate-spin" : ""}`} />
          {tUtil("refresh")}
        </Button>
      </div>

      {isLoading ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[380px_1fr]">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      ) : isError || !vcbData || vcbData.stale ? (
        <Card className={GLASS_CARD_CLASS}>
          <CardContent className="text-foreground/75 py-8 text-center text-sm">
            {tUtil("ratesStale")}
          </CardContent>
        </Card>
      ) : (
        <>
          {highlights.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {highlights.map((item) => (
                <Card key={item.code} className={GLASS_CARD_CLASS}>
                  <CardContent className="space-y-1 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">
                        {item.code} · {resolveCurrencyDisplayName(item.code, item.name, locale)}
                      </span>
                      <Badge variant="outline" className="px-1.5 py-0 font-mono text-[10px]">
                        VND
                      </Badge>
                    </div>
                    <div className="flex items-baseline justify-between pt-0.5">
                      <span className="text-foreground/70 text-[11px]">{tUtil("ratesSell")}</span>
                      <span className="font-mono text-lg font-bold">
                        {formatVcbNumber(item.sell)} ₫
                      </span>
                    </div>
                    <div className="text-foreground/70 flex items-center justify-between border-t border-black/10 pt-1 text-[11px] dark:border-white/10">
                      <span>{tUtil("ratesTransfer")}</span>
                      <span className="font-mono font-medium">
                        {formatVcbNumber(item.transfer)} ₫
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}

          <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-[380px_1fr]">
            <Card className={`${GLASS_CARD_CLASS} flex flex-col`}>
              <CardHeader className="px-4 pt-3.5 pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <Banknote className="text-primary size-4" />
                  <span>{tUtil("ratesConverterTitle")}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-3 px-4 pb-4">
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <span className="block text-xs font-medium">{tUtil("ratesTypeLabel")}</span>
                    <Select
                      value={rateType}
                      onValueChange={(value) => setRateType(value as VcbRateType)}
                    >
                      <SelectTrigger className="h-9 w-full rounded-xl bg-white/55 text-xs dark:bg-black/30">
                        <SelectValue placeholder={tUtil("ratesTypeLabel")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sell">{tUtil("ratesTypeSell")}</SelectItem>
                        <SelectItem value="transfer">{tUtil("ratesTypeTransfer")}</SelectItem>
                        <SelectItem value="cash">{tUtil("ratesTypeCash")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="rate-amount" className="text-xs font-medium">
                        {tUtil("ratesAmount")}
                      </label>
                      <div className="flex items-center gap-1">
                        {QUICK_AMOUNTS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setAmountInput(preset)}
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors ${
                              amountInput === preset
                                ? "bg-primary text-primary-foreground"
                                : "text-foreground/70 bg-black/5 hover:bg-black/10 dark:bg-white/10"
                            }`}
                          >
                            {formatDisplayNumber(Number(preset))}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input
                      id="rate-amount"
                      type="number"
                      min="0"
                      step="any"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="h-10 rounded-xl bg-white/55 font-mono dark:bg-black/30"
                    />
                  </div>

                  <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                    <div className="space-y-1">
                      <span className="block text-xs font-medium">{tUtil("ratesFrom")}</span>
                      <Select value={fromCurrency} onValueChange={setFromCurrency}>
                        <SelectTrigger className="h-10 w-full rounded-xl bg-white/55 text-xs dark:bg-black/30">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {currencyOptions.map((c) => (
                            <SelectItem key={c.code} value={c.code}>
                              {c.code} · {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={swapCurrencies}
                      aria-label={tUtil("ratesSwap")}
                      className="size-10 rounded-xl border-white/50 bg-white/55 dark:border-white/10 dark:bg-black/30"
                    >
                      <ArrowLeftRight className="size-4" />
                    </Button>

                    <div className="space-y-1">
                      <span className="block text-xs font-medium">{tUtil("ratesTo")}</span>
                      <Select value={toCurrency} onValueChange={setToCurrency}>
                        <SelectTrigger className="h-10 w-full rounded-xl bg-white/55 text-xs dark:bg-black/30">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {currencyOptions.map((c) => (
                            <SelectItem key={c.code} value={c.code}>
                              {c.code} · {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className={`${GLASS_SUB_CLASS} px-3.5 py-3`}>
                  <div className="text-foreground/70 font-mono text-xs">
                    {amountInput || "0"} {fromCurrency} =
                  </div>
                  <div className="text-primary mt-0.5 font-mono text-2xl font-bold">
                    {convertedAmount !== null
                      ? formatDisplayNumber(convertedAmount, {
                          minimumFractionDigits: toCurrency === "VND" ? 0 : 2,
                          maximumFractionDigits: toCurrency === "VND" ? 0 : 4,
                        })
                      : "-"}{" "}
                    {toCurrency}
                  </div>
                  {unitRate !== null ? (
                    <div className="text-foreground/65 mt-1 font-mono text-[11px]">
                      1 {fromCurrency} ={" "}
                      {formatDisplayNumber(unitRate, {
                        maximumFractionDigits: toCurrency === "VND" ? 2 : 6,
                      })}{" "}
                      {toCurrency}
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card className={`${GLASS_CARD_CLASS} flex min-h-0 flex-col`}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-2">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-sm font-semibold">
                    {tUtil("ratesTableTitle")}
                  </CardTitle>
                  <Badge variant="outline" className="font-mono text-xs">
                    {formatExplicitDate(vcbData.date)}
                  </Badge>
                  <AppTooltip content={HOME_EXTERNAL_APIS.vietcombankRatesPage}>
                    <a
                      href={HOME_EXTERNAL_APIS.vietcombankRatesPage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-foreground/70 hover:text-primary inline-flex items-center gap-1 text-xs font-medium transition-colors hover:underline"
                    >
                      <span>{tUtil("ratesOfficialLink")}</span>
                      <ExternalLink className="size-3" />
                    </a>
                  </AppTooltip>
                </div>

                <div className="relative w-full sm:w-56">
                  <Search className="text-foreground/50 pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={tUtil("ratesSearchPlaceholder")}
                    className="h-8 rounded-lg bg-white/55 pl-8 text-xs dark:bg-black/30"
                  />
                </div>
              </CardHeader>
              <CardContent className="flex min-h-0 flex-1 flex-col px-4 pb-3">
                <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-white/50 bg-white/25 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.03] [&_[data-slot=table-container]]:h-full [&_[data-slot=table-container]]:overflow-y-auto">
                  <Table>
                    <TableHeader className="sticky top-0 z-10 bg-white/45 backdrop-blur-xl dark:bg-black/45 [&_tr]:border-b [&_tr]:border-white/50 dark:[&_tr]:border-white/10">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-foreground/70 h-10 px-3 text-[11px] font-semibold tracking-wider uppercase sm:px-4">
                          {tUtil("ratesCode")}
                        </TableHead>
                        <TableHead className="text-foreground/70 h-10 px-3 text-[11px] font-semibold tracking-wider uppercase sm:px-4">
                          {tUtil("ratesName")}
                        </TableHead>
                        <TableHead className="text-foreground/70 h-10 px-3 text-right text-[11px] font-semibold tracking-wider uppercase sm:px-4">
                          {tUtil("ratesCash")}
                        </TableHead>
                        <TableHead className="text-foreground/70 h-10 px-3 text-right text-[11px] font-semibold tracking-wider uppercase sm:px-4">
                          {tUtil("ratesTransfer")}
                        </TableHead>
                        <TableHead className="text-foreground/70 h-10 px-3 text-right text-[11px] font-semibold tracking-wider uppercase sm:px-4">
                          {tUtil("ratesSell")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredVcbItems.map((item) => (
                        <TableRow
                          key={item.code}
                          className="border-black/5 hover:bg-white/35 dark:border-white/10 dark:hover:bg-white/[0.05]"
                        >
                          <TableCell className="py-2 font-mono text-xs font-bold sm:text-sm">
                            {item.code}
                          </TableCell>
                          <TableCell className="py-2 text-xs sm:text-sm">
                            {resolveCurrencyDisplayName(item.code, item.name, locale)}
                          </TableCell>
                          <TableCell className="py-2 text-right font-mono text-xs sm:text-sm">
                            {formatVcbNumber(item.cash)}
                          </TableCell>
                          <TableCell className="py-2 text-right font-mono text-xs sm:text-sm">
                            {formatVcbNumber(item.transfer)}
                          </TableCell>
                          <TableCell className="py-2 text-right font-mono text-xs font-semibold sm:text-sm">
                            {formatVcbNumber(item.sell)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <p className="text-foreground/65 mt-2 text-right text-[11px] font-medium">
                  {tUtil("ratesSource")}
                </p>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
