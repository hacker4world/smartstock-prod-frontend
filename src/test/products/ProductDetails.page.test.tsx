import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getById: vi.fn(),
  update: vi.fn(),
  findFilteredImports: vi.fn(),
  findFilteredExports: vi.fn(),
  findFilteredRequests: vi.fn(),
  findFilteredReturns: vi.fn(),
  fetchProductCalendarMonth: vi.fn(),
  getAllUnits: vi.fn(),
  getAllWarehouses: vi.fn(),
  getAllTva: vi.fn(),
  getFilteredCategories: vi.fn(),
  toast: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/services/product.service", () => ({
  productClient: {
    getById: mocks.getById,
    update: mocks.update,
  },
}));
vi.mock("@/services/import-export.service", () => ({
  findFilteredImports: mocks.findFilteredImports,
}));
vi.mock("@/services/export.service", () => ({
  findFilteredExports: mocks.findFilteredExports,
}));
vi.mock("@/services/request.service", () => ({
  findFilteredRequests: mocks.findFilteredRequests,
}));
vi.mock("@/services/return.service", () => ({
  findFilteredReturns: mocks.findFilteredReturns,
}));
vi.mock("@/services/calendar.service", () => ({
  fetchProductCalendarMonth: mocks.fetchProductCalendarMonth,
}));
vi.mock("@/services/unit.service", () => ({
  getAllUnits: mocks.getAllUnits,
}));
vi.mock("@/services/warehouse.service", () => ({
  getAllWarehouses: mocks.getAllWarehouses,
}));
vi.mock("@/services/tva.service", () => ({
  getAllTva: mocks.getAllTva,
}));
vi.mock("@/services/category.service", () => ({
  getFilteredCategories: mocks.getFilteredCategories,
}));
vi.mock("sonner", () => ({
  toast: Object.assign(mocks.toast, { error: mocks.toastError }),
}));

vi.mock("@/components/layout/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@/components/reusables/CustomSelect", () => ({
  CustomSelect: (props: {
    options: { value: string | number; label: string }[];
    value?: string | number;
    onValueChange?: (value: string | number) => void;
    onOpen?: () => void;
    placeholder?: string;
    disabled?: boolean;
  }) => (
    <select
      aria-label={props.placeholder}
      value={props.value ?? ""}
      disabled={props.disabled}
      onChange={(event) => props.onValueChange?.(event.target.value)}
      onFocus={() => props.onOpen?.()}
    >
      <option value="">{props.placeholder}</option>
      {props.options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));

import { ProductDetails } from "@/pages/ProductDetails";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuthStore } from "@/store/authStore";
import { useProductStore } from "@/store/productStore";
import { useUnitStore } from "@/store/unitStore";
import { useWarehouseStore } from "@/store/warehouseStore";
import { PermissionName } from "@/models/permissions.enum";

const product = {
  id: 1,
  name: "Ciment",
  stock: 42,
  minimumStock: 10,
  averagePrice: 12.5,
  unit: { id: 1, name: "Kg" },
  warehouseStocks: [
    {
      productId: 1,
      warehouseId: 2,
      stock: 42,
      warehouse: { id: 2, name: "Dépôt A" },
    },
  ],
  category: { id: 3, name: "Matériaux" },
  tva: { id: 5, amount: 19 },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  suppliers: [],
};

const productResponse = {
  data: { message: "ok", data: product },
};

const emptyList = { data: { items: [], total: 0 } };

const renderPage = (id = "1", search = "") =>
  render(
    <TooltipProvider>
      <MemoryRouter initialEntries={[`/product/${id}${search}`]}>
        <Routes>
          <Route path="/product/:id" element={<ProductDetails />} />
        </Routes>
      </MemoryRouter>
    </TooltipProvider>,
  );

async function openModifyTab() {
  const tab = screen.getByRole("tab", { name: /Modifier/ });
  fireEvent.mouseDown(tab, { button: 0 });
  fireEvent.click(tab);
  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "Informations générales" }),
    ).toBeInTheDocument(),
  );
}

describe("ProductDetails page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProductStore.getState().reset();
    useUnitStore.setState({ units: [] });
    useWarehouseStore.setState({ warehouses: [] });
    useAuthStore.setState({
      permissions: [
        { id: 1, name: PermissionName.VIEW_PRODUCT },
        { id: 2, name: PermissionName.UPDATE_PRODUCT },
      ],
    });

    mocks.getById.mockResolvedValue(productResponse);
    mocks.update.mockResolvedValue(productResponse);
    mocks.findFilteredImports.mockResolvedValue(emptyList);
    mocks.findFilteredExports.mockResolvedValue(emptyList);
    mocks.findFilteredRequests.mockResolvedValue(emptyList);
    mocks.findFilteredReturns.mockResolvedValue(emptyList);
    mocks.fetchProductCalendarMonth.mockResolvedValue({
      data: { imports: [], exports: [], events: [] },
    });
    mocks.getAllUnits.mockResolvedValue({
      message: "ok",
      data: [{ id: 1, name: "Kg" }],
    });
    mocks.getAllWarehouses.mockResolvedValue({
      message: "ok",
      data: [
        { id: 2, name: "Dépôt A" },
        { id: 4, name: "Dépôt B" },
      ],
    });
    mocks.getAllTva.mockResolvedValue({
      message: "ok",
      data: [{ id: 5, amount: 19 }],
    });
    mocks.getFilteredCategories.mockResolvedValue({
      message: "ok",
      data: {
        items: [
          {
            id: 3,
            name: "Matériaux",
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        total: 1,
        page: 1,
        pageSize: 50,
        lastPage: true,
      },
    });
  });

  it("shows a loading state while the product is fetched", async () => {
    mocks.getById.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(
      await screen.findByText("Chargement du produit..."),
    ).toBeInTheDocument();
  });

  it("renders the product, its information and loads its relationship rows", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Ciment" }),
    ).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /Informations/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Modifier/ })).toBeInTheDocument();
    await waitFor(() =>
      expect(mocks.findFilteredImports).toHaveBeenCalledWith({
        page: 1,
        pageSize: 10,
        filters: { productId: 1, confirmed: true },
      }),
    );
  });

  it("shows a not-found state with the API message", async () => {
    mocks.getById.mockRejectedValue(new Error("Produit supprimé"));

    renderPage();

    expect(
      await screen.findByText("Produit introuvable"),
    ).toBeInTheDocument();
    expect(screen.getByText("Produit supprimé")).toBeInTheDocument();
    expect(mocks.toastError).toHaveBeenCalledWith(
      "Impossible de charger le produit",
      expect.objectContaining({ description: "Produit supprimé" }),
    );
  });

  it("displays all vital product data in the informations tab", async () => {
    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });

    expect(
      screen.getByRole("heading", { name: "Données vitales du produit" }),
    ).toBeInTheDocument();

    // Stat cards for relationships
    expect(screen.getAllByText("Entrées").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sorties").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Demandes").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Retours").length).toBeGreaterThan(0);

    // Vital data
    expect(screen.getAllByText("42 Kg").length).toBeGreaterThan(0);
    expect(screen.getAllByText("10 Kg").length).toBeGreaterThan(0);
    expect(screen.getAllByText("12,50 DT").length).toBeGreaterThan(0);
    expect(screen.getAllByText("19 %").length).toBeGreaterThan(0);
    expect(screen.getByText("Matériaux")).toBeInTheDocument();
    expect(screen.getByText("Kg")).toBeInTheDocument();
    expect(screen.getByText("Dépôt A")).toBeInTheDocument();
    expect(
      screen.getByText("Aucun fournisseur associé à ce produit."),
    ).toBeInTheDocument();
  });

  it("switches between relationship tabs in the informations tab", async () => {
    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });

    expect(
      await screen.findByText("Aucune entrée trouvée pour ce produit."),
    ).toBeInTheDocument();

    const sortiesTab = screen.getByRole("tab", { name: /Sorties/ });
    fireEvent.mouseDown(sortiesTab, { button: 0 });
    fireEvent.click(sortiesTab);

    expect(
      await screen.findByText("Aucune sortie trouvée pour ce produit."),
    ).toBeInTheDocument();

    const demandesTab = screen.getByRole("tab", { name: /Demandes/ });
    fireEvent.mouseDown(demandesTab, { button: 0 });
    fireEvent.click(demandesTab);

    expect(
      await screen.findByText("Aucune demande trouvée pour ce produit."),
    ).toBeInTheDocument();

    const retoursTab = screen.getByRole("tab", { name: /Retours/ });
    fireEvent.mouseDown(retoursTab, { button: 0 });
    fireEvent.click(retoursTab);

    expect(
      await screen.findByText("Aucun retour trouvé pour ce produit."),
    ).toBeInTheDocument();
  });

  it("opens the modify tab directly from a deep link", async () => {
    renderPage("1", "?tab=modify");

    expect(
      await screen.findByRole("heading", { name: "Informations générales" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Enregistrer les modifications/ }),
    ).toBeInTheDocument();
  });

  it("prefills the modify form with the product data", async () => {
    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });
    await openModifyTab();

    expect(screen.getByPlaceholderText("Entrez le nom du produit")).toHaveValue(
      "Ciment",
    );
    expect(screen.getByPlaceholderText("0")).toHaveValue(10);
    expect(
      await screen.findByLabelText("Sélectionner une unité"),
    ).toHaveValue("1");
    expect(
      await screen.findByLabelText("Sélectionner une TVA"),
    ).toHaveValue("5");
    expect(
      await screen.findByLabelText("Sélectionner une catégorie"),
    ).toHaveValue("3");
    expect(
      await screen.findByRole("checkbox", { name: "Dépôt A" }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Dépôt B" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("button", { name: /Enregistrer les modifications/ }),
    ).toBeInTheDocument();
  });

  it("updates a product from the modify tab", async () => {
    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });
    await openModifyTab();

    fireEvent.change(screen.getByPlaceholderText("Entrez le nom du produit"), {
      target: { value: "Ciment gris" },
    });

    expect(
      await screen.findByRole("checkbox", { name: "Dépôt A" }),
    ).toBeChecked();
    fireEvent.click(
      await screen.findByRole("checkbox", { name: "Dépôt B" }),
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Enregistrer les modifications/ }),
    );

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(1, {
        name: "Ciment gris",
        minimumStock: 10,
        unitId: 1,
        warehouseIds: [2, 4],
        categoryId: 3,
        tvaId: 5,
      }),
    );
    expect(mocks.toast).toHaveBeenCalledWith("Produit modifié avec succès");
    await waitFor(() => expect(mocks.getById).toHaveBeenCalledTimes(2));
  });

  it("shows an update error banner on failure and keeps the form available", async () => {
    mocks.update.mockRejectedValue({
      isAxiosError: true,
      response: { data: { message: "Ce nom existe déjà" } },
    });

    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });
    await openModifyTab();

    fireEvent.change(screen.getByPlaceholderText("Entrez le nom du produit"), {
      target: { value: "Ciment gris" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Enregistrer les modifications/ }),
    );

    expect(
      await screen.findByText("Erreur de modification du produit"),
    ).toBeInTheDocument();
    expect(screen.getByText("Ce nom existe déjà")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Enregistrer les modifications/ }),
    ).toBeInTheDocument();
  });

  it("makes the modify form read-only without the update permission", async () => {
    useAuthStore.setState({
      permissions: [{ id: 1, name: PermissionName.VIEW_PRODUCT }],
    });

    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });
    await openModifyTab();

    expect(screen.getByText("Mode lecture seule")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Entrez le nom du produit")).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: /Enregistrer les modifications/ }),
    ).not.toBeInTheDocument();
  });

  it("shows analytics fetch failures inline with a retry action", async () => {
    mocks.findFilteredImports.mockRejectedValue(
      new Error("Entrées indisponibles"),
    );

    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });

    expect(
      await screen.findByText("Erreur de chargement des entrées"),
    ).toBeInTheDocument();
    expect(screen.getByText("Entrées indisponibles")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Réessayer/ }),
    ).toBeInTheDocument();
  });

  it("stops loading and shows the 404 page for a non-numeric product id", async () => {
    renderPage("abc");

    expect(
      await screen.findByRole("heading", { name: "Page introuvable" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Chargement du produit..."),
    ).not.toBeInTheDocument();
  });

  it("shows the 404 page when the product does not exist", async () => {
    mocks.getById.mockRejectedValue({
      isAxiosError: true,
      response: { status: 404, data: { message: "Produit introuvable" } },
      message: "Request failed with status code 404",
    });

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Page introuvable" }),
    ).toBeInTheDocument();
  });
});
