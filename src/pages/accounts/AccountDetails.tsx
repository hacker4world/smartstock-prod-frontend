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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Account, AccountActivityType } from "@/models/Account.model";
import { useUpdateVerifiedAccount } from "@/hooks/verified-accounts/updateVerifiedAccount.hook";
import { useAccountActivity } from "@/hooks/verified-accounts/useAccountActivity";
import { useVerifiedAccountStore } from "@/store/verifiedAccountStore";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";
import { getAccountById } from "@/services/account.service";
import { cn } from "@/lib/utils";
import { getAllRoles } from "@/services/role.service";
import { RoleResponse } from "@/models/Role.model";

// Reusable Table / Card Component for History
const HistoryTable = ({
  icon: Icon,
  title,
  headers,
  data,
  renderRow,
  renderCard,
  emptyMessage,
  loading = false,
  className,
}: {
  icon: React.ElementType;
  title: string;
  headers: string[];
  data: any[] | undefined;
  renderRow: (item: any, index: number) => React.ReactNode;
  renderCard: (item: any, index: number) => React.ReactNode;
  emptyMessage: string;
  loading?: boolean;
  className?: string;
}) => (
  <div
    className={cn(
      "rounded-xl border border-border bg-card shadow-sm overflow-hidden flex flex-col",
      className,
    )}
  >
    <div className="p-4 border-b border-border bg-muted/30 font-semibold flex items-center gap-2">
      <Icon className="h-4 w-4 shrink-0 text-primary" />
      <span className="truncate">{title}</span>
      <span className="ml-auto flex shrink-0 items-center gap-2">
        {loading && (
          <Loader2
            className="h-3.5 w-3.5 animate-spin text-muted-foreground"
            aria-label="Actualisation"
          />
        )}
        <span className="text-xs font-normal text-muted-foreground bg-background px-2 py-1 rounded-full">
          {data?.length || 0} enregistrement{data && data.length > 1 ? "s" : ""}
        </span>
      </span>
    </div>

    {/* Mobile & Tablet Cards */}
    <div className="block lg:hidden">
      {data && data.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-2">
          {data.map((item, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-border/80 bg-background/60 p-3.5 shadow-sm"
            >
              {renderCard(item, idx)}
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 text-center text-muted-foreground">
          <div className="flex flex-col items-center gap-2 text-sm">
            <Icon className="h-6 w-6 opacity-40" />
            {emptyMessage}
          </div>
        </div>
      )}
    </div>

    {/* Desktop Table */}
    <div className="hidden overflow-x-auto flex-1 lg:block">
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

// One tab per activity table. Only the active tab's data is requested.
const ACTIVITY_TABS: {
  value: AccountActivityType;
  label: string;
  icon: React.ElementType;
  title: string;
  headers: string[];
  emptyMessage: string;
  renderRow: (item: any) => React.ReactNode;
  renderCard: (item: any) => React.ReactNode;
}[] = [
  {
    value: "imports",
    label: "Entrées",
    icon: Warehouse,
    title: "Entrées",
    headers: ["Date", "Articles", "Observation"],
    emptyMessage: "Aucun historique d'entrée",
    renderRow: (entry) => (
      <>
        <td className="p-4 whitespace-nowrap">{entry.date}</td>
        <td className="p-4">
          <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-xs font-medium">
            {entry.importItems?.length ?? 0} produits
          </span>
        </td>
        <td className="p-4 text-muted-foreground">
          {entry.observation || "—"}
        </td>
      </>
    ),
    renderCard: (entry) => (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {entry.date}
          </span>
          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            {entry.importItems?.length ?? 0} produits
          </span>
        </div>
        <p className="text-sm text-foreground/90">
          {entry.observation || "Aucune observation"}
        </p>
      </div>
    ),
  },
  {
    value: "exports",
    label: "Sorties",
    icon: Truck,
    title: "Sorties",
    headers: ["Date", "Produits", "Observations"],
    emptyMessage: "Aucun historique de sortie",
    renderRow: (exit) => (
      <>
        <td className="p-4 whitespace-nowrap">{exit.createdAt}</td>
        <td className="p-4">
          <span className="px-2 py-1 rounded-md bg-orange-500/10 text-orange-600 text-xs font-medium">
            {exit.exportItems?.length ?? 0} produits
          </span>
        </td>
        <td className="p-4 text-muted-foreground">
          {exit.observation || "—"}
        </td>
      </>
    ),
    renderCard: (exit) => (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {exit.createdAt}
          </span>
          <span className="rounded-md bg-orange-500/10 px-2 py-0.5 text-xs font-medium text-orange-600">
            {exit.exportItems?.length ?? 0} produits
          </span>
        </div>
        <p className="text-sm text-foreground/90">
          {exit.observation || "Aucune observation"}
        </p>
      </div>
    ),
  },
  {
    value: "requests",
    label: "Demandes",
    icon: NotepadText,
    title: "Demandes",
    headers: ["Date", "Produits", "Observation"],
    emptyMessage: "Aucune demande",
    renderRow: (req) => (
      <>
        <td className="p-4 whitespace-nowrap">{req.createdAt}</td>
        <td className="p-4 font-medium text-foreground">
          {req.requestItems?.length ?? 0}
        </td>
        <td className="p-4">
          <span className="px-2 py-1 rounded-md bg-blue-500/10 text-blue-600 text-xs font-medium">
            {req.observation}
          </span>
        </td>
      </>
    ),
    renderCard: (req) => (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {req.createdAt}
          </span>
          <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-600">
            {req.requestItems?.length ?? 0} produits
          </span>
        </div>
        <p className="text-sm text-foreground/90">
          {req.observation || "Aucune observation"}
        </p>
      </div>
    ),
  },
  {
    value: "constructionSites",
    label: "Chantiers",
    icon: MapPin,
    title: "Chantiers",
    headers: ["Date", "Chantier", "Adresse"],
    emptyMessage: "Aucun historique de chantier",
    renderRow: (site) => (
      <>
        <td className="p-4 whitespace-nowrap">{site.createdAt}</td>
        <td className="p-4 font-medium text-foreground">{site.name}</td>
        <td className="p-4 text-muted-foreground">{site.address || "—"}</td>
      </>
    ),
    renderCard: (site) => (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-semibold text-foreground">
            {site.name}
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">
            {site.createdAt}
          </span>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{site.address || "—"}</span>
        </p>
      </div>
    ),
  },
  {
    value: "returns",
    label: "Retours",
    icon: RotateCcw,
    title: "Retours",
    headers: ["Date", "Produits", "Observation"],
    emptyMessage: "Aucun historique de retour",
    renderRow: (ret) => (
      <>
        <td className="p-4 whitespace-nowrap">{ret.createdAt}</td>
        <td className="p-4 font-medium text-foreground">
          {ret.returnItems?.length ?? 0}
        </td>
        <td className="p-4">
          <span className="px-2 py-1 rounded-md bg-red-500/10 text-red-600 text-xs font-medium">
            {ret.observation || "—"}
          </span>
        </td>
      </>
    ),
    renderCard: (ret) => (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            {ret.createdAt}
          </span>
          <span className="rounded-md bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-600">
            {ret.returnItems?.length ?? 0} produits
          </span>
        </div>
        <p className="text-sm text-foreground/90">
          {ret.observation || "Aucune observation"}
        </p>
      </div>
    ),
  },
];

export const AccountDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const permissions = useAuthStore((state) => state.permissions);
  const canUpdateAccount = permissions?.some(
    (p) => p.name === PermissionName.UPDATE_CONFIRMED_ACCOUNT,
  );
  const [isEditMode, setIsEditMode] = useState(false);
  const [activePageTab, setActivePageTab] = useState("history");

  const {
    activeType,
    setActiveType,
    itemsByType,
    counts: activityCounts,
    isLoading: activityLoading,
    error: activityError,
  } = useAccountActivity(
    id ? Number(id) : undefined,
    activePageTab === "history",
  );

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
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:mb-8 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(-1)}
            className="shrink-0 rounded-full"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="hidden shrink-0 rounded-full border border-primary/20 bg-primary/10 p-3 text-primary sm:flex">
              <User className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                {account.firstname} {account.lastname}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 shrink-0" /> @{account.username}
                </span>
                <span className="hidden h-1 w-1 rounded-full bg-muted-foreground/50 sm:block" />
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0" /> Créé le{" "}
                  {formattedCreatedAt}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-start rounded-full border border-border bg-muted/50 px-3 py-1.5 sm:self-auto">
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

      <Tabs
        value={activePageTab}
        onValueChange={setActivePageTab}
        className="w-full"
      >
        <TabsList className="mb-6 grid w-full grid-cols-2 rounded-lg bg-muted p-1 sm:mb-8 sm:max-w-md">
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
          {activityLoading && !activityCounts ? (
            <div className="flex justify-center py-24 rounded-xl border border-dashed border-border">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
                <StatCard
                  title="Total Entrées"
                  value={(activityCounts?.imports ?? 0).toString()}
                  icon={Warehouse}
                  delay={0}
                />
                <StatCard
                  title="Total Sorties"
                  value={(activityCounts?.exports ?? 0).toString()}
                  icon={Truck}
                  delay={100}
                />
                <StatCard
                  title="Demandes"
                  value={(activityCounts?.requests ?? 0).toString()}
                  icon={NotepadText}
                  delay={200}
                />
                <StatCard
                  title="Chantiers"
                  value={(activityCounts?.constructionSites ?? 0).toString()}
                  icon={MapPin}
                  delay={300}
                />
                <div className="col-span-2 md:col-span-1">
                  <StatCard
                    title="Retours"
                    value={(activityCounts?.returns ?? 0).toString()}
                    icon={RotateCcw}
                    delay={400}
                  />
                </div>
              </div>

              {/* Activity Tabs */}
              <Tabs
                value={activeType}
                onValueChange={(value) =>
                  setActiveType(value as AccountActivityType)
                }
                className="w-full space-y-4"
              >
                {/* Mobile Select */}
                <div className="sm:hidden">
                  <Select
                    value={activeType}
                    onValueChange={(value) =>
                      setActiveType(value as AccountActivityType)
                    }
                  >
                    <SelectTrigger className="h-11 w-full bg-card">
                      <SelectValue placeholder="Sélectionner une activité" />
                    </SelectTrigger>
                    <SelectContent>
                      {ACTIVITY_TABS.map((tab) => {
                        const TabIcon = tab.icon;
                        const count = activityCounts?.[tab.value] ?? 0;
                        return (
                          <SelectItem key={tab.value} value={tab.value}>
                            <span className="flex items-center gap-2">
                              <TabIcon className="h-4 w-4 text-primary" />
                              <span>{tab.label}</span>
                              <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                                {count}
                              </span>
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                {/* Tablet & Desktop Tabs */}
                <TabsList className="hidden h-auto w-full flex-wrap justify-start gap-1 rounded-lg bg-muted p-1 sm:flex">
                  {ACTIVITY_TABS.map((tab) => {
                    const TabIcon = tab.icon;
                    const count = activityCounts?.[tab.value] ?? 0;
                    return (
                      <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className="gap-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
                      >
                        <TabIcon className="h-4 w-4" />
                        <span>{tab.label}</span>
                        <span className="text-xs text-muted-foreground bg-muted-foreground/10 px-1.5 py-0.5 rounded-full">
                          {count}
                        </span>
                      </TabsTrigger>
                    );
                  })}
                </TabsList>

                {ACTIVITY_TABS.map((tab) => (
                  <TabsContent
                    key={tab.value}
                    value={tab.value}
                    className="mt-0"
                  >
                    <HistoryTable
                      icon={tab.icon}
                      title={tab.title}
                      headers={tab.headers}
                      data={itemsByType[tab.value] ?? []}
                      renderRow={tab.renderRow}
                      renderCard={tab.renderCard}
                      emptyMessage={tab.emptyMessage}
                      loading={activityLoading && activeType === tab.value}
                    />
                  </TabsContent>
                ))}
              </Tabs>
            </>
          )}
        </TabsContent>

        {/* Informations Tab */}
        <TabsContent value="informations">
          <div className="space-y-6 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
            {/* Edit Mode Toggle */}
            <div className="flex flex-col items-start justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-center">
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
                <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2 sm:w-auto sm:justify-start">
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
                  <div className="mt-4 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end sm:gap-3 md:col-span-2">
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full sm:w-auto"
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
                      className="w-full gap-2 sm:w-auto sm:min-w-[180px]"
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
              <div className="grid grid-cols-1 gap-3 pt-2 sm:gap-6 md:grid-cols-2">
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
