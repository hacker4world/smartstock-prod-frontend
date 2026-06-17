import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertCircle,
  ArrowDown,
  Filter,
  Layers,
  Paperclip,
  Truck,
  Warehouse,
} from "lucide-react";

export function ConstructionSiteHistory() {
  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Historique du chantier
            </h1>
            <p className="text-muted-foreground mt-1">
              Voir l'historique complet du chantier
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
          <Button variant="outline" className="gap-2 h-10 shadow-sm">
            <ArrowDown className="h-4 w-4" />
            Exporter historique
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
        <StatCard title="Sorties" value={"0"} icon={Truck} delay={0} />
        <StatCard title="Demandes" value={"0"} icon={Layers} delay={0} />
        <StatCard title="Retours" value={"0"} icon={AlertCircle} delay={0} />
      </div>

      <Tabs defaultValue="sorties" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="sorties" className="gap-2">
            <Truck className="h-4 w-4" />
            Sorties
          </TabsTrigger>
          <TabsTrigger value="demandes" className="gap-2">
            <Layers className="h-4 w-4" />
            Demandes
          </TabsTrigger>
          <TabsTrigger value="retours" className="gap-2">
            <AlertCircle className="h-4 w-4" />
            Retours
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </DashboardLayout>
  );
}
