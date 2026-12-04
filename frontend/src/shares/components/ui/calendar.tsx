"use client";

import * as React from "react";
import { cn } from "cn";
import { DayPicker, getDefaultClassNames, type DayButton, type Locale } from "react-day-picker";

import { Button, buttonVariants } from "@/shares/components/ui/button";
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from "lucide-react";

/**
 * Hiển thị phần giao diện lịch vạn niên và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `classNames`, `showOutsideDays` =
 * true, `captionLayout` = "label", `buttonVariant` = "ghost", `locale`, `formatters`, `components`,
 * `props`.
 * @param props.className - Class name to add to the root element.
 * @param props.classNames - Change the class names used by DayPicker. Use this prop when you need to change the default class names — for example, when importing the style via CSS modules or when using a CSS framework.
 * @param props.showOutsideDays - Show the outside days (days falling in the next or the previous month). **Note:** when a {@link broadcastCalendar} is set, this prop defaults to true. Mặc định `true`.
 * @param props.captionLayout - Show dropdowns to navigate between months or years. - `label`: Displays the month and year as a label. Default value. - `dropdown`: Displays dropdowns for both month and year navigation. - `dropdown-months`: Displays a dropdown only for the month navigation. - `dropdown-years`: Displays a dropdown only for the year navigation. **Note:** By default, showing the dropdown will set the {@link startMonth} to 100 years ago and {@link endMonth} to the end of the current year. You can override this behavior by explicitly setting `startMonth` and `endMonth`. Mặc định `"label"`.
 * @param props.buttonVariant - Biến thể giao diện của nút mở control. Mặc định `"ghost"`.
 * @param props.locale - Object locale của react-day-picker dùng để dịch ngày và nhãn của lịch.
 * @param props.formatters - Formatters used to format dates to strings. Use this prop to override the default functions.
 * @param props.components - Change the components used for rendering the calendar elements.
 * @returns Cây React hiển thị lịch vạn niên theo dữ liệu và trạng thái hiện tại.
 */
function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  locale,
  formatters,
  components,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"];
}) {
  const defaultClassNames = getDefaultClassNames();

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "group/calendar bg-background p-3 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(10)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
        String.raw`rtl:**:[.rdp-button\_next>svg]:rotate-180`,
        String.raw`rtl:**:[.rdp-button\_previous>svg]:rotate-180`,
        className,
      )}
      captionLayout={captionLayout}
      locale={locale}
      formatters={{
        /**
         * Định dạng tên tháng trong menu chọn tháng của lịch.
         *
         * @param date - Ngày hoặc mốc thời gian cần xử lý.
         * @returns Tên tháng viết tắt theo locale của lịch hoặc locale mặc định của môi trường.
         */
        formatMonthDropdown: (date) => date.toLocaleString(locale?.code, { month: "short" }),
        ...formatters,
      }}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn("relative flex flex-col gap-4 md:flex-row", defaultClassNames.months),
        month: cn("flex w-full flex-col gap-3", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
          defaultClassNames.nav,
        ),
        button_previous: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-8 p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: buttonVariant }),
          "size-8 p-0 select-none aria-disabled:opacity-50",
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          "flex h-8 w-full items-center justify-center px-8",
          defaultClassNames.month_caption,
        ),
        dropdowns: cn(
          "flex h-8 w-full items-center justify-center gap-2 text-sm font-semibold",
          defaultClassNames.dropdowns,
        ),
        dropdown_root: cn("relative rounded-(--cell-radius)", defaultClassNames.dropdown_root),
        dropdown: cn("absolute inset-0 bg-popover opacity-0", defaultClassNames.dropdown),
        caption_label: cn(
          "font-semibold select-none",
          captionLayout === "label"
            ? "text-sm"
            : "flex items-center gap-1 rounded-(--cell-radius) text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label,
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 text-center rounded-(--cell-radius) text-xs font-medium text-muted-foreground select-none py-1.5",
          defaultClassNames.weekday,
        ),
        week: cn("mt-1 flex w-full", defaultClassNames.week),
        week_number_header: cn("w-(--cell-size) select-none", defaultClassNames.week_number_header),
        week_number: cn(
          "text-[0.8rem] text-muted-foreground select-none",
          defaultClassNames.week_number,
        ),
        day: cn(
          "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
          props.showWeekNumber
            ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
            : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
          defaultClassNames.day,
        ),
        range_start: cn(
          "relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted",
          defaultClassNames.range_start,
        ),
        range_middle: cn("rounded-none", defaultClassNames.range_middle),
        range_end: cn(
          "relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted",
          defaultClassNames.range_end,
        ),
        today: cn(
          "rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none",
          defaultClassNames.today,
        ),
        outside: cn(
          "text-muted-foreground aria-selected:text-muted-foreground",
          defaultClassNames.outside,
        ),
        disabled: cn("text-muted-foreground opacity-50", defaultClassNames.disabled),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        /**
         * Hiển thị phần giao diện lịch vạn niên và kết nối các tương tác của component.
         *
         * @param props - Dữ liệu và callback của component, gồm `className`, `rootRef`, `props`.
         * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
         * @param props.rootRef - Ref for the root element, used when `animate` is `true`.
         * @returns Cây React hiển thị lịch vạn niên theo dữ liệu và trạng thái hiện tại.
         */
        Root: ({ className, rootRef, ...props }) => {
          return <div data-slot="calendar" ref={rootRef} className={cn(className)} {...props} />;
        },
        /**
         * Hiển thị phần giao diện lịch vạn niên và kết nối các tương tác của component.
         *
         * @param props - Dữ liệu và callback của component, gồm `className`, `orientation`, `props`.
         * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
         * @param props.orientation - Hướng hiển thị biểu tượng chevron của lịch.
         * @returns Cây React hiển thị lịch vạn niên theo dữ liệu và trạng thái hiện tại.
         */
        Chevron: ({ className, orientation, ...props }) => {
          if (orientation === "left") {
            return <ChevronLeftIcon className={cn("size-4", className)} {...props} />;
          }

          if (orientation === "right") {
            return <ChevronRightIcon className={cn("size-4", className)} {...props} />;
          }

          return <ChevronDownIcon className={cn("size-4", className)} {...props} />;
        },
        /**
         * Hiển thị phần giao diện lịch vạn niên và kết nối các tương tác của component.
         *
         * @param props - Dữ liệu và callback của component, gồm `props`.
         * @returns Cây React hiển thị lịch vạn niên theo dữ liệu và trạng thái hiện tại.
         */
        DayButton: ({ ...props }) => <CalendarDayButton locale={locale} {...props} />,
        /**
         * Hiển thị phần giao diện lịch vạn niên và kết nối các tương tác của component.
         *
         * @param props - Dữ liệu và callback của component, gồm `children`, `props`.
         * @param props.children - Nội dung con cần đặt trong khung hiển thị.
         * @returns Cây React hiển thị lịch vạn niên theo dữ liệu và trạng thái hiện tại.
         */
        WeekNumber: ({ children, ...props }) => {
          return (
            <td {...props}>
              <div className="flex size-(--cell-size) items-center justify-center text-center">
                {children}
              </div>
            </td>
          );
        },
        ...components,
      }}
      {...props}
    />
  );
}

/**
 * Hiển thị phần giao diện lịch vạn niên và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `day`, `modifiers`, `locale`,
 * `props`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.day - Đối tượng ngày cần kết xuất trong ô lịch.
 * @param props.modifiers - Các cờ trạng thái áp dụng cho ngày, như được chọn, bị khóa hoặc nằm ngoài tháng.
 * @param props.locale - Mã ngôn ngữ dùng để dịch nội dung và dựng URL.
 * @returns Cây React hiển thị lịch vạn niên theo dữ liệu và trạng thái hiện tại.
 */
function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const defaultClassNames = getDefaultClassNames();

  const ref = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-ring/50 data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 text-sm leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:ring-[3px] data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-r-(--cell-radius) data-[range-middle=true]:rounded-none data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-l-(--cell-radius) [&>span]:text-xs [&>span]:opacity-70",
        defaultClassNames.day,
        className,
      )}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };
