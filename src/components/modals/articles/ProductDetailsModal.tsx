import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import { StatusBanner } from "@/components/reusables/status-banner";
import { ArticleModel } from "@/models/Product.model";
import { cn } from "@/lib/utils";
import { useState, ReactNode } from "react";
import {
  Building2,
  Coins,
  IdCard,
  List,
  Loader2,
  Package,
  Phone,
  Ruler,
  Tag,
  Truck,
  User,
  UserRoundPen,
} from "lucide-react";
import { useProductDetails } from "@/hooks/articles/useProductDetails";
import { Control, FieldPath, FieldValues } from "react-hook-form";


interface ProductDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  article: ArticleModel | null;
}

type UseProductDetailsReturn = ReturnType<typeof useProductDetails>;

function ReadOnlyField({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {icon}
        {label}
      </Label>
      <Input value={value} disabled className="bg-muted/50" />
    </div>
  );
}

// ─── Generic editable input field (name / minimumStock) ─────────

function EditableInputField<T extends FieldValues>({
  control,
  name,
  icon,
  label,
  isEditMode,
  isLoading,
  readOnlyValue,
  type,
  placeholder,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  icon: ReactNode;
  label: string;
  isEditMode: boolean;
  isLoading: boolean;
  readOnlyValue: string | number;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name} className="flex items-center gap-2">
        {icon}
        {label}
      </Label>
      {isEditMode ? (
        <FormField
          control={control}
          name={name}
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Input
                  id={name}
                  type={type}
                  placeholder={placeholder}
                  disabled={isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      ) : (
        <Input
          id={name}
          value={readOnlyValue}
          disabled
          className="bg-muted/50"
        />
      )}
    </div>
  );
}

// ─── Generic editable select field (category / unit / warehouse) ─

function EditableSelectField<T extends FieldValues>({
  control,
  name,
  icon,
  label,
  isEditMode,
  isLoading,
  readOnlyValue,
  options,
  loadingOptions,
  optionsError,
  placeholderLoading,
  placeholderDefault,
  searchable,
  onSearch,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  icon: ReactNode;
  label: string;
  isEditMode: boolean;
  isLoading: boolean;
  readOnlyValue: string;
  options: IconSelectOption[];
  loadingOptions: boolean;
  optionsError: string | null;
  placeholderLoading: string;
  placeholderDefault: string;
  searchable: boolean;
  onSearch?: (query: string) => Promise<void>;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>
            {icon}
            {label}
          </FormLabel>
          {isEditMode ? (
            <>
              <FormControl>
                <CustomSelect
                  options={options}
                  value={field.value ? Number(field.value) : ""}
                  onValueChange={(val) => field.onChange(String(val))}
                  onSearch={onSearch}
                  placeholder={
                    loadingOptions ? placeholderLoading : placeholderDefault
                  }
                  searchable={searchable}
                  disabled={isLoading || loadingOptions}
                />
              </FormControl>
              {optionsError && (
                <p className="text-sm text-destructive">{optionsError}</p>
              )}
              <FormMessage />
            </>
          ) : (
            <Input value={readOnlyValue} disabled className="bg-muted/50" />
          )}
        </FormItem>
      )}
    />
  );
}

// ─── Edit-mode toggle ───────────────────────────────────────────

function EditModeToggle({
  isEditMode,
  isLoading,
  onToggle,
}: {
  isEditMode: boolean;
  isLoading: boolean;
  onToggle: (checked: boolean) => void;
}) {
  return (
    <div
      className={cn(
        "rounded-lg px-4 py-3 flex items-center justify-between border transition-colors",
        isEditMode
          ? "bg-primary/5 border-primary/20"
          : "bg-muted/50 border-border",
      )}
    >
      <div className="flex items-center gap-3">
        <Switch
          id="edit-mode"
          checked={isEditMode}
          onCheckedChange={onToggle}
          disabled={isLoading}
          className="data-[state=checked]:bg-primary"
        />
        <Label
          htmlFor="edit-mode"
          className="text-sm font-medium cursor-pointer"
        >
          Mode édition
        </Label>
      </div>
      <span
        className={cn(
          "text-xs font-medium px-2.5 py-1 rounded-md transition-colors",
          isEditMode
            ? "bg-primary/20 text-primary"
            : "bg-secondary text-secondary-foreground",
        )}
      >
        {isEditMode ? "Modification activée" : "Lecture seule"}
      </span>
    </div>
  );
}

// ─── Tab: Informations du produit ───────────────────────────────

function InformationsTabContent({
  article,
  isEditMode,
  isLoading,
  error,
  hook,
}: {
  article: ArticleModel | null;
  isEditMode: boolean;
  isLoading: boolean;
  error: string | null;
  hook: UseProductDetailsReturn;
}) {
  const {
    form,
    unitOptions,
    warehouseOptions,
    categoryOptions,
    loadingUnits,
    loadingWarehouses,
    loadingCategories,
    unitsError,
    warehousesError,
    categoriesError,
    handleCategorySearch,
    onSubmit,
  } = hook;

  return (
    <TabsContent value="informations" className="space-y-4 mt-4">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6"
        >
          {/* Global error banner */}
          {error && (
            <StatusBanner
              variant="danger"
              title="Erreur de modification du produit"
              description={error}
            />
          )}

          {/* Editable fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <EditableInputField
              control={form.control}
              name="name"
              icon={<Package className="h-3.5 w-3.5 text-muted-foreground" />}
              label="Nom :"
              isEditMode={isEditMode}
              isLoading={isLoading}
              readOnlyValue={article?.name || ""}
              placeholder="Entrez le nom du produit"
            />

            <EditableInputField
              control={form.control}
              name="minimumStock"
              icon={<Package className="h-3.5 w-3.5 text-muted-foreground" />}
              label="Stock minimum :"
              isEditMode={isEditMode}
              isLoading={isLoading}
              readOnlyValue={article?.minimumStock ?? ""}
              type="number"
              placeholder="0"
            />

            <EditableSelectField
              control={form.control}
              name="categoryId"
              icon={<Tag className="h-3.5 w-3.5 text-muted-foreground" />}
              label="Catégorie :"
              isEditMode={isEditMode}
              isLoading={isLoading}
              readOnlyValue={article?.categoryName || ""}
              options={categoryOptions}
              loadingOptions={loadingCategories}
              optionsError={categoriesError}
              placeholderLoading="Chargement des catégories..."
              placeholderDefault="Sélectionner une catégorie"
              searchable
              onSearch={handleCategorySearch}
            />

            <EditableSelectField
              control={form.control}
              name="unitId"
              icon={<Ruler className="h-3.5 w-3.5 text-muted-foreground" />}
              label="Unité :"
              isEditMode={isEditMode}
              isLoading={isLoading}
              readOnlyValue={article?.unitName || ""}
              options={unitOptions}
              loadingOptions={loadingUnits}
              optionsError={unitsError}
              placeholderLoading="Chargement des unités..."
              placeholderDefault="Sélectionner une unité"
              searchable={false}
            />
          </div>

          {/* Read-only fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ReadOnlyField
              icon={<Coins className="h-3.5 w-3.5 text-muted-foreground" />}
              label="Prix moyen :"
              value={
                article?.averagePrice != null
                  ? `${Number(article.averagePrice).toFixed(2)} DT`
                  : ""
              }
            />

            <ReadOnlyField
              icon={<Package className="h-3.5 w-3.5 text-muted-foreground" />}
              label="Stock total :"
              value={article?.currentStock ?? ""}
            />
          </div>

          {/* Warehouse (full width) */}
          <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
            <EditableSelectField
              control={form.control}
              name="warehouseId"
              icon={<Building2 className="h-3.5 w-3.5 text-muted-foreground" />}
              label="Dépôt :"
              isEditMode={isEditMode}
              isLoading={isLoading}
              readOnlyValue={article?.warehouseName || ""}
              options={warehouseOptions}
              loadingOptions={loadingWarehouses}
              optionsError={warehousesError}
              placeholderLoading="Chargement des dépôts..."
              placeholderDefault="Sélectionner un dépôt"
              searchable={false}
            />
          </div>
        </form>
      </Form>
    </TabsContent>
  );
}

// ─── Tab: Fournisseurs ──────────────────────────────────────────

function SuppliersTabContent({ article }: { article: ArticleModel | null }) {
  return (
    <TabsContent value="suppliers" className="space-y-4 mt-4">
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Truck className="h-4 w-4" />
          Fournisseurs du produit
        </h3>

        {article?.suppliers && article.suppliers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {article.suppliers.map((supplier) => (
              <div
                key={supplier.id}
                className="flex items-start gap-3 rounded-lg border p-4 bg-card hover:bg-accent/50 transition-colors"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 space-y-1.5">
                  <p className="text-sm font-medium leading-none">
                    {supplier.name}
                  </p>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {supplier.contact}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
            <Truck className="h-8 w-8 text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground">
              Aucun fournisseur associé à ce produit.
            </p>
          </div>
        )}
      </div>
    </TabsContent>
  );
}

// ─── Tab: Historique ────────────────────────────────────────────

function HistoryTabContent() {
  return (
    <TabsContent value="history" className="space-y-4 mt-4">
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-foreground">
          Historique des transactions
        </h3>
        <p className="text-sm text-muted-foreground">
          Aucun historique disponible pour le moment.
        </p>
      </div>
    </TabsContent>
  );
}

// ─── Main component ─────────────────────────────────────────────

export function ProductDetailsModal({
  open,
  onOpenChange,
  article,
}: ProductDetailsModalProps) {
  const [isEditMode, setIsEditMode] = useState(false);

  const hook = useProductDetails(article, () => {
    onOpenChange(false);
  });

  const { isLoading, form, onSubmit } = hook;

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setIsEditMode(false);
      hook.reset();
    }
    onOpenChange(newOpen);
  };

  const handleEditToggle = (checked: boolean) => {
    setIsEditMode(checked);
    hook.setError?.(null);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">{article?.name}</DialogTitle>
        </DialogHeader>

        <EditModeToggle
          isEditMode={isEditMode}
          isLoading={isLoading}
          onToggle={handleEditToggle}
        />

        <Tabs defaultValue="informations" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="informations" className="gap-2">
              <IdCard className="h-4 w-4" />
              Informations du produit
            </TabsTrigger>
            <TabsTrigger value="suppliers" className="gap-2">
              <Truck className="h-4 w-4" />
              Fournisseurs
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <List className="h-4 w-4" />
              Historique
            </TabsTrigger>
          </TabsList>

          <InformationsTabContent
            article={article}
            isEditMode={isEditMode}
            isLoading={isLoading}
            error={hook.error}
            hook={hook}
          />

          <SuppliersTabContent article={article} />

          <HistoryTabContent />
        </Tabs>

        <DialogFooter className="mt-6">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Fermer
          </Button>
          {isEditMode && (
            <Button
              type="button"
              onClick={form.handleSubmit(onSubmit)}
              disabled={isLoading}
              className="gap-2"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserRoundPen className="h-4 w-4" />
              )}
              Modifier le produit
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
