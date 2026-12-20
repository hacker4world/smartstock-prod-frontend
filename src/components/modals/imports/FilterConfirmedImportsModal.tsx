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
import { useFilterConfirmedImportsModal } from "@/hooks/confirmed-imports/useFilterConfirmedImportsModal";
import {
  Building2,
  Factory,
  Filter,
  Calendar,
  Package,
  DollarSign,
  Box,
  Loader2,
  RotateCcw,
  UserCircle,
  Warehouse,
} from "lucide-react";

interface FilterConfirmedImportsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FilterConfirmedImportsModal({
  open,
  onOpenChange,
}: FilterConfirmedImportsModalProps) {
  const {
    supplierInput,
    setSupplierInput,
    manufacturerInput,
    setManufacturerInput,
    dateFromInput,
    setDateFromInput,
    dateToInput,
    setDateToInput,
    productInput,
    setProductInput,
    warehouseInput,
    setWarehouseInput,
    unitPriceFromInput,
    setUnitPriceFromInput,
    unitPriceToInput,
    setUnitPriceToInput,
    enteredStockFromInput,
    setEnteredStockFromInput,
    enteredStockToInput,
    setEnteredStockToInput,
    supplierOptions,
    loadingSuppliers,
    suppliersError,
    hasMoreSuppliers,
    loadingMoreSuppliers,
    handleSupplierOpen,
    handleSupplierSearch,
    handleSupplierLoadMore,
    manufacturerOptions,
    loadingManufacturers,
    manufacturersError,
    hasMoreManufacturers,
    loadingMoreManufacturers,
    handleManufacturerOpen,
    handleManufacturerSearch,
    handleManufacturerLoadMore,
    productOptions,
    loadingProducts,
    productsError,
    hasMoreProducts,
    loadingMoreProducts,
    handleProductOpen,
    handleProductSearch,
    handleProductLoadMore,
    warehouseOptions,
    loadingWarehouses,
    warehousesError,
    isLoading,
    error,
    handleApply,
    handleReset,
    clearError,
    accountInput,
    setAccountInput,
    accountOptions,
    loadingAccounts,
    accountsError,
    hasMoreAccounts,
    loadingMoreAccounts,
    handleAccountOpen,
    handleAccountSearch,
    handleAccountLoadMore,
  } = useFilterConfirmedImportsModal(() => onOpenChange(false));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtrer les entrées confirmées
          </DialogTitle>
          <DialogDescription>
            Utilisez les filtres ci-dessous pour affiner votre recherche
            d'entrées confirmées.
          </DialogDescription>
        </DialogHeader>

        {/* Error banner */}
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
            {/* Supplier */}
            <div className="space-y-2">
              <Label htmlFor="supplier" className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                Fournisseur :
              </Label>
              <CustomSelect
                options={supplierOptions}
                value={supplierInput ? Number(supplierInput) : ""}
                onValueChange={(val) => setSupplierInput(String(val))}
                onOpen={handleSupplierOpen}
                onSearch={handleSupplierSearch}
                hasMore={hasMoreSuppliers}
                isLoadingMore={loadingMoreSuppliers}
                isLoading={loadingSuppliers}
                error={suppliersError}
                onLoadMore={handleSupplierLoadMore}
                placeholder={
                  loadingSuppliers
                    ? "Chargement des fournisseurs..."
                    : "Filtrer par fournisseur"
                }
                searchable
                disabled={isLoading || loadingSuppliers}
              />
              {suppliersError && (
                <p className="text-sm text-destructive">{suppliersError}</p>
              )}
            </div>

            {/* Manufacturer */}
            <div className="space-y-2">
              <Label htmlFor="manufacturer" className="flex items-center gap-2">
                <Factory className="h-3.5 w-3.5 text-muted-foreground" />
                Fabricant :
              </Label>
              <CustomSelect
                options={manufacturerOptions}
                value={manufacturerInput ? Number(manufacturerInput) : ""}
                onValueChange={(val) => setManufacturerInput(String(val))}
                onOpen={handleManufacturerOpen}
                onSearch={handleManufacturerSearch}
                hasMore={hasMoreManufacturers}
                isLoadingMore={loadingMoreManufacturers}
                isLoading={loadingManufacturers}
                error={manufacturersError}
                onLoadMore={handleManufacturerLoadMore}
                placeholder={
                  loadingManufacturers
                    ? "Chargement des fabricants..."
                    : "Filtrer par fabricant"
                }
                searchable
                disabled={isLoading || loadingManufacturers}
              />
              {manufacturersError && (
                <p className="text-sm text-destructive">{manufacturersError}</p>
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
                onValueChange={(val) => setProductInput(String(val))}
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

            {/* Warehouse */}
            <div className="space-y-2">
              <Label htmlFor="warehouse" className="flex items-center gap-2">
                <Warehouse className="h-3.5 w-3.5 text-muted-foreground" />
                Dépôt :
              </Label>
              <CustomSelect
                options={warehouseOptions}
                value={warehouseInput ? Number(warehouseInput) : ""}
                onValueChange={(val) => setWarehouseInput(String(val))}
                placeholder={
                  loadingWarehouses
                    ? "Chargement des dépôts..."
                    : "Filtrer par dépôt"
                }
                searchable
                disabled={isLoading || loadingWarehouses}
              />
              {warehousesError && (
                <p className="text-sm text-destructive">{warehousesError}</p>
              )}
            </div>

            {/* Account */}
            <div className="space-y-2">
              <Label htmlFor="account" className="flex items-center gap-2">
                <UserCircle className="h-3.5 w-3.5 text-muted-foreground" />
                Compte (Magasinier) :
              </Label>
              <CustomSelect
                options={accountOptions}
                value={accountInput ? Number(accountInput) : ""}
                onValueChange={(val) => setAccountInput(String(val))}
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
                    : "Filtrer par compte magasinier"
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
