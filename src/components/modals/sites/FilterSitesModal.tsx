import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { StatusBanner } from "@/components/reusables/status-banner";
import { CustomSelect } from "@/components/reusables/CustomSelect";
import {
  Filter,
  Flag,
  HardHat,
  ListFilter,
  Loader2,
  MapPin,
  RotateCcw,
  User,
} from "lucide-react";
import { useFilterSitesModal } from "@/hooks/sites/useFilterSitesModal";
import { SITE_STATUS_LABELS } from "@/lib/site-status";
import type { ConstructionSiteStatus } from "@/models/ConstructionSite.model";

const STATUS_OPTIONS = (
  Object.entries(SITE_STATUS_LABELS) as [ConstructionSiteStatus, string][]
).map(([value, label]) => ({ value, label }));

interface FilterSitesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FilterSitesModal({
  open,
  onOpenChange,
}: FilterSitesModalProps) {
  const {
    addressInput,
    setAddressInput,
    managerIdInput,
    setManagerIdInput,
    statusInput,
    setStatusInput,
    managerOptions,
    loadingManagers,
    managerError,
    hasMoreManagers,
    loadingMoreManagers,
    handleManagerOpen,
    handleManagerSearch,
    handleManagerLoadMore,
    isLoading,
    error,
    clearError,
    handleApply,
    handleReset,
  } = useFilterSitesModal(() => onOpenChange(false));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtrer les chantiers
          </DialogTitle>
          <DialogDescription>
            Utilisez les filtres ci-dessous pour affiner votre recherche de
            chantiers.
          </DialogDescription>
        </DialogHeader>

        {/* Error banner */}
        {error && (
          <div className="relative">
            <StatusBanner variant="danger" title="Erreur" description={error} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Fermer le message d'erreur"
              onClick={clearError}
              className="absolute right-2 top-2 h-7 w-7 text-destructive hover:bg-destructive/10"
            >
              ×
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Address field */}
          <div className="space-y-2">
            <Label htmlFor="address" className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
              Adresse :
            </Label>
            <Input
              id="address"
              placeholder="Rechercher par adresse"
              value={addressInput}
              onChange={(e) => {
                setAddressInput(e.target.value);
                if (error) clearError();
              }}
              disabled={isLoading}
            />
          </div>

          {/* Manager field */}
          <div className="space-y-2">
            <Label htmlFor="manager" className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-muted-foreground" />
              Responsable :
            </Label>
            <CustomSelect
              options={managerOptions}
              value={managerIdInput ?? ""}
              onValueChange={(value) => {
                setManagerIdInput(Number(value));
                if (error) clearError();
              }}
              onOpen={handleManagerOpen}
              onSearch={handleManagerSearch}
              hasMore={hasMoreManagers}
              isLoadingMore={loadingMoreManagers}
              isLoading={loadingManagers}
              error={managerError}
              onLoadMore={handleManagerLoadMore}
              placeholder={
                loadingManagers
                  ? "Chargement des responsables..."
                  : "Sélectionner un responsable"
              }
              searchable
              disabled={isLoading || loadingManagers}
            />
            {managerError && (
              <p className="text-sm font-medium text-destructive mt-1">
                {managerError}
              </p>
            )}
          </div>

          {/* Status field */}
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="status" className="flex items-center gap-2">
              <Flag className="h-3.5 w-3.5 text-muted-foreground" />
              Statut :
            </Label>
            <CustomSelect
              options={STATUS_OPTIONS}
              value={statusInput ?? ""}
              onValueChange={(value) => {
                setStatusInput(
                  value
                    ? (String(value) as ConstructionSiteStatus)
                    : undefined,
                );
                if (error) clearError();
              }}
              placeholder="Sélectionner un statut"
              disabled={isLoading}
            />
          </div>
        </div>

        <Separator className="my-4" />

        <DialogFooter className="flex-row justify-between sm:justify-between">
          <Button
            variant="outline"
            className="gap-2"
            onClick={handleReset}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}
            Réinitialiser
          </Button>
          <Button className="gap-2" onClick={handleApply} disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Filter className="h-4 w-4" />
            )}
            Appliquer les filtres
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
