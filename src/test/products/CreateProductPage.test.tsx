import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  getAllUnits: vi.fn(),
  getAllWarehouses: vi.fn(),
  getAllTva: vi.fn(),
  getFilteredCategories: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/services/product.service", () => ({
  productClient: { create: mocks.create },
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
vi.mock("sonner", () => ({ toast: mocks.toast }));

vi.mock("@/components/layout/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

// Replace the popover-based select with a native select so the form flow can be
// exercised without pointer-event and portal quirks in jsdom.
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

import { CreateProductPage } from "@/pages/CreateProductPage";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useProductStore } from "@/store/productStore";
import { useUnitStore } from "@/store/unitStore";
import { useWarehouseStore } from "@/store/warehouseStore";

const createdProduct = {
  id: 10,
  name: "Ciment",
  stock: 0,
  minimumStock: 5,
  averagePrice: 0,
  unit: null,
  warehouseStocks: [
    {
      productId: 10,
      warehouseId: 2,
      stock: 0,
      warehouse: { id: 2, name: "Dépôt A" },
    },
  ],
  category: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  suppliers: [],
};

function renderPage() {
  render(
    <TooltipProvider>
      <MemoryRouter initialEntries={["/products/create"]}>
        <Routes>
          <Route path="/products/create" element={<CreateProductPage />} />
          <Route path="/products" element={<div>Liste des produits</div>} />
        </Routes>
      </MemoryRouter>
    </TooltipProvider>,
  );
}

async function waitForReady() {
  await waitFor(() => expect(mocks.getAllUnits).toHaveBeenCalledTimes(1));
  await waitFor(() =>
    expect(screen.getByRole("option", { name: "Kg" })).toBeInTheDocument(),
  );
  await waitFor(() =>
    expect(
      screen.getByRole("checkbox", { name: "Dépôt A" }),
    ).toBeInTheDocument(),
  );
  await waitFor(() =>
    expect(screen.getByRole("option", { name: "19 %" })).toBeInTheDocument(),
  );
}

async function fillValidForm() {
  fireEvent.change(screen.getByPlaceholderText("Entrez le nom du produit"), {
    target: { value: "Ciment" },
  });
  fireEvent.change(screen.getByPlaceholderText("0"), {
    target: { value: "5" },
  });

  const unitSelect = screen.getByLabelText("Sélectionner une unité");
  const categorySelect = screen.getByLabelText("Sélectionner une catégorie");
  const tvaSelect = screen.getByLabelText("Sélectionner une TVA");
  fireEvent.change(unitSelect, { target: { value: "1" } });
  fireEvent.change(tvaSelect, { target: { value: "7" } });

  fireEvent.focus(categorySelect);
  await waitFor(() =>
    expect(screen.getByRole("option", { name: "Cat A" })).toBeInTheDocument(),
  );
  fireEvent.change(categorySelect, { target: { value: "3" } });

  fireEvent.click(screen.getByRole("checkbox", { name: "Dépôt A" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Dépôt B" }));
}

function submit() {
  fireEvent.click(
    screen.getByRole("button", { name: /Ajouter le produit/ }),
  );
}

describe("CreateProductPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProductStore.getState().reset();
    useUnitStore.setState({ units: [] });
    useWarehouseStore.setState({ warehouses: [] });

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
      data: [{ id: 7, amount: 19 }],
    });
    mocks.getFilteredCategories.mockResolvedValue({
      message: "ok",
      data: {
        items: [
          {
            id: 3,
            name: "Cat A",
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
    mocks.create.mockResolvedValue({
      data: { message: "ok", data: createdProduct },
    });
  });

  it("validates required fields before calling the API", async () => {
    renderPage();
    await waitForReady();

    submit();

    await waitFor(() =>
      expect(screen.getByText("Le nom est requis")).toBeInTheDocument(),
    );
    expect(screen.getByText("Le stock minimum est requis")).toBeInTheDocument();
    expect(
      screen.getByText("Au moins un dépôt est requis"),
    ).toBeInTheDocument();
    expect(screen.getByText("L'unité est requise")).toBeInTheDocument();
    expect(screen.getByText("La catégorie est requise")).toBeInTheDocument();
    expect(screen.getByText("La TVA est requise")).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("creates a product with multiple warehouses, updates the store and navigates back", async () => {
    renderPage();
    await waitForReady();
    await fillValidForm();

    submit();

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    expect(mocks.create).toHaveBeenCalledWith({
      name: "Ciment",
      minimumStock: 5,
      unitId: 1,
      warehouseIds: [2, 4],
      categoryId: 3,
      tvaId: 7,
    });

    expect(await screen.findByText("Liste des produits")).toBeInTheDocument();

    const state = useProductStore.getState();
    expect(state.articles[0]).toMatchObject({
      id: 10,
      name: "Ciment",
      warehouses: [
        { warehouseId: 2, warehouseName: "Dépôt A", stock: 0 },
      ],
    });
    expect(state.total).toBe(1);
    expect(mocks.toast).toHaveBeenCalledWith("Produit ajouté avec succès");
  });

  it("disables the form and shows a spinner while creating", async () => {
    renderPage();
    await waitForReady();
    await fillValidForm();
    mocks.create.mockReturnValue(new Promise(() => {}));

    submit();

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /Ajouter le produit/ }),
      ).toBeDisabled(),
    );
    expect(screen.getByPlaceholderText("Entrez le nom du produit")).toBeDisabled();
  });

  it("shows the API error banner and stays on the page when creation fails", async () => {
    renderPage();
    await waitForReady();
    await fillValidForm();
    mocks.create.mockRejectedValue({
      isAxiosError: true,
      response: { data: { message: "Ce nom de produit existe déjà" } },
    });

    submit();

    await waitFor(() =>
      expect(
        screen.getByText("Ce nom de produit existe déjà"),
      ).toBeInTheDocument(),
    );
    expect(
      screen.getByText("Erreur de création du produit"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Liste des produits")).not.toBeInTheDocument();
  });

  it("navigates back to the products list on cancel", async () => {
    renderPage();
    await waitForReady();

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(await screen.findByText("Liste des produits")).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("shows inline errors when unit or warehouse options fail to load", async () => {
    mocks.getAllUnits.mockRejectedValue({
      isAxiosError: true,
      response: { data: { message: "Unités indisponibles" } },
    });
    mocks.getAllWarehouses.mockRejectedValue({
      isAxiosError: true,
      response: { data: { message: "Dépôts indisponibles" } },
    });

    renderPage();

    await waitFor(() =>
      expect(screen.getByText("Unités indisponibles")).toBeInTheDocument(),
    );
    expect(screen.getByText("Dépôts indisponibles")).toBeInTheDocument();
  });
});
