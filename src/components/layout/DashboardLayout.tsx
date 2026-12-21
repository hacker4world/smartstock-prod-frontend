import { ReactNode, useEffect, useState } from "react";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardHeader } from "./DashboardHeader";
import { AiAgentWidget } from "@/components/ai/AiAgentWidget";
import { useWebSocketNotification } from "@/hooks/useWebSocketNotification";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Establish WebSocket connection for real-time notifications
  useWebSocketNotification();

  const accountId = useAuthStore((state) => state.account?.id ?? null);
  const hydrateForAccount = useNotificationStore(
    (state) => state.hydrateForAccount,
  );
  const resetNotifications = useNotificationStore((state) => state.reset);

  // Catch-up: fetch everything the account has not seen (including what
  // happened while it was logged out) and seed the badge counts.
  useEffect(() => {
    if (accountId == null) {
      resetNotifications();
      return;
    }

    hydrateForAccount(accountId).catch(() => {
      // Keep the previous owner as null so a later page mount retries;
      // the live WebSocket still works in the meantime.
    });
  }, [accountId, hydrateForAccount, resetNotifications]);

  return (
    <div className="min-h-screen bg-background">
      <DashboardSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div
        className={cn(
          "min-h-screen transition-all duration-300",
          sidebarCollapsed ? "lg:pl-20" : "lg:pl-72",
        )}
      >
        <DashboardHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="p-4 sm:p-6">{children}</main>
      </div>
      <AiAgentWidget />
    </div>
  );
}
