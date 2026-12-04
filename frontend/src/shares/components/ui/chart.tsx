"use client";

import * as React from "react";
import { cn } from "cn";
import * as RechartsPrimitive from "recharts";
import type { TooltipValueType } from "recharts";

// Format: { THEME_NAME: CSS_SELECTOR }
const THEMES = { light: "", dark: ".dark" } as const;

const INITIAL_DIMENSION = { width: 320, height: 200 } as const;
/**
 * Cấu trúc dữ liệu `TooltipNameType` dùng cho biểu đồ theo các trường được khai báo.
 */
type TooltipNameType = number | string;

/**
 * Cấu trúc dữ liệu `ChartConfig` dùng cho biểu đồ theo các trường được khai báo.
 */
export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    icon?: React.ComponentType;
  } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: Record<keyof typeof THEMES, string> }
  )
>;

/**
 * Hợp đồng dữ liệu và callback cấu hình cho biểu đồ.
 */
type ChartContextProps = {
  config: ChartConfig;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

/**
 * Điều phối dữ liệu và các tương tác của giao diện biểu đồ.
 *
 * @returns Trạng thái và các thao tác biểu đồ, gồm `config`.
 * @throws `Error` khi điều kiện kiểm tra không đạt
 */
function useChart() {
  const context = React.useContext(ChartContext);

  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }

  return context;
}

/**
 * Hiển thị phần giao diện biểu đồ và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `id`, `className`, `children`, `config`,
 * `initialDimension` = INITIAL_DIMENSION, `props`.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.config - Cấu hình của biểu đồ hoặc phần giao diện hiện tại.
 * @param props.initialDimension - Chiều rộng và chiều cao ban đầu trước khi đo vùng chứa. Mặc định `INITIAL_DIMENSION`.
 * @returns Cây React hiển thị biểu đồ theo dữ liệu và trạng thái hiện tại.
 */
function ChartContainer({
  id,
  className,
  children,
  config,
  initialDimension = INITIAL_DIMENSION,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig;
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"];
  initialDimension?: {
    width: number;
    height: number;
  };
}) {
  const uniqueId = React.useId();
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`;

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={cn(
          "[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border flex aspect-video justify-center text-xs [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-hidden [&_.recharts-sector]:outline-hidden [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
          className,
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        <RechartsPrimitive.ResponsiveContainer initialDimension={initialDimension}>
          {children}
        </RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

/**
 * Hiển thị phần giao diện biểu đồ và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `id`, `config`.
 * @returns Cây React hiển thị biểu đồ theo dữ liệu và trạng thái hiện tại.
 */
const ChartStyle = ({ id, config }: { id: string; config: ChartConfig }) => {
  const colorConfig = Object.entries(config).filter(([, config]) => config.theme ?? config.color);

  if (!colorConfig.length) {
    return null;
  }

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: Object.entries(THEMES)
          .map(
            ([theme, prefix]) => `
${prefix} [data-chart=${id}] {
${colorConfig
  .map(([key, itemConfig]) => {
    const color = itemConfig.theme?.[theme as keyof typeof itemConfig.theme] ?? itemConfig.color;
    return color ? `  --color-${key}: ${color};` : null;
  })
  .join("\n")}
}
`,
          )
          .join("\n"),
      }}
    />
  );
};

const ChartTooltip = RechartsPrimitive.Tooltip;

/**
 * Hiển thị phần giao diện biểu đồ và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `active`, `payload`, `className`, `indicator` =
 * "dot", `hideLabel` = false, `hideIndicator` = false, `label`, `labelFormatter`, `labelClassName`,
 * `formatter`, `color`, `nameKey`, `labelKey`.
 * @param props.active - true để mở tooltip khi đã có activeIndex, false để ẩn; undefined để Recharts điều khiển theo tương tác chuột và bàn phím.
 * @param props.payload - Payload đã chuẩn bị cho request hoặc callback.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.indicator - Kiểu đường hoặc điểm chỉ báo trong biểu đồ. Mặc định `"dot"`.
 * @param props.hideLabel - Cờ ẩn nhãn trong phần hiển thị hiện tại. Mặc định `false`.
 * @param props.hideIndicator - Cờ ẩn dấu chỉ báo của chuỗi dữ liệu. Mặc định `false`.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.labelFormatter - Hàm định dạng nhãn hiển thị trong tooltip biểu đồ.
 * @param props.labelClassName - Các class bổ sung cho phần `label` của giao diện.
 * @param props.formatter - Hàm định dạng giá trị tooltip; nếu trả mảng, phần tử đầu là giá trị, phần tử thứ hai là tên đã định dạng.
 * @param props.color - Mã màu cần chuyển đổi hoặc áp dụng.
 * @param props.nameKey - Khóa dữ liệu dùng để đọc tên phần tử hoặc chuỗi biểu đồ.
 * @param props.labelKey - Khóa dữ liệu dùng để đọc nhãn hiển thị.
 * @returns Cây React hiển thị biểu đồ theo dữ liệu và trạng thái hiện tại.
 */
function ChartTooltipContent({
  active,
  payload,
  className,
  indicator = "dot",
  hideLabel = false,
  hideIndicator = false,
  label,
  labelFormatter,
  labelClassName,
  formatter,
  color,
  nameKey,
  labelKey,
}: React.ComponentProps<typeof RechartsPrimitive.Tooltip> &
  React.ComponentProps<"div"> & {
    hideLabel?: boolean;
    hideIndicator?: boolean;
    indicator?: "line" | "dot" | "dashed";
    nameKey?: string;
    labelKey?: string;
  } & Omit<
    RechartsPrimitive.DefaultTooltipContentProps<TooltipValueType, TooltipNameType>,
    "accessibilityLayer"
  >) {
  const { config } = useChart();

  const tooltipLabel = React.useMemo(() => {
    if (hideLabel || !payload?.length) {
      return null;
    }

    const [item] = payload;
    const key = `${labelKey ?? item?.dataKey ?? item?.name ?? "value"}`;
    const itemConfig = getPayloadConfigFromPayload(config, item, key);
    const value =
      !labelKey && typeof label === "string" ? (config[label]?.label ?? label) : itemConfig?.label;

    if (labelFormatter) {
      return (
        <div className={cn("font-medium", labelClassName)}>{labelFormatter(value, payload)}</div>
      );
    }

    if (!value) {
      return null;
    }

    return <div className={cn("font-medium", labelClassName)}>{value}</div>;
  }, [label, labelFormatter, payload, hideLabel, labelClassName, config, labelKey]);

  if (!active || !payload?.length) {
    return null;
  }

  const nestLabel = payload.length === 1 && indicator !== "dot";

  return (
    <div
      className={cn(
        "border-border/50 bg-background grid min-w-32 items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl",
        className,
      )}
    >
      {!nestLabel ? tooltipLabel : null}
      <div className="grid gap-1.5">
        {payload
          .filter((item) => item.type !== "none")
          .map((item, index) => {
            const key = `${nameKey ?? item.name ?? item.dataKey ?? "value"}`;
            const itemConfig = getPayloadConfigFromPayload(config, item, key);
            const indicatorColor = color ?? item.payload?.fill ?? item.color;

            return (
              <div
                key={index}
                className={cn(
                  "[&>svg]:text-muted-foreground flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5",
                  indicator === "dot" && "items-center",
                )}
              >
                {formatter && item?.value !== undefined && item.name ? (
                  formatter(item.value, item.name, item, index, item.payload)
                ) : (
                  <>
                    {itemConfig?.icon ? (
                      <itemConfig.icon />
                    ) : (
                      !hideIndicator && (
                        <div
                          className={cn(
                            "shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)",
                            {
                              "h-2.5 w-2.5": indicator === "dot",
                              "w-1": indicator === "line",
                              "w-0 border-[1.5px] border-dashed bg-transparent":
                                indicator === "dashed",
                              "my-0.5": nestLabel && indicator === "dashed",
                            },
                          )}
                          style={
                            {
                              "--color-bg": indicatorColor,
                              "--color-border": indicatorColor,
                            } as React.CSSProperties
                          }
                        />
                      )
                    )}
                    <div
                      className={cn(
                        "flex flex-1 justify-between leading-none",
                        nestLabel ? "items-end" : "items-center",
                      )}
                    >
                      <div className="grid gap-1.5">
                        {nestLabel ? tooltipLabel : null}
                        <span className="text-muted-foreground">
                          {itemConfig?.label ?? item.name}
                        </span>
                      </div>
                      {item.value != null && (
                        <span className="text-foreground font-mono font-medium tabular-nums">
                          {typeof item.value === "number"
                            ? item.value.toLocaleString()
                            : String(item.value)}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

const ChartLegend = RechartsPrimitive.Legend;

/**
 * Hiển thị phần giao diện biểu đồ và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu và callback của component, gồm `className`, `hideIcon` = false, `payload`,
 * `verticalAlign` = "bottom", `nameKey`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.hideIcon - Cờ ẩn biểu tượng trong nội dung hiển thị. Mặc định `false`.
 * @param props.payload - DefaultLegendContent.payload is omitted from Legend props. A custom payload can be passed here if desired, or it can be passed from the Legend "content" callback.
 * @param props.verticalAlign - Vertical alignment of the whole Legend container: - `bottom`: shows the Legend below chart, and chart height reduces automatically to make space for it. - `top`: shows the Legend above chart, and chart height reduces automatically. - `middle`: shows the Legend in the middle of chart, covering other content, and chart height remains unchanged. The exact behavior changes depending on `align` prop. Mặc định `"bottom"`.
 * @param props.nameKey - Khóa dữ liệu dùng để đọc tên phần tử hoặc chuỗi biểu đồ.
 * @returns Cây React hiển thị biểu đồ theo dữ liệu và trạng thái hiện tại.
 */
function ChartLegendContent({
  className,
  hideIcon = false,
  payload,
  verticalAlign = "bottom",
  nameKey,
}: React.ComponentProps<"div"> & {
  hideIcon?: boolean;
  nameKey?: string;
} & RechartsPrimitive.DefaultLegendContentProps) {
  const { config } = useChart();

  if (!payload?.length) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5",
        verticalAlign === "top" ? "pb-3" : "pt-3",
        className,
      )}
    >
      {payload
        .filter((item) => item.type !== "none")
        .map((item, index) => {
          const key = `${nameKey ?? item.dataKey ?? "value"}`;
          const itemConfig = getPayloadConfigFromPayload(config, item, key);

          return (
            <div
              key={index}
              className={cn(
                "[&>svg]:text-muted-foreground flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3",
              )}
            >
              {itemConfig?.icon && !hideIcon ? (
                <itemConfig.icon />
              ) : (
                <div
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{
                    backgroundColor: item.color,
                  }}
                />
              )}
              {itemConfig?.label}
            </div>
          );
        })}
    </div>
  );
}

/**
 * Tìm cấu hình chuỗi biểu đồ tương ứng dữ liệu payload của tooltip hoặc legend.
 *
 * @param config - Cấu hình của biểu đồ hoặc phần giao diện hiện tại.
 * @param payload - Payload đã chuẩn bị cho request hoặc callback.
 * @param key - Khóa dữ liệu hoặc cấu hình cần đọc.
 * @returns Cây React hiển thị biểu đồ theo dữ liệu và trạng thái hiện tại.
 */
function getPayloadConfigFromPayload(config: ChartConfig, payload: unknown, key: string) {
  if (typeof payload !== "object" || payload === null) {
    return undefined;
  }

  const payloadPayload =
    "payload" in payload && typeof payload.payload === "object" && payload.payload !== null
      ? payload.payload
      : undefined;

  let configLabelKey: string = key;

  if (key in payload && typeof payload[key as keyof typeof payload] === "string") {
    configLabelKey = payload[key as keyof typeof payload] as string;
  } else if (
    payloadPayload &&
    key in payloadPayload &&
    typeof payloadPayload[key as keyof typeof payloadPayload] === "string"
  ) {
    configLabelKey = payloadPayload[key as keyof typeof payloadPayload] as string;
  }

  return configLabelKey in config ? config[configLabelKey] : config[key];
}

export {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  ChartStyle,
};
