import { useCallback, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { productClient } from "@/services/product.service";
import type { Product } from "@/models/Product.model";
import type { IconSelectOption } from "@/components/reusables/CustomSelect";

const PAGE_SIZE = 50;

interface UseRemoteProductOptionsParams {
  /** Currently selected product id (kept visible even when absent from the fetched page). */
  selectedId?: number | null;
  /** Label used to display the selected product before/while fetching. */
  selectedLabel?: string | null;
  /** Extra selected products (used when several product rows share one list). */
  selectedOptions?: IconSelectOption[];
  /** Custom label builder (e.g. to append the current stock). Defaults to the product name. */
  getLabel?: (product: Product) => string;
  /** Called with every fetched page of products (e.g. to read their linked warehouses). */
  onProductsLoaded?: (products: Product[]) => void;
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (isAxiosError(err)) {
    if (err.response?.data?.message) {
      return err.response.data.message;
    }
    if (!err.response) {
      return "Une erreur réseau est survenue. Veuillez vérifier votre connexion et réessayer.";
    }
  }
  return err instanceof Error ? err.message : fallback;
}

/**
 * Product options for relationship selects.
 *
 * Every load goes straight to the API (page 1, optionally filtered by name);
 * no store/cache is consulted. Call `handleOpen` when the dropdown opens,
 * `handleSearch` (debounced by CustomSelect) while the user types, and
 * `loadMore` to append the next page of the active query.
 */
export function useRemoteProductOptions({
  selectedId = null,
  selectedLabel = null,
  selectedOptions,
  getLabel,
  onProductsLoaded,
}: UseRemoteProductOptionsParams = {}) {
  const keepOptions = selectedOptions ?? [];
  const selectedOption: IconSelectOption | null =
    selectedId !== null && selectedId !== undefined && selectedLabel
      ? { value: selectedId, label: selectedLabel }
      : null;

  const [options, setOptions] = useState<IconSelectOption[]>(
    selectedOption ? [selectedOption] : [],
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(false);
  const requestIdRef = useRef(0);
  const currentQueryRef = useRef("");

  // Keep selected options visible even when they are not part of the fetched page.
  useEffect(() => {
    if (keepOptions.length === 0) return;
    setOptions((prev) => {
      const existing = new Set(prev.map((option) => String(option.value)));
      const missing = keepOptions.filter(
        (option) => !existing.has(String(option.value)),
      );
      return missing.length > 0 ? [...missing, ...prev] : prev;
    });
  }, [keepOptions]);

  const loadOptions = useCallback(
    async (query = "", targetPage = 1) => {
      const isFirstPage = targetPage === 1;
      const requestId = ++requestIdRef.current;

      if (isFirstPage) {
        setIsLoading(true);
        currentQueryRef.current = query;
      } else {
        setIsLoadingMore(true);
      }
      setError(null);

      try {
        const response = await productClient.getFiltered({
          page: targetPage,
          pageSize: PAGE_SIZE,
          filters: query.trim() ? { name: query.trim() } : undefined,
        });

        // Ignore stale responses from a previous keystroke / reload.
        if (requestId !== requestIdRef.current) return;

        onProductsLoaded?.(response.data.data.items);

        const results: IconSelectOption[] = response.data.data.items.map(
          (product) => ({
            value: product.id,
            label: getLabel ? getLabel(product) : product.name,
          }),
        );

        if (isFirstPage) {
          setOptions((prev) => {
            const previousSelected =
              (selectedId !== null &&
              selectedId !== undefined &&
              selectedLabel
                ? { value: selectedId, label: selectedLabel }
                : undefined) ??
              prev.find((option) => String(option.value) === String(selectedId));

            const kept = keepOptions.filter(
              (option) =>
                !results.some(
                  (result) => String(result.value) === String(option.value),
                ),
            );

            return [
              ...kept,
              ...(previousSelected &&
              !kept.some(
                (option) =>
                  String(option.value) === String(previousSelected.value),
              ) &&
              !results.some(
                (option) =>
                  String(option.value) === String(previousSelected.value),
              )
                ? [previousSelected]
                : []),
              ...results,
            ];
          });
        } else {
          setOptions((prev) => {
            const existing = new Set(
              prev.map((option) => String(option.value)),
            );
            const appended = results.filter(
              (option) => !existing.has(String(option.value)),
            );
            return [...prev, ...appended];
          });
        }

        setPage(response.data.data.page);
        setLastPage(response.data.data.lastPage);
      } catch (err: unknown) {
        if (requestId !== requestIdRef.current) return;
        setError(
          extractErrorMessage(err, "Erreur lors du chargement des produits"),
        );
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [selectedId, selectedLabel, keepOptions, getLabel, onProductsLoaded],
  );

  const handleOpen = useCallback(() => {
    void loadOptions("", 1);
  }, [loadOptions]);

  const handleSearch = useCallback(
    (query: string) => loadOptions(query, 1),
    [loadOptions],
  );

  const loadMore = useCallback(() => {
    if (isLoading || isLoadingMore || lastPage) return;
    void loadOptions(currentQueryRef.current, page + 1);
  }, [isLoading, isLoadingMore, lastPage, page, loadOptions]);

  const reset = useCallback(() => {
    requestIdRef.current += 1;
    setIsLoading(false);
    setIsLoadingMore(false);
    setError(null);
    setPage(1);
    setLastPage(false);
    currentQueryRef.current = "";
    setOptions(keepOptions);
  }, [keepOptions]);

  return {
    options,
    isLoading,
    isLoadingMore,
    hasMore: !lastPage && !isLoading && options.length > 0,
    error,
    loadOptions,
    handleOpen,
    handleSearch,
    loadMore,
    reset,
  };
}
