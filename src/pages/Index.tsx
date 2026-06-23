import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useWebSocketNotification } from "@/hooks/useWebSocketNotification";
import React from "react";

export const Index = () => {
  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Tableau de bord
          </h1>
          <p className="text-muted-foreground mt-1">
            Vue globale d'activités recentes
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
};
