import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createExportSchema } from "@/models/form-validations/export.schema";
import { ExportDetailsView } from "@/components/exports/ExportDetailsView";
import { ExportEntity, ExportType } from "@/models/export.model";

function makeBaseSchemaInput(exportType: ExportType) {
  return {
    date: "2026-12-21",
    exportType,
    shippingMethod: "Transporteur externe",
    fromWarehouseId: exportType === ExportType.TO_WAREHOUSE ? 1 : 0,
    warehouseId: exportType === ExportType.TO_WAREHOUSE ? 2 : 0,
    constructionSiteId: exportType === ExportType.TO_CONSTRUCTION_SITE ? 3 : 0,
    clientName: exportType === ExportType.EXTERNAL ? "Ali" : "",
    entrepriseName: exportType === ExportType.EXTERNAL ? "ACME" : "",
    entrepriseAddress: exportType === ExportType.EXTERNAL ? "Tunis" : "",
    matriculeFiscale: exportType === ExportType.EXTERNAL ? "123456" : "",
    withTransporter: false,
    transporterName: "",
    transporterMatricule: "",
    exportItems: [
      {
        productId: 10,
        exitedStock: "2",
        unitPrice: "50",
        warehouseStocks:
          exportType === ExportType.TO_WAREHOUSE
            ? []
            : [{ warehouseId: 1, exitedStock: "2" }],
      },
    ],
  };
}

function makeExportEntity(
  confirmed: boolean,
  shippingMethod?: string | null,
): ExportEntity {
  return {
    id: 55,
    date: "2026-12-21T00:00:00.000Z",
    observation: null,
    shippingMethod,
    confirmed,
    exportType: ExportType.TO_WAREHOUSE,
    fromWarehouse: { id: 1, name: "Dépôt A" } as ExportEntity["fromWarehouse"],
    warehouse: { id: 2, name: "Dépôt B" } as ExportEntity["warehouse"],
    constructionSite: null,
    entrepriseName: null,
    address: null,
    matriculeFiscale: null,
    clientName: null,
    withTransporter: false,
    transporterName: null,
    transporterMatricule: null,
    exportItems: [],
    account: null,
    createdAt: "2026-12-21T00:00:00.000Z",
    updatedAt: "2026-12-21T00:00:00.000Z",
    ficheExpedition: "",
  };
}

describe("export shippingMethod", () => {
  it.each([
    ExportType.TO_WAREHOUSE,
    ExportType.TO_CONSTRUCTION_SITE,
    ExportType.EXTERNAL,
  ])("requires shippingMethod for exportType=%s", (exportType) => {
    const valid = createExportSchema.safeParse(makeBaseSchemaInput(exportType));
    expect(valid.success).toBe(true);

    const missing = createExportSchema.safeParse({
      ...makeBaseSchemaInput(exportType),
      shippingMethod: "   ",
    });
    expect(missing.success).toBe(false);
    if (!missing.success) {
      expect(
        missing.error.issues.some(
          (issue) => issue.path.join(".") === "shippingMethod",
        ),
      ).toBe(true);
    }
  });

  it.each([false, true])(
    "displays shippingMethod in ExportDetailsView (confirmed=%s)",
    (confirmed) => {
      render(
        <ExportDetailsView
          exportData={makeExportEntity(confirmed, "Nos propres moyens")}
          breadcrumb="Sorties"
          backLabel="Retour"
          onBack={vi.fn()}
        />,
      );

      expect(screen.getByText("Méthode d'expédition")).toBeInTheDocument();
      expect(screen.getByText("Nos propres moyens")).toBeInTheDocument();
    },
  );

  it("displays fallback when shippingMethod is not set in ExportDetailsView", () => {
    render(
      <ExportDetailsView
        exportData={makeExportEntity(false, null)}
        breadcrumb="Sorties"
        backLabel="Retour"
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByText("Méthode d'expédition")).toBeInTheDocument();
    expect(screen.getByText("Non renseignée")).toBeInTheDocument();
  });
});
