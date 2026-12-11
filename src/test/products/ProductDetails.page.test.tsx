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
  warehouse: { id: 2, name: "Dépôt A" },
  category: { id: 3, name: "Matériaux" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  suppliers: [],
};

const productResponse = {
  data: { message: "ok", data: product },
};

const emptyList = { data: { items: [], total: 0 } };

const renderPage = (id = "1") =>
  render(
    <TooltipProvider>
      <MemoryRouter initialEntries={[`/product/${id}`]}>
        <Routes>
          <Route path="/product/:id" element={<ProductDetails />} />
        </Routes>
      </MemoryRouter>
    </TooltipProvider>,
  );

async function openDetailsTab() {
  const tab = screen.getByRole("tab", { name: /Détails du produit/ });
  fireEvent.mouseDown(tab, { button: 0 });
  fireEvent.click(tab);
  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "Informations du produit" }),
    ).toBeInTheDocument(),
  );
}

async function enterEditMode() {
  const toggle = screen.getByRole("switch");
  fireEvent.click(toggle);
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: /Modifier le produit/ }),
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
      data: [{ id: 2, name: "Dépôt A" }],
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

  it("renders the product and loads its analytics rows", async () => {
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Ciment" }),
    ).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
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

  it("displays product details in read-only mode", async () => {
    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });

    await openDetailsTab();

    expect(screen.getByDisplayValue("Ciment")).toBeInTheDocument();
    expect(screen.getByDisplayValue("10")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Matériaux")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Kg")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Dépôt A")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Modifier le produit/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Aucun fournisseur associé à ce produit."),
    ).toBeInTheDocument();
  });

  it("updates a product from edit mode and leaves edit mode on success", async () => {
    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });
    await openDetailsTab();
    await enterEditMode();

    fireEvent.change(screen.getByPlaceholderText("Entrez le nom du produit"), {
      target: { value: "Ciment gris" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Modifier le produit/ }),
    );

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(1, {
        name: "Ciment gris",
        minimumStock: 10,
        unitId: 1,
        warehouseId: 2,
        categoryId: 3,
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: /Modifier le produit/ }),
      ).not.toBeInTheDocument(),
    );
    expect(mocks.toast).toHaveBeenCalledWith("Produit modifié avec succès");
    await waitFor(() => expect(mocks.getById).toHaveBeenCalledTimes(2));
  });

  it("shows an update error banner and keeps edit mode active", async () => {
    mocks.update.mockRejectedValue({
      isAxiosError: true,
      response: { data: { message: "Ce nom existe déjà" } },
    });

    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });
    await openDetailsTab();
    await enterEditMode();

    fireEvent.change(screen.getByPlaceholderText("Entrez le nom du produit"), {
      target: { value: "Ciment gris" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Modifier le produit/ }),
    );

    expect(
      await screen.findByText("Erreur de modification du produit"),
    ).toBeInTheDocument();
    expect(screen.getByText("Ce nom existe déjà")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Modifier le produit/ }),
    ).toBeInTheDocument();
  });

  it("hides edit mode without the update permission", async () => {
    useAuthStore.setState({
      permissions: [{ id: 1, name: PermissionName.VIEW_PRODUCT }],
    });

    renderPage();
    await screen.findByRole("heading", { name: "Ciment" });
    await openDetailsTab();

    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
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

  it("stops loading and shows an error for a non-numeric product id", async () => {
    renderPage("abc");

    expect(
      await screen.findByText("Produit introuvable"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Chargement du produit..."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Identifiant de produit invalide."),
    ).toBeInTheDocument();
  });
});
