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
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import { Account } from "@/models/Account.model";
import { RoleResponse } from "@/models/Role.model";
import { useUpdateVerifiedAccount } from "@/hooks/verified-accounts/updateVerifiedAccount.hook";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { getAllRoles } from "@/services/role.service";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { useEffect, useState, type ReactNode } from "react";
import {
  CalendarDays,
  IdCard,
  Info,
  Loader2,
  ShieldPlus,
  User,
  UserRoundPen,
} from "lucide-react";

interface AccountInformationsTabProps {
  account: Account | null;
  onSuccess?: () => void;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = parseISO(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return format(parsed, "dd MMMM yyyy", { locale: fr });
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="min-w-0 break-words text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  );
}

/**
 * Informations (view / update) of a confirmed account, following the same
 * layout as the construction site details information tab.
 */
export function AccountInformationsTab({
  account,
  onSuccess,
}: AccountInformationsTabProps) {
  const permissions = useAuthStore((state) => state.permissions);
  const permissionSet = new Set(permissions?.map((p) => p.name) ?? []);
  const canUpdateAccount = permissionSet.has(
    PermissionName.UPDATE_CONFIRMED_ACCOUNT,
  );

  const [isEditMode, setIsEditMode] = useState(false);
  const [availableRoles, setAvailableRoles] = useState<IconSelectOption[]>([]);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const response = await getAllRoles();
        const roles = (response.data || []).map((role: RoleResponse) => ({
          label: role.name,
          value: role.id,
          icon: ShieldPlus,
        }));
        setAvailableRoles(roles);
      } catch (err) {
        console.error("Erreur lors du chargement des rôles", err);
      }
    };
    fetchRoles();
  }, []);

  const {
    form,
    isLoading,
    error,
    onSubmit,
    reset: resetForm,
    setError,
  } = useUpdateVerifiedAccount(account, () => {
    resetForm();
    setIsEditMode(false);
    onSuccess?.();
  });

  // Reset form and state when the account becomes available or changes
  useEffect(() => {
    if (account) {
      form.reset({
        firstname: account.firstname,
        lastname: account.lastname,
        username: account.username,
        roleId: account.role?.id ?? null,
      });
      setError(null);
      setIsEditMode(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    account?.id,
    account?.firstname,
    account?.lastname,
    account?.username,
    account?.role?.id,
  ]);

  const handleEditModeChange = (editMode: boolean) => {
    if (!canUpdateAccount && editMode) return;
    setIsEditMode(editMode);
    if (editMode && account) {
      form.reset({
        firstname: account.firstname,
        lastname: account.lastname,
        username: account.username,
        roleId: account.role?.id ?? null,
      });
      setError(null);
    }
  };

  const handleCancel = () => {
    resetForm();
    setIsEditMode(false);
  };

  if (!account) {
    return (
      <div className="mt-6 flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* ── Card header ─────────────────────────────────── */}
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/30 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <IdCard className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Informations du compte
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Consultez et modifiez les informations personnelles et les
              permissions de ce compte.
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground shadow-sm">
          <User className="h-3.5 w-3.5 text-primary" />
          Compte #{account.id}
        </span>
      </div>

      <div className="space-y-6 p-6">
        {/* Edit Mode Toggle */}
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors",
            isEditMode
              ? "border-primary/20 bg-primary/5"
              : "border-border/70 bg-muted/30",
          )}
        >
          <div className="flex items-center gap-3">
            <Switch
              id="edit-mode"
              checked={isEditMode}
              onCheckedChange={handleEditModeChange}
              disabled={!canUpdateAccount}
              className="data-[state=checked]:bg-primary"
            />
            <Label
              htmlFor="edit-mode"
              className={cn(
                "text-sm font-medium",
                canUpdateAccount
                  ? "cursor-pointer"
                  : "cursor-not-allowed opacity-70",
              )}
            >
              Mode édition
            </Label>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
              isEditMode
                ? "bg-primary/15 text-primary"
                : "bg-secondary text-secondary-foreground",
            )}
          >
            {!canUpdateAccount
              ? "Modification non autorisée"
              : isEditMode
                ? "Modification activée"
                : "Lecture seule"}
          </span>
        </div>

        {isEditMode && canUpdateAccount ? (
          <Form {...form}>
            <form
              id="update-account-form"
              onSubmit={
                canUpdateAccount
                  ? form.handleSubmit(onSubmit)
                  : (e) => e.preventDefault()
              }
              className="space-y-5"
            >
              {error && (
                <StatusBanner
                  variant="danger"
                  title="Erreur"
                  description={error}
                />
              )}

              <fieldset
                disabled={isLoading || !canUpdateAccount}
                className="space-y-5"
              >
                <div className="rounded-xl border border-border/70 bg-background p-5 shadow-sm">
                  <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Info className="h-4 w-4 text-primary" />
                    Détails du compte
                  </h3>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="firstname"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <User className="h-3.5 w-3.5 text-muted-foreground" />
                            Prénom
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Prénom"
                              disabled={isLoading || !canUpdateAccount}
                              className="h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="lastname"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <User className="h-3.5 w-3.5 text-muted-foreground" />
                            Nom
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Nom"
                              disabled={isLoading || !canUpdateAccount}
                              className="h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <UserRoundPen className="h-3.5 w-3.5 text-muted-foreground" />
                            Nom d'utilisateur
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Nom d'utilisateur"
                              disabled={isLoading || !canUpdateAccount}
                              className="h-11"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="roleId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <ShieldPlus className="h-3.5 w-3.5 text-muted-foreground" />
                            Rôle
                          </FormLabel>
                          <FormControl>
                            <CustomSelect
                              options={availableRoles}
                              value={field.value ?? undefined}
                              onValueChange={(val) =>
                                field.onChange(Number(val))
                              }
                              placeholder="Sélectionner un rôle"
                              searchable={false}
                              disabled={isLoading || !canUpdateAccount}
                              className="h-11"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </fieldset>
            </form>
          </Form>
        ) : (
          <div className="rounded-xl border border-border/70 bg-background p-5 shadow-sm">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Info className="h-4 w-4 text-primary" />
              Détails du compte
            </h3>
            <div className="divide-y divide-border/60">
              <DetailRow
                icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Prénom"
                value={account.firstname || "Non renseigné"}
              />
              <DetailRow
                icon={<User className="h-3.5 w-3.5 text-muted-foreground" />}
                label="Nom"
                value={account.lastname || "Non renseigné"}
              />
              <DetailRow
                icon={
                  <UserRoundPen className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Nom d'utilisateur"
                value={`@${account.username}`}
              />
              <DetailRow
                icon={
                  <ShieldPlus className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Rôle"
                value={
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/50 px-2.5 py-0.5 text-xs font-medium text-foreground">
                    <ShieldPlus className="h-3 w-3 shrink-0 text-muted-foreground" />
                    {account.role?.name || "Aucun rôle"}
                  </span>
                }
              />
              <DetailRow
                icon={
                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Créé le"
                value={formatDate(account.createdAt)}
              />
              <DetailRow
                icon={
                  <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                }
                label="Dernière modification"
                value={formatDate(account.updatedAt)}
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 border-t border-border/70 pt-4">
          {isEditMode && (
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={isLoading}
              className="h-10"
            >
              Annuler
            </Button>
          )}
          {isEditMode ? (
            <Button
              type="submit"
              form="update-account-form"
              disabled={isLoading || !canUpdateAccount}
              className="h-10 gap-2 shadow-sm"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserRoundPen className="h-4 w-4" />
              )}
              Modifier le compte
            </Button>
          ) : (
            <Button
              variant="default"
              onClick={() => handleEditModeChange(true)}
              disabled={!canUpdateAccount}
              className="h-10 gap-2 shadow-sm"
            >
              <UserRoundPen className="h-4 w-4" />
              Modifier le compte
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
