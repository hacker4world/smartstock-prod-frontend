import { useCallback, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { getFilteredConstructionSites } from "@/services/construction-site.service";
import type { ConstructionSite } from "@/models/ConstructionSite.model";
import type { IconSelectOption } from "@/components/reusables/CustomSelect";

const PAGE_SIZE = 50;

interface UseRemoteSiteOptionsParams {
  /** Currently selected construction site id (kept visible even when absent from the fetched page). */
  selectedId?: number | null;
  /** Label used to display the selected construction site before/while fetching. */
  selectedLabel?: string | null;
  /** Exclude completed construction sites from fetched options. */
  excludeCompleted?: boolean;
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

/** Construction sites are displayed as "name (address)" throughout the app. */
export function toSiteOption(site: ConstructionSite): IconSelectOption {
  return {
    value: site.id,
    label: `${site.name} (${site.address})`,
  };
}

/**
 * Construction site options for relationship selects.
 *
 * Every load goes straight to the API (page 1, optionally filtered by name);
 * no store/cache is consulted. Call `handleOpen` when the dropdown opens,
 * `handleSearch` (debounced by CustomSelect) while the user types, and
 * `loadMore` to append the next page of the active query.
 */
export function useRemoteSiteOptions({
  selectedId = null,
  selectedLabel = null,
  excludeCompleted = false,
}: UseRemoteSiteOptionsParams = {}) {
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

  // Keep the selected option visible even if it is not part of the fetched page.
  useEffect(() => {
    if (selectedId === null || selectedId === undefined || !selectedLabel) {
      return;
    }
    setOptions((prev) =>
      prev.some((option) => String(option.value) === String(selectedId))
        ? prev
        : [{ value: selectedId, label: selectedLabel }, ...prev],
    );
  }, [selectedId, selectedLabel]);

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
        const response = await getFilteredConstructionSites({
          page: targetPage,
          pageSize: PAGE_SIZE,
          filters: query.trim() ? { name: query.trim() } : undefined,
        });

        // Ignore stale responses from a previous keystroke / reload.
        if (requestId !== requestIdRef.current) return;

        const items = excludeCompleted
          ? response.data.items.filter((site) => site.status !== "completed")
          : response.data.items;
        const results: IconSelectOption[] = items.map(toSiteOption);

        if (isFirstPage) {
          setOptions((prev) => {
            const previousSelected =
              (selectedId !== null &&
              selectedId !== undefined &&
              selectedLabel
                ? { value: selectedId, label: selectedLabel }
                : undefined) ??
              prev.find((option) => String(option.value) === String(selectedId));

            if (
              previousSelected &&
              !results.some(
                (option) =>
                  String(option.value) === String(previousSelected.value),
              )
            ) {
              return [previousSelected, ...results];
            }
            return results;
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

        setPage(response.data.page);
        setLastPage(response.data.lastPage);
      } catch (err: unknown) {
        if (requestId !== requestIdRef.current) return;
        setError(
          extractErrorMessage(err, "Erreur lors du chargement des chantiers"),
        );
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [selectedId, selectedLabel, excludeCompleted],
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
    setOptions(
      selectedId !== null && selectedId !== undefined && selectedLabel
        ? [{ value: selectedId, label: selectedLabel }]
        : [],
    );
  }, [selectedId, selectedLabel]);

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
