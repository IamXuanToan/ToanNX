"use client";

import { cn } from "cn";

import { Badge } from "@/shares/components/ui/badge";

import {
  JOURNAL_MASK,
  useJournalFormat,
  type JournalValueContext,
} from "../../hooks/use-journal-format";

/**
 * Giá trị đầy đủ của một field ở trang chi tiết: danh sách thành chip, JSON dàn trang, văn bản dài xuống dòng.
 *
 * @param props - Giá trị thô; với danh sách, các phần tử trong `marked` được tô theo `tone` (thêm/bỏ).
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.marked - Các phần tử cần đánh dấu khác biệt khi hiển thị lịch sử. Mặc định `[]`.
 * @param props.tone - Mức sắc thái hiển thị hoặc giọng văn cần áp dụng.
 * @param props.fieldContext - Ngữ cảnh field dùng để dịch hoặc biểu diễn giá trị lịch sử.
 * @returns Nội dung hiển thị.
 */
export function JournalValue({
  value,
  marked = [],
  tone,
  fieldContext,
}: {
  value: unknown;
  marked?: unknown[];
  tone?: "added" | "removed";
  fieldContext?: JournalValueContext;
}) {
  const markedKeys = new Set(marked.map((item) => JSON.stringify(item)));
  const journal = useJournalFormat();
  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-muted-foreground">—</span>;
    return (
      <div className="flex flex-wrap gap-1.5">
        {value.map((item) => {
          const highlighted = markedKeys.has(JSON.stringify(item));
          const displayLabel =
            typeof item === "object"
              ? JSON.stringify(item)
              : journal.formatSingleItem(item, fieldContext);
          return (
            <Badge
              key={JSON.stringify(item)}
              variant="outline"
              className={cn(
                "text-xs font-normal break-all",
                typeof item === "object" ? "font-mono" : "",
                highlighted && tone === "added" && "border-success/40 bg-success/10 text-success",
                highlighted &&
                  tone === "removed" &&
                  "border-destructive/40 bg-destructive/10 text-destructive line-through",
              )}
            >
              {displayLabel}
            </Badge>
          );
        })}
      </div>
    );
  }
  if (value !== null && typeof value === "object") {
    return (
      <pre className="bg-muted/60 max-h-80 overflow-auto rounded-lg p-2 font-mono text-xs whitespace-pre-wrap">
        {JSON.stringify(value, null, 2)}
      </pre>
    );
  }
  if (value === JOURNAL_MASK)
    return <span className="text-muted-foreground">{journal.value(value, 120, fieldContext)}</span>;
  return (
    <span className="break-words whitespace-pre-wrap">
      {journal.value(value, Infinity, fieldContext)}
    </span>
  );
}
