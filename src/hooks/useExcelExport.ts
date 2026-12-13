import { useState } from "react";
import type { AxiosResponse } from "axios";
import { toast } from "sonner";
import {
  getExcelExportErrorMessage,
  saveExcelResponse,
} from "@/lib/excel-download";

/**
 * Shared hook for triggering a backend Excel export, saving the downloaded
 * workbook, and surfacing loading/error state consistently across pages.
 */
export function useExcelExport(
  exporter: () => Promise<AxiosResponse<Blob>>,
  filenamePrefix: string,
  errorMessage: string,
) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExportExcel = async () => {
    if (isExporting) return;

    setIsExporting(true);
    try {
      const response = await exporter();
      saveExcelResponse(
        response,
        `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
      toast.success("Export Excel généré avec succès");
    } catch (err: unknown) {
      toast.error(await getExcelExportErrorMessage(err, errorMessage));
    } finally {
      setIsExporting(false);
    }
  };

  return { isExporting, handleExportExcel };
}
