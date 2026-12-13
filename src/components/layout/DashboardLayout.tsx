import { ReactNode, useEffect } from "react";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardHeader } from "./DashboardHeader";
import { useWebSocketNotification } from "@/hooks/useWebSocketNotification";
import { useAuthStore } from "@/store/authStore";
import { useNotificationStore } from "@/store/notificationStore";

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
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
      <DashboardSidebar />
      <div className="pl-72 transition-all duration-300">
        <DashboardHeader />
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
