import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowLeft,
  CalendarDays,
  HardHat,
  IdCard,
  List,
  Loader2,
  MapPin,
  NotepadText,
  RotateCcw,
  ShieldPlus,
  ShoppingCart,
  Truck,
  User,
  Warehouse,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { NotFound } from "@/pages/NotFound";
import { isNotFoundError, isValidId } from "@/lib/api-error";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/reusables/status-banner";
import { AccountInformationsTab } from "@/components/accounts/AccountInformationsTab";
import { AccountPurchaseRequestsTab } from "@/components/accounts/AccountPurchaseRequestsTab";
import { Account, AccountActivityType } from "@/models/Account.model";
import { useAccountActivity } from "@/hooks/verified-accounts/useAccountActivity";
import { useVerifiedAccountStore } from "@/store/verifiedAccountStore";
import { useAuthStore } from "@/store/authStore";
import { getAccountById } from "@/services/account.service";
import { cn } from "@/lib/utils";

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    const parsed = parseISO(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return format(parsed, "dd MMMM yyyy", { locale: fr });
  } catch {
    return value;
  }
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  try {
    const parsed = parseISO(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return format(parsed, "dd MMMM yyyy 'à' HH:mm", { locale: fr });
  } catch {
    return value;
  }
}

interface HistoryColumn {
  label: string;
  icon: React.ElementType;
}

// Reusable Table Component for History
const HistoryTable = ({
  icon: Icon,
  title,
  headers,
  data,
  renderRow,
  emptyMessage,
  loading = false,
  className,
}: {
  icon: React.ElementType;
  title: string;
  headers: HistoryColumn[];
  data: any[] | undefined;
  renderRow: (item: any, index: number) => React.ReactNode;
  emptyMessage: string;
  loading?: boolean;
  className?: string;
}) => {
  const count = data?.length || 0;

  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-card shadow-sm",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/70 bg-muted/30 px-6 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <Icon className="h-4 w-4" />
          </div>
          <h3 className="truncate text-base font-semibold text-foreground">
            {title}
          </h3>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground shadow-sm">
          {loading && (
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-muted-foreground"
              aria-label="Actualisation"
            />
          )}
          {count} enregistrement{count > 1 ? "s" : ""}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full caption-bottom text-sm">
          <thead className="[&_tr]:border-b">
            <tr className="border-b border-border/50 bg-muted/20">
              {headers.map((header) => {
                const HeaderIcon = header.icon;
                return (
                  <th
                    key={header.label}
                    className="h-12 px-6 text-left align-middle font-medium text-muted-foreground"
                  >
                    <div className="flex items-center gap-2">
                      <HeaderIcon className="h-4 w-4 text-primary/70" />
                      <span className="text-xs uppercase tracking-wider">
                        {header.label}
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {loading && count === 0 ? (
              <tr>
                <td colSpan={headers.length} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Chargement...
                    </p>
                  </div>
                </td>
              </tr>
            ) : count === 0 ? (
              <tr>
                <td colSpan={headers.length} className="px-6 py-14 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <Icon className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      {emptyMessage}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              data!.map((item, idx) => (
                <tr
                  key={idx}
                  className="border-b border-border/50 transition-colors hover:bg-muted/50"
                >
                  {renderRow(item, idx)}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

// One tab per activity table. Only the active tab's data is requested.
const ACTIVITY_TABS: {
  value: AccountActivityType;
  label: string;
  icon: React.ElementType;
  title: string;
  headers: HistoryColumn[];
  emptyMessage: string;
  renderRow: (item: any) => React.ReactNode;
}[] = [
  {
    value: "imports",
    label: "Entrées",
    icon: Warehouse,
    title: "Entrées",
    headers: [
      { label: "Date", icon: CalendarDays },
      { label: "Articles", icon: Warehouse },
      { label: "Observation", icon: NotepadText },
    ],
    emptyMessage: "Aucun historique d'entrée",
    renderRow: (entry) => (
      <>
        <td className="whitespace-nowrap px-6 py-4 align-middle text-foreground/80">
          {formatDate(entry.date)}
        </td>
        <td className="px-6 py-4 align-middle">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground">
            <Warehouse className="h-3 w-3 text-muted-foreground" />
            {entry.importItems?.length ?? 0} produits
          </span>
        </td>
        <td className="px-6 py-4 align-middle text-muted-foreground">
          {entry.observation || "—"}
        </td>
      </>
    ),
  },
  {
    value: "exports",
    label: "Sorties",
    icon: Truck,
    title: "Sorties",
    headers: [
      { label: "Date", icon: CalendarDays },
      { label: "Produits", icon: Truck },
      { label: "Observations", icon: NotepadText },
    ],
    emptyMessage: "Aucun historique de sortie",
    renderRow: (exit) => (
      <>
        <td className="whitespace-nowrap px-6 py-4 align-middle text-foreground/80">
          {formatDateTime(exit.createdAt)}
        </td>
        <td className="px-6 py-4 align-middle">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground">
            <Truck className="h-3 w-3 text-muted-foreground" />
            {exit.exportItems?.length ?? 0} produits
          </span>
        </td>
        <td className="px-6 py-4 align-middle text-muted-foreground">
          {exit.observation || "—"}
        </td>
      </>
    ),
  },
  {
    value: "requests",
    label: "Demandes",
    icon: NotepadText,
    title: "Demandes",
    headers: [
      { label: "Date", icon: CalendarDays },
      { label: "Produits", icon: NotepadText },
      { label: "Observation", icon: NotepadText },
    ],
    emptyMessage: "Aucune demande",
    renderRow: (req) => (
      <>
        <td className="whitespace-nowrap px-6 py-4 align-middle text-foreground/80">
          {formatDateTime(req.createdAt)}
        </td>
        <td className="px-6 py-4 align-middle">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground">
            <NotepadText className="h-3 w-3 text-muted-foreground" />
            {req.requestItems?.length ?? 0} produits
          </span>
        </td>
        <td className="px-6 py-4 align-middle text-muted-foreground">
          {req.observation || "—"}
        </td>
      </>
    ),
  },
  {
    value: "constructionSites",
    label: "Chantiers",
    icon: MapPin,
    title: "Chantiers",
    headers: [
      { label: "Date", icon: CalendarDays },
      { label: "Chantier", icon: HardHat },
      { label: "Adresse", icon: MapPin },
    ],
    emptyMessage: "Aucun historique de chantier",
    renderRow: (site) => (
      <>
        <td className="whitespace-nowrap px-6 py-4 align-middle text-foreground/80">
          {formatDateTime(site.createdAt)}
        </td>
        <td className="px-6 py-4 align-middle font-medium text-foreground">
          {site.name}
        </td>
        <td className="px-6 py-4 align-middle text-muted-foreground">
          {site.address || "—"}
        </td>
      </>
    ),
  },
  {
    value: "returns",
    label: "Retours",
    icon: RotateCcw,
    title: "Retours",
    headers: [
      { label: "Date", icon: CalendarDays },
      { label: "Produits", icon: RotateCcw },
      { label: "Observation", icon: NotepadText },
    ],
    emptyMessage: "Aucun historique de retour",
    renderRow: (ret) => (
      <>
        <td className="whitespace-nowrap px-6 py-4 align-middle text-foreground/80">
          {formatDateTime(ret.createdAt)}
        </td>
        <td className="px-6 py-4 align-middle">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-foreground">
            <RotateCcw className="h-3 w-3 text-muted-foreground" />
            {ret.returnItems?.length ?? 0} produits
          </span>
        </td>
        <td className="px-6 py-4 align-middle text-muted-foreground">
          {ret.observation || "—"}
        </td>
      </>
    ),
  },
];

const PURCHASE_REQUESTS_TAB = {
  value: "purchaseRequests",
  label: "Demandes d’achat",
  icon: ShoppingCart,
} as const;

type AccountDetailsActivityTab =
  | AccountActivityType
  | typeof PURCHASE_REQUESTS_TAB.value;

export const AccountDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentAccount = useAuthStore((state) => state.account);
  const [activePageTab, setActivePageTab] = useState("history");
  const [activeActivityTab, setActiveActivityTab] =
    useState<AccountDetailsActivityTab>("imports");
  const [purchaseRequestsCount, setPurchaseRequestsCount] = useState(0);

  const {
    activeType,
    setActiveType,
    itemsByType,
    counts: activityCounts,
    isLoading: activityLoading,
    error: activityError,
  } = useAccountActivity(
    id ? Number(id) : undefined,
    activePageTab === "history" &&
      activeActivityTab !== PURCHASE_REQUESTS_TAB.value,
  );

  const accounts = useVerifiedAccountStore((state) => state.accounts);
  const storedAccount = accounts.find((a) => a.id.toString() === id) || null;

  const [account, setAccount] = useState<Account | null>(storedAccount);
  const [accountLoading, setAccountLoading] = useState(!storedAccount);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountNotFound, setAccountNotFound] = useState(false);

  useEffect(() => {
    if (storedAccount) {
      setAccount(storedAccount);
      setAccountNotFound(false);
      setAccountLoading(false);
      return;
    }

    const accountId = Number(id);
    if (!id || !isValidId(accountId)) {
      setAccountNotFound(true);
      setAccountLoading(false);
      return;
    }

    const fetchAccount = async () => {
      try {
        setAccountLoading(true);
        setAccountNotFound(false);
        setAccountError(null);
        const response = await getAccountById(accountId);
        setAccount(response.data);
      } catch (err: unknown) {
        if (isNotFoundError(err)) {
          setAccountNotFound(true);
          return;
        }
        const apiMessage = (err as { response?: { data?: { message?: string } } })
          ?.response?.data?.message;
        setAccountError(apiMessage || "Erreur lors du chargement du compte");
      } finally {
        setAccountLoading(false);
      }
    };

    fetchAccount();
  }, [id, storedAccount]);

  const isOwnAccount = Boolean(
    account?.id && currentAccount?.id === account.id,
  );

  if (accountNotFound) {
    return <NotFound />;
  }

  if (accountLoading || (!account && !accountError)) {
    return (
      <DashboardLayout>
        <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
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
        <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
          <p className="font-medium text-destructive">{accountError}</p>
          <Button
            variant="outline"
            onClick={() => navigate("/account-management/confirmed")}
          >
            <ArrowLeft className="h-4 w-4" />
            Retour aux comptes
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const formattedCreatedAt = formatDate(account.createdAt);

  const tabTriggerClass =
    "gap-2 rounded-lg py-2 text-xs font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm sm:text-sm";

  const handleActivityTabChange = (value: string) => {
    const tab = value as AccountDetailsActivityTab;
    setActiveActivityTab(tab);
    if (tab !== PURCHASE_REQUESTS_TAB.value) {
      setActiveType(tab);
    }
  };

  const statTiles: {
    title: string;
    value: number;
    icon: React.ElementType;
    description: string;
  }[] = [
    {
      title: "Entrées",
      value: activityCounts?.imports ?? 0,
      icon: Warehouse,
      description: "Entrées enregistrées par ce compte",
    },
    {
      title: "Sorties",
      value: activityCounts?.exports ?? 0,
      icon: Truck,
      description: "Sorties enregistrées par ce compte",
    },
    {
      title: "Demandes",
      value: activityCounts?.requests ?? 0,
      icon: NotepadText,
      description: "Demandes créées par ce compte",
    },
    {
      title: "Chantiers",
      value: activityCounts?.constructionSites ?? 0,
      icon: MapPin,
      description: "Chantiers gérés par ce compte",
    },
    {
      title: "Retours",
      value: activityCounts?.returns ?? 0,
      icon: RotateCcw,
      description: "Retours enregistrés par ce compte",
    },
  ];

  return (
    <DashboardLayout>
      {/* ── Back button ─────────────────────────────────── */}
      <div className="mb-6 flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/account-management/confirmed")}
          className="-ml-3 gap-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux comptes
        </Button>
      </div>

      {/* ── Header ──────────────────────────────────────── */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
            <User className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Comptes / Détails du compte
            </p>
            <h1 className="truncate text-3xl font-bold tracking-tight text-foreground">
              {account.firstname} {account.lastname}
            </h1>
            <p className="mt-1 text-muted-foreground">
              Compte{" "}
              <span className="font-medium text-foreground">
                @{account.username}
              </span>{" "}
              · Créé le {formattedCreatedAt}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            {isOwnAccount && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary shadow-sm">
                Votre compte
              </span>
            )}
            <span className="inline-flex max-w-[260px] items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
              <ShieldPlus className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">
                {account.role?.name || "Aucun rôle"}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {(activityError || accountError) && (
        <StatusBanner
          variant="danger"
          title="Erreur"
          description={activityError || accountError}
          className="mb-6"
        />
      )}

      {/* Outer Tabs: history / informations */}
      <Tabs
        value={activePageTab}
        onValueChange={setActivePageTab}
        className="w-full"
      >
        <TabsList className="grid h-auto w-full max-w-lg grid-cols-2 gap-1 rounded-xl bg-muted/70 p-1">
          <TabsTrigger value="history" className={tabTriggerClass}>
            <List className="h-4 w-4" /> Historique
          </TabsTrigger>
          <TabsTrigger value="informations" className={tabTriggerClass}>
            <IdCard className="h-4 w-4" /> Informations du compte
          </TabsTrigger>
        </TabsList>

        {/* History Tab */}
        <TabsContent
          value="history"
          className="mt-6 space-y-6 focus-visible:outline-none"
        >
          {activityLoading && !activityCounts ? (
            <div className="flex justify-center rounded-2xl border border-border bg-card py-24 shadow-sm">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* Stat Cards */}
              <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {statTiles.map((tile) => {
                    const TileIcon = tile.icon;
                    return (
                      <div
                        key={tile.title}
                        className="rounded-xl border border-border/70 bg-background p-4 shadow-sm"
                      >
                        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          <TileIcon className="h-3.5 w-3.5" />
                          {tile.title}
                        </div>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                          {tile.value}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {tile.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Activity Tabs */}
              <Tabs
                value={activeActivityTab}
                onValueChange={handleActivityTabChange}
                className="w-full space-y-4"
              >
                {/* Mobile Select */}
                <div className="sm:hidden">
                  <Select
                    value={activeActivityTab}
                    onValueChange={handleActivityTabChange}
                  >
                    <SelectTrigger className="h-11 w-full rounded-xl bg-card">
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
                      <SelectItem value={PURCHASE_REQUESTS_TAB.value}>
                        <span className="flex items-center gap-2">
                          <PURCHASE_REQUESTS_TAB.icon className="h-4 w-4 text-primary" />
                          <span>{PURCHASE_REQUESTS_TAB.label}</span>
                          <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                            {purchaseRequestsCount}
                          </span>
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Tablet & Desktop Tabs */}
                <TabsList className="hidden h-auto w-full grid-cols-6 gap-1 rounded-xl bg-muted/70 p-1 sm:grid">
                  {ACTIVITY_TABS.map((tab) => {
                    const TabIcon = tab.icon;
                    const count = activityCounts?.[tab.value] ?? 0;
                    return (
                      <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className={tabTriggerClass}
                      >
                        <TabIcon className="h-4 w-4" />
                        <span>{tab.label}</span>
                        <span className="rounded-full bg-muted-foreground/10 px-1.5 py-0.5 text-xs text-muted-foreground">
                          {count}
                        </span>
                      </TabsTrigger>
                    );
                  })}
                  <TabsTrigger
                    value={PURCHASE_REQUESTS_TAB.value}
                    className={tabTriggerClass}
                  >
                    <PURCHASE_REQUESTS_TAB.icon className="h-4 w-4" />
                    <span>{PURCHASE_REQUESTS_TAB.label}</span>
                    <span className="rounded-full bg-muted-foreground/10 px-1.5 py-0.5 text-xs text-muted-foreground">
                      {purchaseRequestsCount}
                    </span>
                  </TabsTrigger>
                </TabsList>

                {ACTIVITY_TABS.map((tab) => (
                  <TabsContent
                    key={tab.value}
                    value={tab.value}
                    className="mt-4 focus-visible:outline-none"
                  >
                    <HistoryTable
                      icon={tab.icon}
                      title={tab.title}
                      headers={tab.headers}
                      data={itemsByType[tab.value] ?? []}
                      renderRow={tab.renderRow}
                      emptyMessage={tab.emptyMessage}
                      loading={activityLoading && activeType === tab.value}
                    />
                  </TabsContent>
                ))}

                <TabsContent
                  value={PURCHASE_REQUESTS_TAB.value}
                  className="mt-4 focus-visible:outline-none"
                >
                  <AccountPurchaseRequestsTab
                    accountId={account.id}
                    active={
                      activePageTab === "history" &&
                      activeActivityTab === PURCHASE_REQUESTS_TAB.value
                    }
                    onTotalChange={setPurchaseRequestsCount}
                  />
                </TabsContent>
              </Tabs>
            </>
          )}
        </TabsContent>

        {/* Informations Tab */}
        <TabsContent
          value="informations"
          className="mt-6 focus-visible:outline-none"
        >
          <AccountInformationsTab account={account} />
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
};
