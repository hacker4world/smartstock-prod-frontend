import { ReactNode, useEffect, useState } from "react";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardHeader } from "./DashboardHeader";
import { AiAgentWidget } from "@/components/ai/AiAgentWidget";
import { useAiAgentStore } from "@/store/aiAgentStore";
import { useAiSettingsStore } from "@/store/aiSettingsStore";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const aiEnabled = useAiSettingsStore((state) => state.enabled);
  const fetchAiSettings = useAiSettingsStore((state) => state.fetchSettings);
  const setAgentOpen = useAiAgentStore((state) => state.setOpen);
  const fetchConversations = useAiAgentStore(
    (state) => state.fetchConversations,
  );

  useEffect(() => {
    void fetchAiSettings();
  }, [fetchAiSettings]);

  useEffect(() => {
    void fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (!aiEnabled) setAgentOpen(false);
  }, [aiEnabled, setAgentOpen]);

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
      {aiEnabled && <AiAgentWidget />}
    </div>
  );
}
