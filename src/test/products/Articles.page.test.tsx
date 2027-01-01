import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getFiltered: vi.fn(),
  getStats: vi.fn(),
  deleteProduct: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/services/product.service", () => ({
  productClient: {
    getFiltered: mocks.getFiltered,
    getStats: mocks.getStats,
    delete: mocks.deleteProduct,
  },
}));
vi.mock("sonner", () => ({ toast: mocks.toast }));

vi.mock("@/components/layout/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@/components/modals/articles/FilterProductsModal", () => ({
  FilterProductsModal: ({ open }: { open: boolean }) =>
    open ? <div>Filtres avancés modal</div> : null,
}));

import { Products } from "@/pages/Articles";
import { useProductStore } from "@/store/productStore";
import { useAuthStore } from "@/store/authStore";
import { PermissionName } from "@/models/permissions.enum";

const product = {
  id: 1,
  name: "Ciment",
  stock: 4,
  minimumStock: 10,
  averagePrice: 12.5,
  unit: { id: 1, name: "Kg" },
  warehouseStocks: [
    {
      productId: 1,
      warehouseId: 2,
      stock: 4,
      warehouse: { id: 2, name: "Dépôt A" },
    },
  ],
  category: { id: 3, name: "Matériaux" },
  tva: { id: 5, amount: 19 },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  suppliers: [],
};

const secondProduct = {
  ...product,
  id: 2,
  name: "Sable",
  stock: 50,
  unit: { id: 1, name: "Kg" },
  warehouseStocks: [
    {
      productId: 2,
      warehouseId: 2,
      stock: 50,
      warehouse: { id: 2, name: "Dépôt A" },
    },
  ],
  category: { id: 3, name: "Matériaux" },
};

const listResponse = (
  items: typeof product[],
  overrides: Partial<{
    total: number;
    page: number;
    pageSize: number;
    lastPage: boolean;
  }> = {},
) => ({
  data: {
    message: "ok",
    data: {
      items,
      total: items.length,
      page: 1,
      pageSize: 20,
      lastPage: true,
      ...overrides,
    },
  },
});

const statsResponse = {
  data: {
    message: "ok",
    data: {
      totalProducts: 12,
      limitedStockProducts: 2,
      outOfStockProducts: 1,
    },
  },
};

const toAxiosError = (message: string) => ({
  isAxiosError: true,
  response: { data: { message } },
});

const renderPage = (initialEntry = "/products") =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/products" element={<Products />} />
        <Route
          path="/products/create"
          element={<div>Page de création produit</div>}
        />
      </Routes>
    </MemoryRouter>,
  );

describe("Products page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProductStore.getState().reset();
    useAuthStore.setState({
      permissions: [
        { id: 1, name: PermissionName.ACCESS_PRODUCTS_PAGE },
        { id: 2, name: PermissionName.VIEW_PRODUCT },
        { id: 3, name: PermissionName.CREATE_PRODUCT },
        { id: 4, name: PermissionName.UPDATE_PRODUCT },
        { id: 5, name: PermissionName.DELETE_PRODUCT },
      ],
    });

    mocks.getFiltered.mockResolvedValue(listResponse([product]));
    mocks.getStats.mockResolvedValue(statsResponse);
    mocks.deleteProduct.mockResolvedValue({
      data: { message: "ok", data: null },
    });
  });

  it("shows a loader while the first page is loading", async () => {
    mocks.getFiltered.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(
      await screen.findByText("Chargement des produits..."),
    ).toBeInTheDocument();
  });

  it("renders products and the dashboard stats", async () => {
    renderPage();

    expect(await screen.findByText("Ciment")).toBeInTheDocument();
    expect(screen.getByText("Dépôt A")).toBeInTheDocument();
    expect(screen.getByText("Kg")).toBeInTheDocument();
    expect(screen.getByText("Matériaux")).toBeInTheDocument();
    // Stock cell reflects the product's own minimum stock threshold and unit
    expect(screen.getByText("4 Kg")).toBeInTheDocument();
    expect(screen.getByText("min 10")).toBeInTheDocument();
    expect(screen.getByTitle("Stock faible")).toBeInTheDocument();
    // Price and TVA columns
    expect(screen.getByText("12,50 DT")).toBeInTheDocument();
    expect(screen.getByText("19 %")).toBeInTheDocument();
    expect(screen.getByText("Produits totaux").parentElement).toHaveTextContent(
      "12",
    );
    expect(
      screen.getByText("Produits à quantité limitée").parentElement,
    ).toHaveTextContent("2");
    expect(screen.getByText("Produits épuisés").parentElement).toHaveTextContent(
      "1",
    );
  });

  it("applies the stockType deep link filter before the first fetch", async () => {
    renderPage("/products?stockType=out_of_stock");

    expect(await screen.findByText("Ciment")).toBeInTheDocument();
    await waitFor(() =>
      expect(mocks.getFiltered).toHaveBeenCalledWith({
        page: 1,
        pageSize: 20,
        filters: { stockType: "out_of_stock" },
      }),
    );
    expect(screen.getByText("Rupture de stock")).toBeInTheDocument();
    expect(screen.getByText(/Liste filtrée/)).toBeInTheDocument();
    expect(mocks.getFiltered).toHaveBeenCalledTimes(1);
  });

  it("renders without crashing when filter state is partially defined", async () => {
    useProductStore.setState({
      currentStockFilter: undefined as unknown as string,
      minimumStockFilter: undefined as unknown as string,
      averagePriceFilter: undefined as unknown as string,
      unitFilter: undefined as unknown as string,
      warehouseFilter: undefined as unknown as string,
      categoryFilter: undefined as unknown as string,
      searchQuery: undefined as unknown as string,
    });

    renderPage();

    expect(await screen.findByText("Ciment")).toBeInTheDocument();
    expect(
      screen.queryByText(/Liste filtrée/),
    ).not.toBeInTheDocument();
  });

  it("shows the empty state when there are no products", async () => {
    mocks.getFiltered.mockResolvedValue(listResponse([]));

    renderPage();

    expect(
      await screen.findByText("Aucun produit trouvé"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Votre catalogue est vide. Ajoutez un produit pour commencer à gérer votre stock.",
      ),
    ).toBeInTheDocument();
  });

  it("shows a reset action in the empty state when filters are active", async () => {
    useProductStore.setState({ currentStockFilter: "5" });
    mocks.getFiltered.mockResolvedValue(listResponse([]));

    renderPage();

    expect(
      await screen.findByText("Aucun produit trouvé"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Aucun produit ne correspond à votre recherche ou à vos filtres actuels.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Réinitialiser les filtres/ }),
    ).toBeInTheDocument();
  });

  it("shows the API error banner when listing fails", async () => {
    mocks.getFiltered.mockRejectedValue(
      toAxiosError("Impossible de charger les produits"),
    );

    renderPage();

    expect(
      await screen.findByText("Impossible de charger les produits"),
    ).toBeInTheDocument();
    expect(screen.getByText("Erreur")).toBeInTheDocument();
  });

  it("navigates to the dedicated creation page from the add button", async () => {
    renderPage();
    await screen.findByText("Ciment");

    fireEvent.click(
      screen.getByRole("button", { name: /Ajouter un produit/ }),
    );

    expect(
      await screen.findByText("Page de création produit"),
    ).toBeInTheDocument();
  });

  it("opens the advanced filters modal", async () => {
    renderPage();
    await screen.findByText("Ciment");

    fireEvent.click(screen.getByRole("button", { name: /Filtres avancés/ }));

    expect(
      await screen.findByText("Filtres avancés modal"),
    ).toBeInTheDocument();
  });

  it("submits a name search on Enter and shows the filtered indicator", async () => {
    renderPage();
    await screen.findByText("Ciment");

    const search = screen.getByPlaceholderText(
      "Rechercher un produit par nom",
    );
    fireEvent.change(search, { target: { value: "ciment" } });
    fireEvent.keyDown(search, { key: "Enter" });

    await waitFor(() =>
      expect(mocks.getFiltered).toHaveBeenLastCalledWith({
        page: 1,
        pageSize: 20,
        filters: { name: "ciment" },
      }),
    );
    expect(await screen.findByText(/Liste filtrée/)).toBeInTheDocument();

    // The active search is shown as a removable filter chip
    expect(screen.getByText("Nom :")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Retirer le filtre Nom" }),
    );
    await waitFor(() =>
      expect(mocks.getFiltered).toHaveBeenLastCalledWith({
        page: 1,
        pageSize: 20,
        filters: undefined,
      }),
    );
    await waitFor(() =>
      expect(screen.queryByText(/Liste filtrée/)).not.toBeInTheDocument(),
    );
  });

  it("renders active advanced filters as removable chips with a counter", async () => {
    useProductStore.setState({
      currentStockFilter: "5",
      unitFilter: "1",
      unitFilterLabel: "Kg",
    });

    renderPage();
    await screen.findByText("Ciment");

    expect(
      screen.getByRole("button", { name: /Filtres avancés/ }),
    ).toHaveTextContent("2");
    expect(screen.getByText("Stock actuel :")).toBeInTheDocument();
    expect(screen.getByText("Unité :")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Retirer le filtre Unité" }),
    );

    await waitFor(() =>
      expect(useProductStore.getState().unitFilter).toBe(""),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Retirer le filtre Unité" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: /Filtres avancés/ }),
    ).toHaveTextContent("1");
  });

  it("links each product to its details and modify tabs", async () => {
    renderPage();
    await screen.findByText("Ciment");

    expect(screen.getByRole("link", { name: "Voir détails" })).toHaveAttribute(
      "href",
      "/product/1",
    );
    expect(screen.getByRole("link", { name: "Modifier" })).toHaveAttribute(
      "href",
      "/product/1?tab=modify",
    );
  });

  it("loads the next page from the pagination controls", async () => {
    mocks.getFiltered.mockResolvedValueOnce(
      listResponse([product], { total: 30, page: 1, lastPage: false }),
    );
    mocks.getFiltered.mockResolvedValueOnce(
      listResponse([secondProduct], { total: 30, page: 2, lastPage: true }),
    );

    renderPage();
    await screen.findByText("Ciment");

    fireEvent.click(screen.getByRole("button", { name: /Suivant/ }));

    expect(await screen.findByText("Sable")).toBeInTheDocument();
    expect(mocks.getFiltered).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );
  });

  it("deletes a product after confirmation", async () => {
    renderPage();
    await screen.findByText("Ciment");

    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Supprimer le produit"),
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Supprimer" }));

    await waitFor(() => expect(mocks.deleteProduct).toHaveBeenCalledWith(1));
    await waitFor(() =>
      expect(screen.queryByText("Ciment")).not.toBeInTheDocument(),
    );
    expect(mocks.toast).toHaveBeenCalledWith("Produit supprimé avec succès");
  });

  it("keeps the dialog open and shows the API error when deletion fails", async () => {
    mocks.deleteProduct.mockRejectedValue(
      toAxiosError("Suppression impossible"),
    );

    renderPage();
    await screen.findByText("Ciment");

    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Supprimer" }));

    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith("Suppression impossible"),
    );
    expect(screen.getByText("Ciment")).toBeInTheDocument();
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Suppression impossible")).toBeInTheDocument();
  });

  it("refreshes the list and stats from the refresh button", async () => {
    renderPage();
    await screen.findByText("Ciment");
    const listCalls = mocks.getFiltered.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: /Actualiser/ }));

    await waitFor(() =>
      expect(mocks.getFiltered.mock.calls.length).toBeGreaterThan(listCalls),
    );
    await waitFor(() => expect(mocks.getStats).toHaveBeenCalledTimes(2));
  });

  it("hides create and delete actions without the matching permissions", async () => {
    useAuthStore.setState({
      permissions: [
        { id: 1, name: PermissionName.ACCESS_PRODUCTS_PAGE },
        { id: 2, name: PermissionName.VIEW_PRODUCT },
      ],
    });

    renderPage();
    await screen.findByText("Ciment");

    expect(
      screen.queryByRole("button", { name: /Ajouter un produit/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Modifier" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Supprimer" }),
    ).not.toBeInTheDocument();
  });

  it("keeps a retry affordance visible when stats fail to load", async () => {
    mocks.getStats.mockRejectedValue(toAxiosError("Stats indisponibles"));

    renderPage();
    await screen.findByText("Ciment");

    expect(
      await screen.findByText("Erreur de chargement des statistiques"),
    ).toBeInTheDocument();
    expect(screen.getByText("Stats indisponibles")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Réessayer/ }),
    ).toBeInTheDocument();
  });

  it("refreshes the dashboard stats after a delete", async () => {
    renderPage();
    await screen.findByText("Ciment");
    expect(mocks.getStats).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Supprimer" }));

    await waitFor(() => expect(mocks.deleteProduct).toHaveBeenCalledWith(1));
    await waitFor(() => expect(mocks.getStats).toHaveBeenCalledTimes(2));
  });
});
