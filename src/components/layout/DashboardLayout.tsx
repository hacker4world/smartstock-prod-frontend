import { ReactNode, useEffect } from "react";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardHeader } from "./DashboardHeader";
import { useWebSocketNotification } from "@/hooks/useWebSocketNotification";
import { useAuthStore } from "@/store/authStore";
import { useNavBadgeStore } from "@/store/navBadgeStore";
import { useNotificationStore } from "@/store/notificationStore";
import { fetchAllNotifications } from "@/services/notifications.service";
import type { Notification } from "@/hooks/useNotifications";

interface DashboardLayoutProps {
  children: ReactNode;
}

// DashboardLayout is rendered per page, so this module-level flag makes the
// notification catch-up run once per logged-in account (and again on reload).
let hydratedAccountId: number | null = null;

export function DashboardLayout({ children }: DashboardLayoutProps) {
  // Establish WebSocket connection for real-time notifications
  useWebSocketNotification();

  // Persisted sidebar counters must belong to the current account
  const accountId = useAuthStore((state) => state.account?.id ?? null);
  const syncBadgeOwner = useNavBadgeStore((state) => state.syncOwner);

  useEffect(() => {
    syncBadgeOwner(accountId);
  }, [accountId, syncBadgeOwner]);

  // Catch-up: the scheduled reminders are broadcast once (e.g. at 08:00).
  // A user logging in later must still see them, so hydrate the notification
  // store and add counters only for notifications received while away.
  const setNotifications = useNotificationStore((s) => s.setNotifications);
  const syncFromNotifications = useNavBadgeStore(
    (s) => s.syncFromNotifications,
  );

  useEffect(() => {
    if (accountId == null) {
      hydratedAccountId = null;
      return;
    }

    if (hydratedAccountId === accountId) return;
    hydratedAccountId = accountId;

    fetchAllNotifications()
      .then((response) => {
        const items = (response.data?.data?.items ?? []) as Notification[];
        setNotifications(items);
        syncFromNotifications(items);
      })
      .catch(() => {
        // Allow a later page mount to retry; live WebSocket still works.
        if (hydratedAccountId === accountId) {
          hydratedAccountId = null;
        }
      });
  }, [accountId, setNotifications, syncFromNotifications]);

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
