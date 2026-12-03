"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { Slot } from "radix-ui";

import { useIsMobile } from "@/shares/hooks/use-mobile";
import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { Separator } from "@/shares/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shares/components/ui/sheet";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shares/components/ui/tooltip";
import { PanelLeftIcon } from "lucide-react";

const SIDEBAR_COOKIE_NAME = "sidebar_state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const SIDEBAR_WIDTH = "16rem";
const SIDEBAR_WIDTH_MOBILE = "18rem";
const SIDEBAR_WIDTH_ICON = "4rem";
const SIDEBAR_KEYBOARD_SHORTCUT = "b";

/** Trạng thái desktop/mobile và hàm điều khiển được SidebarProvider cung cấp cho các primitive con. */
type SidebarContextProps = {
  state: "expanded" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
};

const SidebarContext = React.createContext<SidebarContextProps | null>(null);

/**
 * Đọc trạng thái SidebarProvider gần nhất.
 *
 * @returns Trạng thái và hàm điều khiển sidebar.
 * @throws Error khi không nằm trong SidebarProvider.
 */
function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}

/**
 * Giữ trạng thái desktop/mobile, đồng bộ cookie bảy ngày và phím tắt Ctrl hoặc Meta+B.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.defaultOpen - Trạng thái mở mặc định khi component chưa được điều khiển từ cha. Mặc định `true`.
 * @param props.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param props.onOpenChange - Callback cập nhật trạng thái mở của hộp thoại hoặc menu.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.style - Style CSS bổ sung cần chuyển tới phần tử hiển thị.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarProvider({
  defaultOpen = true,
  open: openProp,
  onOpenChange: setOpenProp,
  className,
  style,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isMobile = useIsMobile();
  const [openMobile, setOpenMobile] = React.useState(false);

  // This is the internal state of the sidebar.
  // We use openProp and setOpenProp for control from outside the component.
  const [_open, _setOpen] = React.useState(defaultOpen);
  const open = openProp ?? _open;
  /**
   * Cập nhật trạng thái sidebar desktop qua callback controlled hoặc state nội bộ và lưu cookie.
   * @param value - Trạng thái mở mới hoặc hàm tính trạng thái từ giá trị open hiện tại.
   */
  const setOpen = React.useCallback(
    (value: boolean | ((value: boolean) => boolean)) => {
      const openState = typeof value === "function" ? value(open) : value;
      if (setOpenProp) {
        setOpenProp(openState);
      } else {
        _setOpen(openState);
      }

      // This sets the cookie to keep the sidebar state.
      document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
    },
    [setOpenProp, open],
  );

  // Helper to toggle the sidebar.
  /**
   * Đảo trạng thái sidebar mobile hoặc desktop theo breakpoint hiện tại.
   */
  const toggleSidebar = React.useCallback(() => {
    return isMobile ? setOpenMobile((open) => !open) : setOpen((open) => !open);
  }, [isMobile, setOpen, setOpenMobile]);

  // Adds a keyboard shortcut to toggle the sidebar.
  React.useEffect(() => {
    /**
     * Đổi trạng thái sidebar khi bấm phím tắt Ctrl hoặc Meta+B.
     *
     * @param event - Sự kiện bàn phím; chặn mặc định khi khớp phím tắt.
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === SIDEBAR_KEYBOARD_SHORTCUT && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleSidebar();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  // We add a state so that we can do data-state="expanded" or "collapsed".
  // This makes it easier to style the sidebar with Tailwind classes.
  const state = open ? "expanded" : "collapsed";

  const contextValue = React.useMemo<SidebarContextProps>(
    () => ({
      state,
      open,
      setOpen,
      isMobile,
      openMobile,
      setOpenMobile,
      toggleSidebar,
    }),
    [state, open, setOpen, isMobile, openMobile, setOpenMobile, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <div
        data-slot="sidebar-wrapper"
        style={
          {
            "--sidebar-width": SIDEBAR_WIDTH,
            "--sidebar-width-icon": SIDEBAR_WIDTH_ICON,
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "group/sidebar-wrapper has-data-[variant=inset]:bg-sidebar flex min-h-svh w-full",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

/**
 * Dựng sidebar desktop hoặc drawer mobile theo cạnh và kiểu thu gọn được chọn.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.side - Cạnh hiển thị của popover, tooltip hoặc panel. Mặc định `"left"`.
 * @param props.variant - Biến thể giao diện trong tập giá trị mà primitive hoặc component hỗ trợ. Mặc định `"sidebar"`.
 * @param props.collapsible - Cách thu gọn sidebar, gồm giữ nguyên, chỉ icon hoặc ẩn khỏi khung. Mặc định `"offcanvas"`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.dir - Hướng kéo cạnh hoặc thay đổi kích thước.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function Sidebar({
  side = "left",
  variant = "sidebar",
  collapsible = "offcanvas",
  className,
  children,
  dir,
  ...props
}: React.ComponentProps<"div"> & {
  side?: "left" | "right";
  variant?: "sidebar" | "floating" | "inset";
  collapsible?: "offcanvas" | "icon" | "none";
}) {
  const { isMobile, state, openMobile, setOpenMobile } = useSidebar();
  const t = useTranslations("common.accessibility");

  if (collapsible === "none") {
    return (
      <div
        data-slot="sidebar"
        className={cn(
          "bg-sidebar text-sidebar-foreground flex h-full w-(--sidebar-width) flex-col",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  }

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
        <SheetContent
          dir={dir}
          data-sidebar="sidebar"
          data-slot="sidebar"
          data-mobile="true"
          className="bg-sidebar text-sidebar-foreground w-(--sidebar-width) p-0 [&>button]:hidden"
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
            } as React.CSSProperties
          }
          side={side}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{t("sidebar")}</SheetTitle>
            <SheetDescription>{t("mobileSidebar")}</SheetDescription>
          </SheetHeader>
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div
      className="group peer text-sidebar-foreground hidden md:block"
      data-state={state}
      data-collapsible={state === "collapsed" ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      data-slot="sidebar"
    >
      {/* This is what handles the sidebar gap on desktop */}
      <div
        data-slot="sidebar-gap"
        className={cn(
          "relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear",
          "group-data-[collapsible=offcanvas]:w-0",
          "group-data-[side=right]:rotate-180",
          variant === "floating" || variant === "inset"
            ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)",
        )}
      />
      <div
        data-slot="sidebar-container"
        data-side={side}
        className={cn(
          "fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)] md:flex",
          // Adjust the padding for floating and inset variants.
          variant === "floating" || variant === "inset"
            ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]"
            : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=right]:border-l",
          className,
        )}
        {...props}
      >
        <div
          data-sidebar="sidebar"
          data-slot="sidebar-inner"
          className="bg-sidebar group-data-[variant=floating]:ring-sidebar-border flex size-full flex-col group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:shadow-sm group-data-[variant=floating]:ring-1"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Đóng/mở sidebar sau callback onClick của caller; nhãn mặc định được dịch.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.onClick - Callback: xử lý thao tác bấm và chuyển tiếp các cập nhật cần thiết cho giao diện.
 * @param props.toggleLabel - Nhãn trợ năng cho thao tác mở/thu gọn.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarTrigger({
  className,
  onClick,
  toggleLabel,
  ...props
}: React.ComponentProps<typeof Button> & { toggleLabel?: string }) {
  const { toggleSidebar } = useSidebar();
  const t = useTranslations("common.accessibility");

  return (
    <Button
      data-sidebar="trigger"
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      className={cn(className)}
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
      {...props}
    >
      <PanelLeftIcon />
      <span className="sr-only">{toggleLabel ?? t("toggleSidebar")}</span>
    </Button>
  );
}

/**
 * Tạo vùng đóng/mở cạnh sidebar và tooltip theo locale hoặc nhãn caller truyền.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.toggleLabel - Nhãn trợ năng cho thao tác mở/thu gọn.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarRail({
  className,
  toggleLabel,
  ...props
}: React.ComponentProps<"button"> & { toggleLabel?: string }) {
  const { toggleSidebar } = useSidebar();
  const t = useTranslations("common.accessibility");
  const label = toggleLabel ?? t("toggleSidebar");

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          data-sidebar="rail"
          data-slot="sidebar-rail"
          aria-label={label}
          tabIndex={-1}
          onClick={toggleSidebar}
          className={cn(
            "hover:after:bg-sidebar-border absolute inset-y-0 z-20 hidden w-4 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2",
            "in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize",
            "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize",
            "hover:group-data-[collapsible=offcanvas]:bg-sidebar group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full",
            "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2",
            "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2",
            className,
          )}
          {...props}
        />
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Dàn vùng nội dung chính tương ứng trạng thái sidebar và biến thể inset.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarInset({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      data-slot="sidebar-inset"
      className={cn(
        "bg-canvas relative flex w-full min-w-0 flex-1 flex-col md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Định kiểu Input dùng trong sidebar và chuyển toàn bộ thuộc tính nhập liệu.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarInput({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <Input
      data-slot="sidebar-input"
      data-sidebar="input"
      className={cn("bg-background h-8 w-full shadow-none", className)}
      {...props}
    />
  );
}

/**
 * Dàn các phần tử đầu sidebar theo chiều dọc.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      data-sidebar="header"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  );
}

/**
 * Dàn các phần tử cuối sidebar theo chiều dọc.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      data-sidebar="footer"
      className={cn("flex flex-col gap-2 p-2", className)}
      {...props}
    />
  );
}

/**
 * Chèn Separator phân chia các nhóm trong sidebar.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="sidebar-separator"
      data-sidebar="separator"
      className={cn("bg-sidebar-border mx-2 w-auto", className)}
      {...props}
    />
  );
}

/**
 * Dàn phần thân sidebar có vùng cuộn và ẩn tràn khi thu gọn thành icon.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-content"
      data-sidebar="content"
      className={cn(
        "no-scrollbar flex min-h-0 flex-1 flex-col gap-0 overflow-auto group-data-[collapsible=icon]:overflow-hidden",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Tạo một nhóm sidebar có khoảng đệm và định vị nội dung con.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group"
      data-sidebar="group"
      className={cn("relative flex w-full min-w-0 flex-col p-2", className)}
      {...props}
    />
  );
}

/**
 * Hiển thị nhãn nhóm; asChild tái sử dụng phần tử con, nhãn thu lại ở chế độ icon.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.asChild - Cờ chuyển props tới phần tử con qua Slot thay vì tạo phần tử bọc của primitive. Mặc định `false`.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarGroupLabel({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div";

  return (
    <Comp
      data-slot="sidebar-group-label"
      data-sidebar="group-label"
      className={cn(
        "text-sidebar-foreground/70 ring-sidebar-ring flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Định vị thao tác nhóm ở góc phải và ẩn khi sidebar thu gọn thành icon.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.asChild - Cờ chuyển props tới phần tử con qua Slot thay vì tạo phần tử bọc của primitive. Mặc định `false`.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarGroupAction({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="sidebar-group-action"
      data-sidebar="group-action"
      className={cn(
        "text-sidebar-foreground ring-sidebar-ring hover:bg-sidebar-accent hover:text-sidebar-accent-foreground absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-md p-0 outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Bao nội dung nhóm với chiều rộng đầy đủ.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarGroupContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-group-content"
      data-sidebar="group-content"
      className={cn("w-full text-sm", className)}
      {...props}
    />
  );
}

/**
 * Tạo danh sách mục menu theo chiều dọc.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarMenu({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu"
      data-sidebar="menu"
      className={cn("flex w-full min-w-0 flex-col gap-0", className)}
      {...props}
    />
  );
}

/**
 * Bọc một mục menu để hỗ trợ trạng thái hover và thao tác riêng.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarMenuItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-item"
      data-sidebar="menu-item"
      className={cn("group/menu-item relative", className)}
      {...props}
    />
  );
}

const sidebarMenuButtonVariants = cva(
  "peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:hover:bg-sidebar-accent data-open:hover:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate",
  {
    variants: {
      variant: {
        default: "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        outline:
          "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]",
      },
      size: {
        default: "h-8 text-sm",
        sm: "h-7 text-xs",
        lg: "h-12 text-sm group-data-[collapsible=icon]:p-0!",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

/**
 * Hiển thị mục menu theo variant/size; tooltip hiện khi thu gọn trên desktop.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.asChild - Cờ chuyển props tới phần tử con qua Slot thay vì tạo phần tử bọc của primitive. Mặc định `false`.
 * @param props.isActive - Trạng thái kích hoạt mới cần áp dụng. Mặc định `false`.
 * @param props.variant - Biến thể giao diện trong tập giá trị mà primitive hoặc component hỗ trợ. Mặc định `"default"`.
 * @param props.size - Kích thước hiển thị hoặc giới hạn dữ liệu. Mặc định `"default"`.
 * @param props.tooltip - Dữ liệu chú giải được cung cấp cho phần hiển thị.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarMenuButton({
  asChild = false,
  isActive = false,
  variant = "default",
  size = "default",
  tooltip,
  className,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  isActive?: boolean;
  tooltip?: string | React.ComponentProps<typeof TooltipContent>;
} & VariantProps<typeof sidebarMenuButtonVariants>) {
  const Comp = asChild ? Slot.Root : "button";
  const { isMobile, state } = useSidebar();

  const button = (
    <Comp
      data-slot="sidebar-menu-button"
      data-sidebar="menu-button"
      data-size={size}
      data-active={isActive}
      className={cn(sidebarMenuButtonVariants({ variant, size }), className)}
      {...props}
    />
  );

  if (!tooltip) {
    return button;
  }

  if (typeof tooltip === "string") {
    tooltip = {
      children: tooltip,
    };
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent
        side="right"
        align="center"
        hidden={state !== "collapsed" || isMobile}
        {...tooltip}
      />
    </Tooltip>
  );
}

/**
 * Định vị thao tác của mục; showOnHover mặc định false, asChild tái sử dụng phần tử con.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.asChild - Cờ chuyển props tới phần tử con qua Slot thay vì tạo phần tử bọc của primitive. Mặc định `false`.
 * @param props.showOnHover - Cờ chỉ hiển thị thao tác khi người dùng trỏ vào phần tử. Mặc định `false`.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarMenuAction({
  className,
  asChild = false,
  showOnHover = false,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  showOnHover?: boolean;
}) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="sidebar-menu-action"
      data-sidebar="menu-action"
      className={cn(
        "text-sidebar-foreground ring-sidebar-ring peer-hover/menu-button:text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-md p-0 outline-hidden transition-transform group-data-[collapsible=icon]:hidden peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 after:absolute after:-inset-2 focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0",
        showOnHover &&
          "peer-data-active/menu-button:text-sidebar-accent-foreground group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 aria-expanded:opacity-100 md:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Đặt badge số liệu cạnh mục menu và ẩn khi sidebar thu gọn.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarMenuBadge({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-menu-badge"
      data-sidebar="menu-badge"
      className={cn(
        "text-sidebar-foreground peer-hover/menu-button:text-sidebar-accent-foreground peer-data-active/menu-button:text-sidebar-accent-foreground pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium tabular-nums select-none group-data-[collapsible=icon]:hidden peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Dựng trạng thái tải với chiều rộng ổn định mỗi lần mount; showIcon mặc định false.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.showIcon - Cờ hiển thị biểu tượng của phần tử. Mặc định `false`.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarMenuSkeleton({
  className,
  showIcon = false,
  ...props
}: React.ComponentProps<"div"> & {
  showIcon?: boolean;
}) {
  // Random width between 50 to 90%.
  const [width] = React.useState(() => {
    return `${Math.floor(Math.random() * 40) + 50}%`;
  });

  return (
    <div
      data-slot="sidebar-menu-skeleton"
      data-sidebar="menu-skeleton"
      className={cn("flex h-8 items-center gap-2 rounded-md px-2", className)}
      {...props}
    >
      {showIcon && <Skeleton className="size-4 rounded-md" data-sidebar="menu-skeleton-icon" />}
      <Skeleton
        className="h-4 max-w-(--skeleton-width) flex-1"
        data-sidebar="menu-skeleton-text"
        style={
          {
            "--skeleton-width": width,
          } as React.CSSProperties
        }
      />
    </div>
  );
}

/**
 * Dàn danh sách menu con có đường viền phân cấp.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarMenuSub({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="sidebar-menu-sub"
      data-sidebar="menu-sub"
      className={cn(
        "border-sidebar-border mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l px-2.5 py-0.5 group-data-[collapsible=icon]:hidden",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Bọc một mục menu con để hỗ trợ trạng thái tương tác.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarMenuSubItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="sidebar-menu-sub-item"
      data-sidebar="menu-sub-item"
      className={cn("group/menu-sub-item relative", className)}
      {...props}
    />
  );
}

/**
 * Hiển thị liên kết menu con; size mặc định md và trạng thái active do caller quyết định.
 *
 * @param props - Thuộc tính hiển thị, nội dung và tùy chọn hành vi của primitive.
 * @param props.asChild - Cờ chuyển props tới phần tử con qua Slot thay vì tạo phần tử bọc của primitive. Mặc định `false`.
 * @param props.size - Kích thước hiển thị hoặc giới hạn dữ liệu. Mặc định `"md"`.
 * @param props.isActive - Trạng thái kích hoạt mới cần áp dụng. Mặc định `false`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Phần tử giao diện được cấu hình theo props.
 */
function SidebarMenuSubButton({
  asChild = false,
  size = "md",
  isActive = false,
  className,
  ...props
}: React.ComponentProps<"a"> & {
  asChild?: boolean;
  size?: "sm" | "md";
  isActive?: boolean;
}) {
  const Comp = asChild ? Slot.Root : "a";

  return (
    <Comp
      data-slot="sidebar-menu-sub-button"
      data-sidebar="menu-sub-button"
      data-size={size}
      data-active={isActive}
      className={cn(
        "text-sidebar-foreground ring-sidebar-ring hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent active:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground [&>svg]:text-sidebar-accent-foreground flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 outline-hidden group-data-[collapsible=icon]:hidden focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
};
