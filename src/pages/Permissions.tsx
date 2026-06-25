import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { List, Lock, Plus, Search } from "lucide-react";
import { CreateRoleModal } from "@/components/modals/roles/CreateRoleModal";

export function Permissions() {
  const [showCreateModal, setShowCreateModal] = useState(false);

  return (
    <DashboardLayout>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Management des roles et permissions
          </h1>
          <p className="text-muted-foreground mt-1">
            Gérez les permissions du chaque role
          </p>
        </div>
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher roles par nom"
            className="pl-10 h-10 bg-background border-input shadow-sm focus-visible:ring-1"
          />
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowCreateModal(true)}
            className="gap-2 h-10 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Ajouter un role
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/30 transition-colors hover:bg-muted/40">
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-primary" />
                  <span className="uppercase text-xs tracking-wider">
                    Nom du role
                  </span>
                </div>
              </th>
              <th className="h-12 px-6 align-middle font-medium text-muted-foreground">
                <div className="flex items-center gap-2">
                  <List className="h-4 w-4 text-primary/70" />
                  <span className="uppercase text-xs tracking-wider">
                    Permissions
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
        </table>
      </div>

      {/* Create Role Modal */}
      <CreateRoleModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />
    </DashboardLayout>
  );
}
