import { StatCard } from "@/components/dashboard/StatCard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Badge,
  BarChart3,
  ClipboardCheck,
  CreditCard,
  Filter,
  HardHat,
  Package,
  PackageMinus,
  PackageX,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  User,
  UserX,
  Warehouse,
} from "lucide-react";
import React from "react";

export const Articles = () => {
  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des articles
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les articles enregistrés
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
        <StatCard
          title="Articles totals"
          value={"3"}
          icon={Package}
          delay={0}
        />
        <StatCard
          title="Articles du quantités limitées"
          value={"3"}
          icon={PackageMinus}
          delay={0}
        />
        <StatCard
          title="Articles epuisés"
          value={"3"}
          icon={PackageX}
          delay={0}
        />
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher articles par nom"
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2 border-border h-10 shadow-sm"
          >
            <Filter className="h-4 w-4" />
            Filtres avancés
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">Nom</span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Stock actuel
                  </span>
                </div>
              </th>
              
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Prix moyenne
                  </span>
                </div>
              </th>

              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Dépot
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Unité
                  </span>
                </div>
              </th>

              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Badge className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Catégorie
                  </span>
                </div>
              </th>

              <th className="h-12 px-6 text-right align-middle font-medium text-muted-foreground">
                <span className="uppercase text-xs tracking-wider">
                  Actions
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0"></tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};
