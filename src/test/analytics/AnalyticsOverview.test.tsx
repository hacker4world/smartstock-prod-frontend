import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AnalyticsOverviewResponse } from "@/models/analytics.model";
import { PermissionName } from "@/models/permissions.enum";

const mocks = vi.hoisted(() => ({
  getAnalyticsOverview: vi.fn(),
}));

vi.mock("@/services/analytics.service", () => ({
  getAnalyticsOverview: mocks.getAnalyticsOverview,
}));

vi.mock("@/components/layout/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import { AnalyticsOverview } from "@/pages/analytics/AnalyticsOverview";
import { useAuthStore } from "@/store/authStore";

const ALL_PERMISSIONS = [
  PermissionName.ACCESS_PRODUCTS_PAGE,
  PermissionName.ACCESS_IMPORTS_PAGE,
  PermissionName.ACCESS_EXPORTS_PAGE,
  PermissionName.ACCESS_PENDING_REQUESTS_PAGE,
  PermissionName.ACCESS_CONFIRMED_REQUESTS_PAGE,
  PermissionName.ACCESS_PENDING_PURCHASE_REQUESTS_PAGE,
  PermissionName.ACCESS_CONFIRMED_PURCHASE_REQUESTS_PAGE,
  PermissionName.ACCESS_RETURNS_PAGE,
  PermissionName.ACCESS_INVENTORY_CORRECTIONS_PAGE,
  PermissionName.ACCESS_PENDING_ACCOUNTS_PAGE,
  PermissionName.ACCESS_PASSWORD_RESET_REQUESTS_PAGE,
  PermissionName.ACCESS_CALENDAR_PAGE,
  PermissionName.VIEW_TASK,
  PermissionName.RECEIVE_NOTIFICATIONS,
];

function setPermissions(permissions: PermissionName[]) {
  useAuthStore.setState({
    permissions: permissions.map((name, index) => ({
      id: index + 1,
      name,
    })),
  });
}

function makeOverview(
  overrides: Partial<AnalyticsOverviewResponse> = {},
): AnalyticsOverviewResponse {
  return {
    generatedAt: "2026-12-31T10:00:00.000Z",
    thresholds: { attentionDays: 2, criticalDays: 5 },
    priorities: {
      stockouts: {
        count: 2,
        items: [
          { id: 1, name: "Ciment", stock: 0, minimumStock: 10 },
          { id: 2, name: "Sable", stock: 0, minimumStock: 5 },
        ],
      },
      pendingOperations: [
        {
          key: "imports",
          count: 3,
          oldestCreatedAt: "2026-12-25T10:00:00.000Z",
          oldestAgeDays: 6,
          href: "/imports/pending",
        },
        {
          key: "exports",
          count: 1,
          oldestCreatedAt: "2026-12-30T10:00:00.000Z",
          oldestAgeDays: 1,
          href: "/exports/pending",
        },
        {
          key: "articleRequests",
          count: 0,
          oldestCreatedAt: null,
          oldestAgeDays: null,
          href: "/article-requests/pending-requests",
        },
        {
          key: "purchaseRequests",
          count: 2,
          oldestCreatedAt: "2026-12-28T10:00:00.000Z",
          oldestAgeDays: 3,
          href: "/purchase-requests/pending",
        },
        {
          key: "returns",
          count: 0,
          oldestCreatedAt: null,
          oldestAgeDays: null,
          href: "/article-returns/pending-returns",
        },
      ],
      lowStock: {
        count: 1,
        items: [{ id: 3, name: "Gravier", stock: 3, minimumStock: 10 }],
      },
      inventoryCorrections: {
        count: 1,
        totalItems: 10,
        countedItems: 4,
        oldestStartedAt: "2026-12-24T10:00:00.000Z",
        oldestAgeDays: 7,
        items: [
          {
            id: 9,
            startedAt: "2026-12-24T10:00:00.000Z",
            totalItems: 10,
            countedItems: 4,
          },
        ],
      },
      adminQueues: [
        {
          key: "pendingAccounts",
          count: 2,
          oldestCreatedAt: "2026-12-27T10:00:00.000Z",
          oldestAgeDays: 4,
          href: "/account-management/pending",
        },
        {
          key: "passwordResets",
          count: 1,
          oldestCreatedAt: "2026-12-29T10:00:00.000Z",
          oldestAgeDays: 2,
          href: "/account-management/password-reset-requests",
        },
      ],
    },
    upcoming: [
      {
        id: "task-5",
        kind: "task",
        title: "Tâche en retard",
        description: "Projet · Projet A",
        date: "2026-12-28",
        isOverdue: true,
        projectName: "Projet A",
        href: "/construction-site/3?tab=tasks&projectId=9",
      },
      {
        id: "event-1",
        kind: "event",
        title: "Inventaire annuel",
        description: "Comptage général",
        date: "2027-01-02",
        isOverdue: false,
        projectName: null,
        href: "/calendar?date=2027-01-02",
      },
    ],
    recent: [
      {
        id: "notification-20",
        kind: "notification",
        title: "Nouvelle notification",
        description: null,
        date: "2026-12-31T09:00:00.000Z",
        href: "/notifications",
      },
      {
        id: "export-created-3",
        kind: "export-created",
        title: "Sortie #3 créée",
        description: "Chantier X · 1 article",
        date: "2026-12-30T09:00:00.000Z",
        href: "/exports/pending",
      },
    ],
    ...overrides,
  };
}

const apiResponse = (data: AnalyticsOverviewResponse) => ({
  data: { message: "ok", data },
});

function renderPage() {
  return render(
    <MemoryRouter>
      <AnalyticsOverview />
    </MemoryRouter>,
  );
}

describe("AnalyticsOverview", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setPermissions(ALL_PERMISSIONS);
    mocks.getAnalyticsOverview.mockResolvedValue(apiResponse(makeOverview()));
  });

  it("shows a loading state while the overview is being fetched", () => {
    mocks.getAnalyticsOverview.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByLabelText("Chargement de la vue d’ensemble")).toBeInTheDocument();
    expect(screen.getByText("Vue d’ensemble")).toBeInTheDocument();
  });

  it("renders priority cards in the expected order with counts, aging and deep links", async () => {
    const { container } = renderPage();

    expect(await screen.findByText("Ruptures de stock")).toBeInTheDocument();
    expect(screen.getByText(/Ce qui demande votre attention/)).toBeInTheDocument();

    // Priority cards follow the required order in the DOM.
    const cardTitles = Array.from(container.querySelectorAll("h3")).map(
      (heading) => heading.textContent,
    );
    expect(cardTitles).toEqual([
      "Ruptures de stock",
      "Opérations en attente",
      "Stocks faibles",
      "Corrections d’inventaire en cours",
      "À traiter · Administration",
    ]);

    // Card and list links are found through their visible labels to keep the
    // assertions fast in jsdom (role + accessible-name queries are expensive).
    const linkFor = (text: string) => {
      const link = screen.getByText(text).closest("a");
      expect(link).not.toBeNull();
      return link as HTMLAnchorElement;
    };

    // Stockout cards link to the product list with the stock filter applied.
    const stockoutLink = linkFor("Voir les ruptures");
    expect(stockoutLink).toHaveAttribute(
      "href",
      "/products?stockType=out_of_stock",
    );
    const lowStockLink = linkFor("Voir les stocks faibles");
    expect(lowStockLink).toHaveAttribute("href", "/products?stockType=limited");
    expect(screen.getByText("Ciment")).toBeInTheDocument();
    expect(screen.getByText("Stock : 0 / min. 10")).toBeInTheDocument();
    expect(screen.getByText("Gravier")).toBeInTheDocument();

    // Zero-count pending operations are hidden; others show count + oldest age.
    expect(screen.queryByText("Demandes d’articles")).not.toBeInTheDocument();
    expect(screen.queryByText("Retours d’articles")).not.toBeInTheDocument();
    const importsLink = linkFor("Entrées");
    expect(importsLink).toHaveAttribute("href", "/imports/pending");
    expect(importsLink).toHaveTextContent("3 en attente");
    expect(importsLink).toHaveTextContent("Plus ancien : 6 jours");
    expect(
      within(importsLink).getByText("Plus ancien : 6 jours"),
    ).toHaveClass("text-destructive");

    const exportsLink = linkFor("Sorties");
    expect(exportsLink).toHaveTextContent("1 en attente");
    expect(exportsLink).toHaveTextContent("Plus ancien : 1 jour");
    expect(
      within(exportsLink).getByText("Plus ancien : 1 jour"),
    ).not.toHaveClass("text-destructive");

    const purchaseLink = linkFor("Demandes d’achat");
    expect(purchaseLink).toHaveAttribute("href", "/purchase-requests/pending");
    expect(
      within(purchaseLink).getByText("Plus ancien : 3 jours"),
    ).toHaveClass("text-amber-700");

    // Inventory corrections aggregate counted/total and oldest age.
    expect(screen.getByText("4 / 10 articles comptés")).toBeInTheDocument();
    expect(screen.getByText("Plus ancienne : 7 jours")).toBeInTheDocument();
    const progressbar = container.querySelector('[role="progressbar"]');
    expect(progressbar).not.toBeNull();
    expect(progressbar).toHaveAttribute("aria-valuenow", "40");
    expect(linkFor("Correction #9")).toHaveAttribute(
      "href",
      "/inventory-corrections/9",
    );
    expect(linkFor("Voir les corrections")).toHaveAttribute(
      "href",
      "/inventory-corrections",
    );

    // Admin queues are present with lower visual weight and deep links.
    expect(linkFor("Comptes en attente")).toHaveAttribute(
      "href",
      "/account-management/pending",
    );
    expect(linkFor("Demandes de réinitialisation")).toHaveAttribute(
      "href",
      "/account-management/password-reset-requests",
    );

    // Upcoming and recent sections are visible with links.
    expect(screen.getByText("À venir")).toBeInTheDocument();
    const taskLink = linkFor("Tâche en retard");
    expect(taskLink).toHaveAttribute(
      "href",
      "/construction-site/3?tab=tasks&projectId=9",
    );
    expect(taskLink).toHaveTextContent("En retard");
    expect(linkFor("Inventaire annuel")).toHaveAttribute(
      "href",
      "/calendar?date=2027-01-02",
    );

    expect(screen.getByText("Activité récente")).toBeInTheDocument();
    expect(linkFor("Nouvelle notification")).toHaveAttribute(
      "href",
      "/notifications",
    );
    expect(linkFor("Sortie #3 créée")).toHaveAttribute(
      "href",
      "/exports/pending",
    );
    expect(linkFor("Notifications")).toHaveAttribute("href", "/notifications");
  });

  it("hides unpermitted and zero-count priorities and shows the calm empty state", async () => {
    setPermissions([
      PermissionName.ACCESS_PRODUCTS_PAGE,
      PermissionName.ACCESS_CALENDAR_PAGE,
    ]);
    mocks.getAnalyticsOverview.mockResolvedValue(
      apiResponse(
        makeOverview({
          priorities: {
            stockouts: { count: 0, items: [] },
            lowStock: { count: 0, items: [] },
            pendingOperations: [
              {
                key: "imports",
                count: 3,
                oldestCreatedAt: "2026-12-25T10:00:00.000Z",
                oldestAgeDays: 6,
                href: "/imports/pending",
              },
            ],
            inventoryCorrections: {
              count: 2,
              totalItems: 5,
              countedItems: 1,
              oldestStartedAt: "2026-12-24T10:00:00.000Z",
              oldestAgeDays: 7,
              items: [],
            },
            adminQueues: [
              {
                key: "pendingAccounts",
                count: 2,
                oldestCreatedAt: "2026-12-27T10:00:00.000Z",
                oldestAgeDays: 4,
                href: "/account-management/pending",
              },
            ],
          },
        }),
      ),
    );

    renderPage();

    expect(
      await screen.findByText("Rien d’urgent pour le moment"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Ruptures de stock")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Opérations en attente"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Stocks faibles")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Corrections d’inventaire en cours"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("À traiter · Administration"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Demandes d’achat")).not.toBeInTheDocument();

    // Calendar permission keeps "À venir"; no recent permission hides activity.
    expect(
      screen.getByRole("heading", { name: /À venir/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Activité récente/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Nouvelle notification")).not.toBeInTheDocument();
  });

  it("shows an error state and retries the request", async () => {
    mocks.getAnalyticsOverview.mockRejectedValueOnce(new Error("boom"));
    renderPage();

    expect(
      await screen.findByText("Impossible de charger la vue d’ensemble"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Impossible de charger la vue d’ensemble pour le moment.",
      ),
    ).toBeInTheDocument();

    mocks.getAnalyticsOverview.mockResolvedValueOnce(apiResponse(makeOverview()));
    fireEvent.click(screen.getByRole("button", { name: /Réessayer/ }));

    expect(await screen.findByText("Ruptures de stock")).toBeInTheDocument();
    await waitFor(() =>
      expect(mocks.getAnalyticsOverview).toHaveBeenCalledTimes(2),
    );
  });

  it("refreshes the overview from the header action", async () => {
    renderPage();
    await screen.findByText("Ruptures de stock");

    fireEvent.click(screen.getByRole("button", { name: /Actualiser/ }));

    await waitFor(() =>
      expect(mocks.getAnalyticsOverview).toHaveBeenCalledTimes(2),
    );
  });
});
