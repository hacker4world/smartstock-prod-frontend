import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  getAllUnits: vi.fn(),
  getAllWarehouses: vi.fn(),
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
vi.mock("@/services/category.service", () => ({
  getFilteredCategories: mocks.getFilteredCategories,
}));
vi.mock("sonner", () => ({ toast: mocks.toast }));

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

import { CreateProductModal } from "@/components/modals/articles/CreateProductModal";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useProductStore } from "@/store/productStore";
import { useProductOptionsStore } from "@/store/productOptionsStore";
import { useUnitStore } from "@/store/unitStore";
import { useWarehouseStore } from "@/store/warehouseStore";

const createdProduct = {
  id: 10,
  name: "Ciment",
  stock: 0,
  minimumStock: 5,
  averagePrice: 0,
  unit: null,
  warehouse: null,
  category: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  suppliers: [],
};

async function renderModal() {
  const onOpenChange = vi.fn();
  render(
    <TooltipProvider>
      <CreateProductModal open onOpenChange={onOpenChange} />
    </TooltipProvider>,
  );
  await waitFor(() =>
    expect(mocks.getAllUnits).toHaveBeenCalledTimes(1),
  );
  await waitFor(() =>
    expect(screen.getByRole("option", { name: "Kg" })).toBeInTheDocument(),
  );
  return { onOpenChange };
}

function getSelects() {
  return screen.getAllByRole("combobox");
}

async function fillValidForm() {
  fireEvent.change(screen.getByPlaceholderText("Entrez le nom du produit"), {
    target: { value: "Ciment" },
  });
  fireEvent.change(screen.getByPlaceholderText("0"), {
    target: { value: "5" },
  });

  const [unitSelect, categorySelect, warehouseSelect] = getSelects();
  fireEvent.change(unitSelect, { target: { value: "1" } });

  fireEvent.focus(categorySelect);
  await waitFor(() =>
    expect(screen.getByRole("option", { name: "Cat A" })).toBeInTheDocument(),
  );
  fireEvent.change(categorySelect, { target: { value: "3" } });

  fireEvent.change(warehouseSelect, { target: { value: "2" } });
}

function submit() {
  fireEvent.click(
    screen.getByRole("button", { name: /Ajouter le produit/ }),
  );
}

describe("CreateProductModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProductStore.getState().reset();
    useProductOptionsStore.getState().reset();
    useUnitStore.setState({ units: [] });
    useWarehouseStore.setState({ warehouses: [] });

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
    await renderModal();

    submit();

    await waitFor(() =>
      expect(screen.getByText("Le nom est requis")).toBeInTheDocument(),
    );
    expect(screen.getByText("Le stock minimum est requis")).toBeInTheDocument();
    expect(screen.getByText("Le dépôt est requis")).toBeInTheDocument();
    expect(screen.getByText("L'unité est requise")).toBeInTheDocument();
    expect(screen.getByText("La catégorie est requise")).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("creates a product, updates the stores and closes the modal", async () => {
    const { onOpenChange } = await renderModal();
    await fillValidForm();

    submit();

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    expect(mocks.create).toHaveBeenCalledWith({
      name: "Ciment",
      minimumStock: 5,
      unitId: 1,
      warehouseId: 2,
      categoryId: 3,
    });
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));

    const state = useProductStore.getState();
    expect(state.articles[0]).toMatchObject({ id: 10, name: "Ciment" });
    expect(state.total).toBe(1);
    expect(useProductOptionsStore.getState().productOptions).toEqual([
      { id: 10, name: "Ciment" },
    ]);
    expect(mocks.toast).toHaveBeenCalledWith("Produit ajouté avec succès");
  });

  it("disables the form and shows a spinner while creating", async () => {
    await renderModal();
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

  it("shows the API error banner and keeps the modal open when creation fails", async () => {
    const { onOpenChange } = await renderModal();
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
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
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

    render(
      <TooltipProvider>
        <CreateProductModal open onOpenChange={vi.fn()} />
      </TooltipProvider>,
    );

    await waitFor(() =>
      expect(screen.getByText("Unités indisponibles")).toBeInTheDocument(),
    );
    expect(screen.getByText("Dépôts indisponibles")).toBeInTheDocument();
  });
});
