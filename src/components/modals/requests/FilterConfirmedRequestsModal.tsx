// src/components/modals/requests/FilterConfirmedRequestsModal.tsx
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { CustomSelect } from "@/components/reusables/CustomSelect";
import { StatusBanner } from "@/components/reusables/status-banner";
import { useFilterConfirmedRequestsModal } from "@/hooks/confirmed-requests/useFilterConfirmedRequestsModal";
import {
  Filter,
  Calendar,
  Package,
  Loader2,
  RotateCcw,
  HardHat,
  UserCircle,
} from "lucide-react";

interface FilterConfirmedRequestsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FilterConfirmedRequestsModal({
  open,
  onOpenChange,
}: FilterConfirmedRequestsModalProps) {
  const {
    constructionSiteInput,
    setConstructionSiteInput,
    dateFromInput,
    setDateFromInput,
    dateToInput,
    setDateToInput,
    productInput,
    setProductInput,
    accountInput,
    setAccountInput,
    constructionSiteOptions,
    loadingConstructionSites,
    constructionSitesError,
    hasMoreConstructionSites,
    loadingMoreConstructionSites,
    handleConstructionSiteOpen,
    handleConstructionSiteSearch,
    handleConstructionSiteLoadMore,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    accountOptions,
    loadingAccounts,
    accountsError,
    hasMoreAccounts,
    loadingMoreAccounts,
    handleAccountOpen,
    handleAccountSearch,
    handleAccountLoadMore,
    isLoading,
    error,
    handleApply,
    handleReset,
    clearError,
  } = useFilterConfirmedRequestsModal(() => onOpenChange(false));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtrer les demandes confirmées
          </DialogTitle>
          <DialogDescription>
            Utilisez les filtres ci-dessous pour affiner votre recherche de
            demandes confirmées.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="relative">
            <StatusBanner
              variant="danger"
              title="Erreur d'application des filtres"
              description={error}
            />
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

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Construction Site */}
            <div className="space-y-2">
              <Label
                htmlFor="construction-site"
                className="flex items-center gap-2"
              >
                <HardHat className="h-3.5 w-3.5 text-muted-foreground" />
                Chantier :
              </Label>
              <CustomSelect
                options={constructionSiteOptions}
                value={
                  constructionSiteInput ? Number(constructionSiteInput) : ""
                }
                onValueChange={(val) => {
                  setConstructionSiteInput(String(val));
                  if (error) clearError();
                }}
                onOpen={handleConstructionSiteOpen}
                onSearch={handleConstructionSiteSearch}
                hasMore={hasMoreConstructionSites}
                isLoadingMore={loadingMoreConstructionSites}
                isLoading={loadingConstructionSites}
                error={constructionSitesError}
                onLoadMore={handleConstructionSiteLoadMore}
                placeholder={
                  loadingConstructionSites
                    ? "Chargement des chantiers..."
                    : "Filtrer par chantier"
                }
                searchable
                disabled={isLoading || loadingConstructionSites}
              />
              {constructionSitesError && (
                <p className="text-sm text-destructive">
                  {constructionSitesError}
                </p>
              )}
            </div>

            {/* Date from */}
            <div className="space-y-2">
              <Label htmlFor="date-from" className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                Date début :
              </Label>
              <Input
                id="date-from"
                type="date"
                value={dateFromInput}
                onChange={(e) => {
                  setDateFromInput(e.target.value);
                  if (error) clearError();
                }}
                disabled={isLoading}
              />
            </div>

            {/* Date to */}
            <div className="space-y-2">
              <Label htmlFor="date-to" className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                Date fin :
              </Label>
              <Input
                id="date-to"
                type="date"
                value={dateToInput}
                onChange={(e) => {
                  setDateToInput(e.target.value);
                  if (error) clearError();
                }}
                disabled={isLoading}
              />
            </div>

            {/* Product */}
            <div className="space-y-2">
              <Label htmlFor="product" className="flex items-center gap-2">
                <Package className="h-3.5 w-3.5 text-muted-foreground" />
                Produit :
              </Label>
              <CustomSelect
                options={productOptions}
                value={productInput ? Number(productInput) : ""}
                onValueChange={(val) => {
                  setProductInput(String(val));
                  if (error) clearError();
                }}
                onOpen={handleProductOpen}
                onSearch={handleProductSearch}
                hasMore={hasMoreProducts}
                isLoadingMore={loadingMoreProducts}
                isLoading={loadingProducts}
                error={productsError}
                onLoadMore={handleProductLoadMore}
                placeholder={
                  loadingProducts
                    ? "Chargement des produits..."
                    : "Filtrer par produit"
                }
                searchable
                disabled={isLoading || loadingProducts}
              />
              {productsError && (
                <p className="text-sm text-destructive">{productsError}</p>
              )}
            </div>

            {/* Account (Demandeur) */}
            <div className="space-y-2">
              <Label htmlFor="account" className="flex items-center gap-2">
                <UserCircle className="h-3.5 w-3.5 text-muted-foreground" />
                Demandeur :
              </Label>
              <CustomSelect
                options={accountOptions}
                value={accountInput ? Number(accountInput) : ""}
                onValueChange={(val) => {
                  setAccountInput(String(val));
                  if (error) clearError();
                }}
                onOpen={handleAccountOpen}
                onSearch={handleAccountSearch}
                hasMore={hasMoreAccounts}
                isLoadingMore={loadingMoreAccounts}
                isLoading={loadingAccounts}
                error={accountsError}
                onLoadMore={handleAccountLoadMore}
                placeholder={
                  loadingAccounts
                    ? "Chargement des comptes..."
                    : "Filtrer par demandeur"
                }
                searchable
                disabled={isLoading || loadingAccounts}
              />
              {accountsError && (
                <p className="text-sm text-destructive">{accountsError}</p>
              )}
            </div>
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
