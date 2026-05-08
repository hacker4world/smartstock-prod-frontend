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
  HardHat,
  ListFilter,
  Loader2,
  MapPin,
  RotateCcw,
  User,
} from "lucide-react";
import { useFilterSitesModal } from "@/hooks/sites/useFilterSitesModal";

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
    managerOptions,
    loadingManagers,
    managerError,
    handleManagerSearch,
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
          <div className="mb-2">
            <StatusBanner variant="danger" title="Erreur" description={error} />
          </div>
        )}

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic" className="gap-2">
              <HardHat className="h-4 w-4" />
              Filtres basiques
            </TabsTrigger>
            <TabsTrigger value="advanced" className="gap-2">
              <ListFilter className="h-4 w-4" />
              Filtres avancés
            </TabsTrigger>
          </TabsList>

          {/* Basic Filters Tab */}
          <TabsContent value="basic" className="space-y-4 mt-4">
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
                  value={managerIdInput}
                  onValueChange={(value) => {
                    setManagerIdInput(value as number | undefined);
                    if (error) clearError();
                  }}
                  onSearch={handleManagerSearch}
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
            </div>
          </TabsContent>

          {/* Advanced Filters Tab */}
          <TabsContent value="advanced" className="mt-4 space-y-4">
            <p className="text-sm text-muted-foreground">
              Fonctionnalités de filtrage avancées à venir.
            </p>
          </TabsContent>
        </Tabs>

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
