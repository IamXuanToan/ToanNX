"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { type ReactNode, useState } from "react";

import { Toaster } from "@/shares/components/ui/sonner";
import { TooltipProvider } from "@/shares/components/ui/tooltip";
import { createQueryClient } from "@/shares/lib/query-client";
import { useServerTimeSync } from "@/shares/hooks/use-server-time-sync";

/**
 * Provider dùng chung: theme, React Query, tooltip, toast.
 *
 * @param props - Nội dung con.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @param props.serverNowMs - Epoch ms do server render cấp để khởi tạo đồng hồ chuẩn.
 * @returns Cây provider.
 */
export function AppProviders({
  children,
  serverNowMs,
}: {
  children: ReactNode;
  serverNowMs: number;
}) {
  useServerTimeSync(serverNowMs);
  const [queryClient] = useState(createQueryClient);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          {children}
          <Toaster
            richColors
            closeButton
            position="bottom-right"
            mobileOffset={{
              bottom: "calc(env(safe-area-inset-bottom) + 80px)",
              left: 16,
              right: 16,
            }}
          />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
