import { ReactNode, useEffect } from "react";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardHeader } from "./DashboardHeader";
import { useWebSocketNotification } from "@/hooks/useWebSocketNotification";
import { useAuthStore } from "@/store/authStore";
import { useNavBadgeStore } from "@/store/navBadgeStore";

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  // Establish WebSocket connection for real-time notifications
  useWebSocketNotification();

  // Persisted sidebar counters must belong to the current account
  const accountId = useAuthStore((state) => state.account?.id ?? null);
  const syncBadgeOwner = useNavBadgeStore((state) => state.syncOwner);

  useEffect(() => {
    syncBadgeOwner(accountId);
  }, [accountId, syncBadgeOwner]);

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
