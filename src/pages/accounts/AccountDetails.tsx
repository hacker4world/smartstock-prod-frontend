import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  IdCard,
  List,
  User,
  UserRoundPen,
  ClipboardCheck,
  Warehouse,
  Truck,
  NotepadText,
  Loader2,
  ArrowLeft,
  ShieldPlus,
  HardHat,
  MapPin,
  RotateCcw,
  Building2,
  Mail,
  CalendarDays,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { StatusBanner } from "@/components/reusables/status-banner";
import {
  CustomSelect,
  IconSelectOption,
} from "@/components/reusables/CustomSelect";
import { StatCard } from "@/components/dashboard/StatCard";
import { Account, AccountActivity } from "@/models/Account.model";
import { useUpdateVerifiedAccount } from "@/hooks/verified-accounts/updateVerifiedAccount.hook";
import { useVerifiedAccountStore } from "@/store/verifiedAccountStore";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { getAccountActivity, getAccountById } from "@/services/account.service";
import { cn } from "@/lib/utils";
import { getAllRoles } from "@/services/role.service";
import { RoleResponse } from "@/models/Role.model";

// Reusable Table Component for History
const HistoryTable = ({
  icon: Icon,
  title,
  headers,
  data,
  renderRow,
  emptyMessage,
  className,
}: {
  icon: React.ElementType;
  title: string;
  headers: string[];
  data: any[] | undefined;
  renderRow: (item: any, index: number) => React.ReactNode;
  emptyMessage: string;
  className?: string;
}) => (
  <div
    className={cn(
      "rounded-xl border border-border bg-card shadow-sm overflow-hidden flex flex-col",
      className,
    )}
  >
    <div className="p-4 border-b border-border bg-muted/30 font-semibold flex items-center gap-2">
      <Icon className="h-4 w-4 text-primary" />
      <span>{title}</span>
      <span className="ml-auto text-xs font-normal text-muted-foreground bg-background px-2 py-1 rounded-full">
        {data?.length || 0} enregistrement{data?.length > 1 ? "s" : ""}
      </span>
    </div>
    <div className="overflow-x-auto flex-1">
      <table className="w-full text-sm">
        <thead className="border-b border-border/50 text-muted-foreground bg-muted/10">
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                className="p-4 text-left uppercase text-xs tracking-wider font-medium whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data && data.length > 0 ? (
            data.map((item, idx) => (
              <tr
                key={idx}
                className="border-b border-border/50 last:border-0 hover:bg-muted/20 transition-colors"
              >
                {renderRow(item, idx)}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={headers.length}
                className="p-8 text-center text-muted-foreground"
              >
                <div className="flex flex-col items-center gap-2">
                  <Icon className="h-6 w-6 opacity-40" />
                  {emptyMessage}
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);

// Reusable Info Display Component for Read Mode
const InfoDisplayItem = ({
  icon: Icon,
  label,
  value,
  className,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  className?: string;
}) => (
  <div
    className={cn(
      "space-y-1 p-4 rounded-lg border border-border bg-muted/20",
      className,
    )}
  >
    <Label className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
      <Icon className="h-3.5 w-3.5" /> {label}
    </Label>
    <div className="text-sm font-medium text-foreground py-1">
      {value || "—"}
    </div>
  </div>
);

export const AccountDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const permissions = useAuthStore((state) => state.permissions);
  const canUpdateAccount = permissions?.some(
    (p) => p.name === PermissionName.UPDATE_CONFIRMED_ACCOUNT,
  );
  const [isEditMode, setIsEditMode] = useState(false);
  const [activity, setActivity] = useState<AccountActivity | null>(null);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState<string | null>(null);

  const accounts = useVerifiedAccountStore((state) => state.accounts);
  const storedAccount = accounts.find((a) => a.id.toString() === id) || null;

  const [account, setAccount] = useState<Account | null>(storedAccount);
  const [accountLoading, setAccountLoading] = useState(!storedAccount);
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => {
    if (storedAccount) {
      setAccount(storedAccount);
      setAccountLoading(false);
      return;
    }

    if (!id) return;

    const fetchAccount = async () => {
      try {
        setAccountLoading(true);
        setAccountError(null);
        const response = await getAccountById(Number(id));
        setAccount(response.data);
      } catch (err: any) {
        setAccountError(
          err?.response?.data?.message || "Erreur lors du chargement du compte",
        );
      } finally {
        setAccountLoading(false);
      }
    };

    fetchAccount();
  }, [id, storedAccount]);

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

  useEffect(() => {
    const fetchActivity = async () => {
      if (!id) return;
      try {
        setActivityLoading(true);
        const response = await getAccountActivity(Number(id));
        setActivity(response.data);
      } catch (err: any) {
        setActivityError(
          err.message || "Erreur lors du chargement de l'activité",
        );
      } finally {
        setActivityLoading(false);
      }
    };

    fetchActivity();
  }, [id]);

  const {
    form,
    isLoading,
    error,
    onSubmit,
    reset: resetForm,
  } = useUpdateVerifiedAccount(account, () => {
    resetForm();
    setIsEditMode(false);
  });

  useEffect(() => {
    if (account) {
      form.reset({
        firstname: account.firstname,
        lastname: account.lastname,
        username: account.username,
        roleId: account.role?.id ?? null, // ✅ dynamic
      });
    }
  }, [account, form]);

  if (accountLoading || (!account && !accountError)) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">
            Chargement des détails du compte...
          </p>
        </div>
      </DashboardLayout>
    );
  }

  if (accountError && !account) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
          <p className="text-destructive font-medium">{accountError}</p>
          <Button variant="outline" onClick={() => navigate(-1)}>
            Retour
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const formattedCreatedAt = account.createdAt
    ? new Date(account.createdAt).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "—";

  return (
    <DashboardLayout>
      {/* Header Section */}
      <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(-1)}
            className="rounded-full"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-full bg-primary/10 text-primary border border-primary/20">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {account.firstname} {account.lastname}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> @{account.username}
                </span>
                <span className="hidden sm:block w-1 h-1 rounded-full bg-muted-foreground/50" />
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" /> Créé le{" "}
                  {formattedCreatedAt}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-muted/50 border border-border px-3 py-1.5 rounded-full">
          <ShieldPlus className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">
            {account.role?.name || "—"}
          </span>
        </div>
      </div>

      {/* Error Banner */}
      {(error || activityError || accountError) && (
        <StatusBanner
          variant="danger"
          title="Erreur"
          description={error || activityError || accountError}
          className="mb-6"
        />
      )}

      <Tabs defaultValue="history" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8 max-w-md rounded-lg bg-muted p-1">
          <TabsTrigger
            value="history"
            className="gap-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            <List className="h-4 w-4" /> Historique
          </TabsTrigger>
          <TabsTrigger
            value="informations"
            className="gap-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
          >
            <IdCard className="h-4 w-4" /> Informations
          </TabsTrigger>
        </TabsList>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-8">
          {activityLoading ? (
            <div className="flex justify-center py-24 rounded-xl border border-dashed border-border">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                <StatCard
                  title="Total Entrées"
                  value={(activity?.imports?.length || 0).toString()}
                  icon={Warehouse}
                  delay={0}
                />
                <StatCard
                  title="Total Sorties"
                  value={(activity?.exports?.length || 0).toString()}
                  icon={Truck}
                  delay={100}
                />
                <StatCard
                  title="Demandes"
                  value={(activity?.requests?.length || 0).toString()}
                  icon={NotepadText}
                  delay={200}
                />
                <StatCard
                  title="Chantiers"
                  value={(activity?.constructionSites?.length || 0).toString()}
                  icon={MapPin}
                  delay={300}
                />
                <StatCard
                  title="Retours"
                  value={(activity?.returns?.length || 0).toString()}
                  icon={RotateCcw}
                  delay={400}
                />
              </div>

              {/* Tables Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <HistoryTable
                  icon={Warehouse}
                  title="Entrées"
                  headers={["Date", "Articles", "Observation"]}
                  data={activity?.imports}
                  emptyMessage="Aucun historique d'entrée"
                  renderRow={(entry) => (
                    <>
                      <td className="p-4 whitespace-nowrap">{entry.date}</td>
                      <td className="p-4">
                        <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-xs font-medium">
                          {entry.importItems.length} produits
                        </span>
                      </td>
                      <td className="p-4 text-muted-foreground">
                        {entry.observation || "—"}
                      </td>
                    </>
                  )}
                />

                <HistoryTable
                  icon={Truck}
                  title="Sorties"
                  headers={["Date", "Produits", "Observations"]}
                  data={activity?.exports}
                  emptyMessage="Aucun historique de sortie"
                  renderRow={(exit) => (
                    <>
                      <td className="p-4 whitespace-nowrap">
                        {exit.createdAt}
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 rounded-md bg-orange-500/10 text-orange-600 text-xs font-medium">
                          {exit.exportItems.length} produits
                        </span>
                      </td>
                      <td className="p-4 text-muted-foreground">
                        {exit.observation || "—"}
                      </td>
                    </>
                  )}
                />

                {/* Demandes Table */}
                <HistoryTable
                  icon={NotepadText}
                  title="Demandes"
                  headers={["Date", "Produits", "Observation"]}
                  data={activity?.requests}
                  emptyMessage="Aucune demande"
                  renderRow={(req) => (
                    <>
                      <td className="p-4 whitespace-nowrap">{req.createdAt}</td>
                      <td className="p-4 font-medium text-foreground">
                        {req.requestItems.length}
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 rounded-md bg-blue-500/10 text-blue-600 text-xs font-medium">
                          {req.observation}
                        </span>
                      </td>
                    </>
                  )}
                />

                <HistoryTable
                  icon={MapPin}
                  title="Chantiers"
                  headers={["Date", "Chantier", "Adresse"]}
                  data={activity?.constructionSites}
                  emptyMessage="Aucun historique de chantier"
                  renderRow={(site) => (
                    <>
                      <td className="p-4 whitespace-nowrap">
                        {site.createdAt}
                      </td>
                      <td className="p-4 font-medium text-foreground">
                        {site.name}
                      </td>
                      <td className="p-4 text-muted-foreground">
                        {site.address || "—"}
                      </td>
                    </>
                  )}
                />

                {/* Spanning full width on large screens to balance the grid nicely */}
                <HistoryTable
                  icon={RotateCcw}
                  title="Retours"
                  headers={["Date", "Produits", "Observation"]}
                  data={activity?.returns}
                  emptyMessage="Aucun historique de retour"
                  className="lg:col-span-2"
                  renderRow={(ret) => (
                    <>
                      <td className="p-4 whitespace-nowrap">{ret.createdAt}</td>
                      <td className="p-4 font-medium text-foreground">
                        {ret.returnItems.length}
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 rounded-md bg-red-500/10 text-red-600 text-xs font-medium">
                          {ret.observation || "—"}
                        </span>
                      </td>
                    </>
                  )}
                />
              </div>
            </>
          )}
        </TabsContent>

        {/* Informations Tab */}
        <TabsContent value="informations">
          <div className="rounded-xl border border-border bg-card shadow-sm p-6 space-y-6">
            {/* Edit Mode Toggle */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border">
              <div>
                <h2 className="text-lg font-semibold">
                  Profil de l'utilisateur
                </h2>
                <p className="text-sm text-muted-foreground">
                  Gérez les informations personnelles et les permissions de ce
                  compte.
                </p>
              </div>
              {canUpdateAccount && (
                <div className="flex items-center gap-3 px-3 py-2 rounded-lg border border-border bg-muted/30">
                  <Switch
                    id="edit-mode"
                    checked={isEditMode}
                    onCheckedChange={setIsEditMode}
                  />
                  <Label
                    htmlFor="edit-mode"
                    className="text-sm font-medium cursor-pointer"
                  >
                    {isEditMode ? "Désactiver l'édition" : "Activer l'édition"}
                  </Label>
                </div>
              )}
            </div>

            {isEditMode ? (
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full pt-2"
                >
                  <FormField
                    control={form.control}
                    name="firstname"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <User className="h-3.5 w-3.5 text-muted-foreground" />{" "}
                          Prénom
                        </FormLabel>
                        <FormControl>
                          <Input {...field} className="bg-background" />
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
                          <User className="h-3.5 w-3.5 text-muted-foreground" />{" "}
                          Nom
                        </FormLabel>
                        <FormControl>
                          <Input {...field} className="bg-background" />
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
                          <UserRoundPen className="h-3.5 w-3.5 text-muted-foreground" />{" "}
                          Nom d'Utilisateur
                        </FormLabel>
                        <FormControl>
                          <Input {...field} className="bg-background" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="roleId" // ✅
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <ClipboardCheck className="h-3.5 w-3.5 text-muted-foreground" />{" "}
                          Rôle
                        </FormLabel>
                        <FormControl>
                          <CustomSelect
                            options={availableRoles} // ✅ dynamic
                            value={field.value ?? undefined}
                            onValueChange={(val) => field.onChange(Number(val))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="md:col-span-2 flex justify-end gap-3 mt-4 pt-4 border-t border-border">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        resetForm();
                        setIsEditMode(false);
                      }}
                    >
                      Annuler
                    </Button>
                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="gap-2 min-w-[180px]"
                    >
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserRoundPen className="h-4 w-4" />
                      )}
                      Enregistrer
                    </Button>
                  </div>
                </form>
              </Form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <InfoDisplayItem
                  icon={User}
                  label="Prénom"
                  value={account.firstname}
                />
                <InfoDisplayItem
                  icon={User}
                  label="Nom"
                  value={account.lastname}
                />
                <InfoDisplayItem
                  icon={UserRoundPen}
                  label="Nom d'Utilisateur"
                  value={`@${account.username}`}
                />
                <InfoDisplayItem
                  icon={ShieldPlus}
                  label="Rôle"
                  value={account.role?.name || "—"}
                />
                <InfoDisplayItem
                  icon={CalendarDays}
                  label="Date de création"
                  value={formattedCreatedAt}
                  className="md:col-span-2"
                />
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};
