import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  ProductFormActions,
  ProductFormSection as FormSection,
  ProductSummaryCard,
  ProductSummaryRow as SummaryRow,
} from "@/components/reusables/ProductFormLayout";
import { permissionGroups, permissionLabels } from "@/lib/role-permissions";
import { createRole } from "@/services/role.service";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  ChevronDown,
  Info,
  KeyRound,
  Layers,
  ListChecks,
  Loader2,
  Plus,
  Shield,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

// Local form schema
const roleNameSchema = z.object({
  name: z.string().min(1, "Le nom du rôle est requis"),
});

type RoleNameForm = z.infer<typeof roleNameSchema>;

const totalPermissions = permissionGroups.reduce(
  (sum, group) => sum + group.permissions.length,
  0,
);

export function CreateRolePage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(
    Object.fromEntries(permissionGroups.map((g) => [g.entity, true])),
  );
  const [selectedPermissions, setSelectedPermissions] = useState<
    Record<string, boolean>
  >({});

  const form = useForm<RoleNameForm>({
    resolver: zodResolver(roleNameSchema),
    defaultValues: {
      name: "",
    },
  });

  const watchedName = form.watch("name");
  const selectedCount = Object.keys(selectedPermissions).filter(
    (key) => selectedPermissions[key],
  ).length;
  const coveredGroups = permissionGroups.filter((group) =>
    group.permissions.some((permKey) => selectedPermissions[permKey]),
  ).length;

  const handleCancel = () => {
    form.reset();
    setError(null);
    setSelectedPermissions({});
    navigate("/permissions");
  };

  const onSubmit = async (data: RoleNameForm) => {
    setIsLoading(true);
    setError(null);

    const permissions = Object.keys(selectedPermissions).filter(
      (key) => selectedPermissions[key],
    );

    try {
      await createRole({
        name: data.name,
        permissions: permissions,
      });

      form.reset();
      setSelectedPermissions({});
      navigate("/permissions");
    } catch (err: any) {
      // Extraction du message d'erreur provenant d'axios / nestjs
      const message =
        err?.response?.data?.message ||
        "Une erreur est survenue lors de la création du rôle.";
      setError(Array.isArray(message) ? message.join(", ") : message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="w-full">
        {/* ── Page header ───────────────────────────────────── */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Rôles &amp; permissions / Nouveau rôle
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                Créer un nouveau rôle
              </h1>
              <p className="mt-1 max-w-2xl text-muted-foreground">
                Nommez le rôle puis sélectionnez les permissions qui définiront
                les fonctionnalités accessibles aux utilisateurs qui y seront
                associés.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading}
            className="h-10 shrink-0 gap-2 border-border shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour aux rôles
          </Button>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            {/* Global error banner */}
            {error && (
              <div className="mb-6">
                <StatusBanner
                  variant="danger"
                  title="Erreur de création du rôle"
                  description={error}
                />
              </div>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              {/* ── Main form column ────────────────────────── */}
              <div className="space-y-6">
                {/* 1. General information */}
                <FormSection
                  step="01"
                  icon={<Shield className="h-5 w-5" />}
                  title="Informations du rôle"
                  description="Attribuez un nom clair et explicite au rôle pour faciliter son identification."
                >
                  <div className="grid grid-cols-1 gap-5">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Shield className="h-3.5 w-3.5 text-muted-foreground" />
                            Nom du rôle
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Ex: Administrateur, Gestionnaire..."
                              disabled={isLoading}
                              className="h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </FormSection>

                {/* 2. Permissions */}
                <FormSection
                  step="02"
                  icon={<ListChecks className="h-5 w-5" />}
                  title="Permissions d'accès"
                  description="Activez les permissions à accorder à ce rôle, regroupées par domaine fonctionnel."
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-4 py-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <KeyRound className="h-4 w-4 text-primary" />
                        <span>
                          <span className="font-semibold text-foreground">
                            {selectedCount}
                          </span>{" "}
                          permission{selectedCount !== 1 ? "s" : ""}{" "}
                          sélectionnée{selectedCount !== 1 ? "s" : ""} sur{" "}
                          {totalPermissions}
                        </span>
                      </div>
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        {coveredGroups} / {permissionGroups.length} domaine
                        {permissionGroups.length !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                      {permissionGroups.map((group) => {
                        const Icon = group.icon;
                        const isOpen = openGroups[group.entity] ?? true;
                        const groupSelectedCount = group.permissions.filter(
                          (permKey) => selectedPermissions[permKey],
                        ).length;

                        return (
                          <Collapsible
                            key={group.entity}
                            open={isOpen}
                            onOpenChange={(open) =>
                              setOpenGroups((prev) => ({
                                ...prev,
                                [group.entity]: open,
                              }))
                            }
                            className="self-start rounded-xl border border-border/70 bg-background p-3 shadow-sm transition-colors hover:border-border"
                          >
                            <CollapsibleTrigger className="flex w-full items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                                  <Icon className="h-4 w-4" />
                                </div>
                                <span className="truncate text-sm font-medium text-foreground">
                                  {group.entity}
                                </span>
                                {groupSelectedCount > 0 && (
                                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                                    {groupSelectedCount}
                                  </span>
                                )}
                              </div>
                              <ChevronDown
                                className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                                  isOpen ? "rotate-0" : "-rotate-90"
                                }`}
                              />
                            </CollapsibleTrigger>
                            <CollapsibleContent className="mt-3 space-y-1 border-t border-border/60 pt-2">
                              {group.permissions.map((permKey) => (
                                <div
                                  key={permKey}
                                  className="flex items-center justify-between gap-2 rounded-md px-2.5 py-2 transition-colors hover:bg-muted/50"
                                >
                                  <Label
                                    htmlFor={`create-perm-${permKey}`}
                                    className="flex-1 cursor-pointer text-sm font-normal"
                                  >
                                    {permissionLabels[permKey] ?? permKey}
                                  </Label>
                                  <Switch
                                    id={`create-perm-${permKey}`}
                                    checked={!!selectedPermissions[permKey]}
                                    onCheckedChange={(checked) =>
                                      setSelectedPermissions((prev) => ({
                                        ...prev,
                                        [permKey]: checked,
                                      }))
                                    }
                                    disabled={isLoading}
                                  />
                                </div>
                              ))}
                            </CollapsibleContent>
                          </Collapsible>
                        );
                      })}
                    </div>
                  </div>
                </FormSection>

                {/* Actions */}
                <ProductFormActions note="Le nom du rôle est obligatoire. Les permissions sélectionnées peuvent être modifiées ultérieurement.">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                    disabled={isLoading}
                    className="h-11 px-6"
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="h-11 gap-2 px-6 shadow-sm"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Créer le rôle
                  </Button>
                </ProductFormActions>
              </div>

              {/* ── Summary sidebar ─────────────────────────── */}
              <aside className="lg:sticky lg:top-6">
                <ProductSummaryCard>
                  <SummaryRow
                    icon={<Shield className="h-3.5 w-3.5" />}
                    label="Nom"
                    value={watchedName?.trim() ?? ""}
                    placeholder="Non renseigné"
                  />
                  <SummaryRow
                    icon={<ListChecks className="h-3.5 w-3.5" />}
                    label="Permissions"
                    value={`${selectedCount} / ${totalPermissions}`}
                    placeholder="0"
                  />
                  <SummaryRow
                    icon={<Layers className="h-3.5 w-3.5" />}
                    label="Domaines couverts"
                    value={`${coveredGroups} / ${permissionGroups.length}`}
                    placeholder="0"
                  />
                </ProductSummaryCard>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5 text-sm text-primary">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-xs leading-relaxed text-foreground/80">
                    Une permission détermine les pages et actions accessibles
                    aux utilisateurs portant ce rôle. Vérifiez votre sélection
                    avant de créer le rôle.
                  </p>
                </div>
              </aside>
            </div>
          </form>
        </Form>
      </div>
    </DashboardLayout>
  );
}
