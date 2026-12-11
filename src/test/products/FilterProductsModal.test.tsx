import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getFiltered: vi.fn(),
  getAllUnits: vi.fn(),
  getAllWarehouses: vi.fn(),
  getFilteredCategories: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/services/product.service", () => ({
  productClient: { getFiltered: mocks.getFiltered },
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

vi.mock("@/components/reusables/CustomSelect", () => ({
  CustomSelect: (props: { placeholder?: string }) => (
    <select aria-label={props.placeholder}>
      <option value="">{props.placeholder}</option>
    </select>
  ),
}));

import { FilterProductsModal } from "@/components/modals/articles/FilterProductsModal";
import { useProductStore } from "@/store/productStore";
import { useUnitStore } from "@/store/unitStore";
import { useWarehouseStore } from "@/store/warehouseStore";

const emptyResponse = {
  data: {
    message: "ok",
    data: {
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      lastPage: true,
    },
  },
};

function renderModal(onOpenChange = vi.fn()) {
  render(<FilterProductsModal open onOpenChange={onOpenChange} />);
  return { onOpenChange };
}

describe("FilterProductsModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useProductStore.getState().reset();
    useUnitStore.setState({ units: [] });
    useWarehouseStore.setState({ warehouses: [] });

    mocks.getAllUnits.mockResolvedValue({ message: "ok", data: [] });
    mocks.getAllWarehouses.mockResolvedValue({ message: "ok", data: [] });
    mocks.getFilteredCategories.mockResolvedValue({
      message: "ok",
      data: {
        items: [],
        total: 0,
        page: 1,
        pageSize: 50,
        lastPage: true,
      },
    });
    mocks.getFiltered.mockResolvedValue(emptyResponse);
  });

  it("applies the stock filter and closes the modal", async () => {
    const { onOpenChange } = renderModal();

    fireEvent.change(
      screen.getByPlaceholderText("Filtrer par stock actuel"),
      { target: { value: "5" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Appliquer les filtres/ }),
    );

    await waitFor(() =>
      expect(mocks.getFiltered).toHaveBeenCalledWith({
        page: 1,
        pageSize: 20,
        filters: { stock: 5 },
      }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mocks.toast).toHaveBeenCalledWith(
      "Filtres appliqués avec succès",
    );
  });

  it("resets filters and reloads the unfiltered list", async () => {
    useProductStore.setState({ currentStockFilter: "5" });
    const { onOpenChange } = renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Réinitialiser/ }));

    await waitFor(() =>
      expect(mocks.getFiltered).toHaveBeenCalledWith({
        page: 1,
        pageSize: 20,
        filters: undefined,
      }),
    );
    expect(useProductStore.getState().currentStockFilter).toBe("");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows a filter error and keeps the modal open when the request fails", async () => {
    mocks.getFiltered.mockRejectedValue({
      isAxiosError: true,
      response: { data: { message: "Filtres indisponibles" } },
    });
    const { onOpenChange } = renderModal();

    fireEvent.click(
      screen.getByRole("button", { name: /Appliquer les filtres/ }),
    );

    expect(
      await screen.findByText("Filtres indisponibles"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Erreur d'application des filtres"),
    ).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(mocks.toast).not.toHaveBeenCalledWith(
      "Filtres appliqués avec succès",
    );
  });
});
