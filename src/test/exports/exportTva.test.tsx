import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import {
  computeExportLineTotals,
  ExportEntity,
  ExportType,
  getProductTvaRate,
} from "@/models/export.model";
import { ExportDetailsView } from "@/components/exports/ExportDetailsView";
import { CreateExportPage } from "@/pages/exports/CreateExportPage";

const mockUseCreateExport = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/pending-exports/useCreateExport", () => ({
  useCreateExport: mockUseCreateExport,
}));

vi.mock("@/components/layout/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@/components/reusables/CustomSelect", () => ({
  CustomSelect: (props: { placeholder?: string }) => (
    <div data-testid="custom-select">{props.placeholder}</div>
  ),
}));

function makeExportEntity(confirmed: boolean): ExportEntity {
  return {
    id: 42,
    date: "2026-12-20T00:00:00.000Z",
    observation: null,
    confirmed,
    exportType: ExportType.EXTERNAL,
    fromWarehouse: null,
    warehouse: null,
    constructionSite: null,
    entrepriseName: "ACME",
    address: "Tunis",
    matriculeFiscale: "123456",
    clientName: "Ali",
    withTransporter: false,
    transporterName: null,
    transporterMatricule: null,
    account: null,
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:00:00.000Z",
    ficheExpedition: "",
    exportItems: [
      {
        id: 1,
        exitedStock: 2,
        unitPrice: 100,
        createdAt: "2026-12-20T10:00:00.000Z",
        updatedAt: "2026-12-20T10:00:00.000Z",
        product: {
          id: 10,
          name: "Ciment",
          stock: 50,
          minimumStock: 5,
          averagePrice: 100,
          unit: null,
          warehouseStocks: [],
          category: null,
          tva: { id: 1, amount: 19 },
          createdAt: "2026-12-20T10:00:00.000Z",
          updatedAt: "2026-12-20T10:00:00.000Z",
          suppliers: [],
        },
      },
      {
        id: 2,
        exitedStock: 1,
        unitPrice: 100,
        createdAt: "2026-12-20T10:00:00.000Z",
        updatedAt: "2026-12-20T10:00:00.000Z",
        product: {
          id: 11,
          name: "Sable",
          stock: 30,
          minimumStock: 5,
          averagePrice: 100,
          unit: null,
          warehouseStocks: [],
          category: null,
          tva: { id: 2, amount: 7 },
          createdAt: "2026-12-20T10:00:00.000Z",
          updatedAt: "2026-12-20T10:00:00.000Z",
          suppliers: [],
        },
      },
    ],
  };
}

describe("export TVA calculations", () => {
  it("extracts TVA rate safely and computes HT and TTC line totals", () => {
    expect(getProductTvaRate({ tva: { id: 1, amount: 19 } })).toBe(19);
    expect(getProductTvaRate({ tva: null })).toBe(0);
    expect(getProductTvaRate(undefined)).toBe(0);

    expect(computeExportLineTotals(2, 100, 19)).toEqual({
      totalWithoutTva: 200,
      totalWithTva: 238,
    });
    expect(computeExportLineTotals(3, 50, 0)).toEqual({
      totalWithoutTva: 150,
      totalWithTva: 150,
    });
  });

  it.each([false, true])(
    "displays HT and TTC totals in ExportDetailsView (confirmed=%s)",
    (confirmed) => {
      const exportData = makeExportEntity(confirmed);
      render(
        <ExportDetailsView
          exportData={exportData}
          breadcrumb="Sorties"
          backLabel="Retour"
          onBack={vi.fn()}
        />,
      );

      // Overview shows global TTC (2*100*1.19 + 1*100*1.07 = 238 + 107 = 345)
      // and HT hint (300,00 DT).
      expect(screen.getByText("Montant total (TTC)")).toBeInTheDocument();
      expect(screen.getByText("345,00 DT")).toBeInTheDocument();
      expect(screen.getByText("Sans TVA : 300,00 DT")).toBeInTheDocument();

      // Switch to Produits tab and verify per-product HT/TTC and summary totals.
      const produitsTab = screen.getByRole("tab", { name: /Produits/i });
      fireEvent.mouseDown(produitsTab, { button: 0 });
      fireEvent.click(produitsTab);
      expect(screen.getAllByText("200,00 DT").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("238,00 DT").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("100,00 DT").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("107,00 DT").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("300,00 DT")).toBeInTheDocument();
      expect(screen.getByText("345,00 DT")).toBeInTheDocument();
    },
  );

  it("displays per-product HT/TTC and global TTC in CreateExportPage", () => {
    function TestWrapper() {
      const form = useForm({
        defaultValues: {
          date: "2026-12-20",
          exportType: "external",
          entrepriseName: "ACME",
          clientName: "",
          entrepriseAddress: "",
          matriculeFiscale: "",
          withTransporter: false,
          transporterName: "",
          transporterMatricule: "",
          observation: "",
          fromWarehouseId: 0,
          warehouseId: 0,
          constructionSiteId: 0,
          exportItems: [],
        },
      });

      mockUseCreateExport.mockReturnValue({
        form,
        selectedExportType: "external",
        isInternalType: false,
        warehouseOptions: [],
        loadingWarehouses: false,
        warehousesError: null,
        handleWarehouseSearch: vi.fn(),
        siteOptions: [],
        loadingSites: false,
        sitesError: null,
        hasMoreSites: false,
        loadingMoreSites: false,
        handleSiteOpen: vi.fn(),
        handleSiteSearch: vi.fn(),
        handleSiteLoadMore: vi.fn(),
        productsById: {
          10: {
            id: 10,
            name: "Ciment",
            stock: 50,
            minimumStock: 5,
            averagePrice: 100,
            unit: null,
            warehouseStocks: [],
            category: null,
            tva: { id: 1, amount: 19 },
            createdAt: "",
            updatedAt: "",
            suppliers: [],
          },
          11: {
            id: 11,
            name: "Sable",
            stock: 30,
            minimumStock: 5,
            averagePrice: 100,
            unit: null,
            warehouseStocks: [],
            category: null,
            tva: { id: 2, amount: 7 },
            createdAt: "",
            updatedAt: "",
            suppliers: [],
          },
        },
        productOptions: [],
        loadingProducts: false,
        productsError: null,
        hasMoreProducts: false,
        loadingMoreProducts: false,
        handleProductOpen: vi.fn(),
        handleProductSearch: vi.fn(),
        handleProductLoadMore: vi.fn(),
        exportItems: [
          {
            productId: 10,
            exitedStock: "2",
            unitPrice: "100",
            warehouseStocks: [],
          },
          {
            productId: 11,
            exitedStock: "1",
            unitPrice: "100",
            warehouseStocks: [],
          },
        ],
        addItem: vi.fn(),
        removeItem: vi.fn(),
        updateItem: vi.fn(),
        updateWarehouseStock: vi.fn(),
        isLoading: false,
        error: null,
        onSubmit: vi.fn(),
        reset: vi.fn(),
        productsValidationErrors: [],
        isExternalType: true,
        withTransporter: false,
      });

      return (
        <MemoryRouter>
          <CreateExportPage />
        </MemoryRouter>
      );
    }

    render(<TestWrapper />);

    // Line 1: 200,00 DT HT / 238,00 DT TTC (19%)
    expect(screen.getByText("200,00 DT")).toBeInTheDocument();
    expect(screen.getByText("238,00 DT")).toBeInTheDocument();
    expect(screen.getByText("Total avec TVA (19%)")).toBeInTheDocument();

    // Line 2: 100,00 DT HT / 107,00 DT TTC (7%)
    expect(screen.getByText("100,00 DT")).toBeInTheDocument();
    expect(screen.getByText("107,00 DT")).toBeInTheDocument();
    expect(screen.getByText("Total avec TVA (7%)")).toBeInTheDocument();

    // Global totals in summary sidebar: 300,00 DT HT and 345,00 DT TTC
    expect(screen.getByText("300,00 DT")).toBeInTheDocument();
    expect(screen.getByText("345,00 DT")).toBeInTheDocument();
  });
});
