import { useCallback, useMemo, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { listAccounts } from "@/services/account.service";
import type { Account, AccountFilters } from "@/models/Account.model";
import type { IconSelectOption } from "@/components/reusables/CustomSelect";

const PAGE_SIZE = 50;

export interface RemoteManagerSelection {
  id: number;
  label?: string;
}

interface UseRemoteManagerOptionsParams {
  /**
   * Currently selected managers. They are always kept in the returned options
   * (even when absent from the fetched page) so selects / multi-selects can
   * display them.
   */
  selected?: RemoteManagerSelection[];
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

function toOption(account: Account): IconSelectOption {
  return {
    value: account.id,
    label: `${account.firstname} ${account.lastname}`,
  };
}

/**
 * Manager (confirmed account) options for relationship selects.
 *
 * Every load goes straight to the API (page 1, optionally filtered by last
 * name); no store/cache is consulted. Call `handleOpen` when the dropdown
 * opens, `handleSearch` (debounced by the select) while the user types, and
 * `loadMore` to append the next page of the active query.
 */
export function useRemoteManagerOptions({
  selected = [],
}: UseRemoteManagerOptionsParams = {}) {
  const [fetchedOptions, setFetchedOptions] = useState<IconSelectOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(false);
  const requestIdRef = useRef(0);
  const currentQueryRef = useRef("");
  // Remembers labels of loaded accounts so selected managers stay displayable
  // even after another search replaces the fetched page.
  const labelCacheRef = useRef<Map<number, string>>(new Map());

  const options = useMemo(() => {
    const result = [...fetchedOptions];
    const existingKeys = new Set(result.map((option) => String(option.value)));
    const missingSelected: IconSelectOption[] = [];

    for (const entry of selected) {
      const key = String(entry.id);
      if (existingKeys.has(key)) continue;

      const label =
        entry.label ??
        labelCacheRef.current.get(entry.id) ??
        `Compte #${entry.id}`;
      missingSelected.push({ value: entry.id, label });
      existingKeys.add(key);
    }

    return [...missingSelected, ...result];
  }, [fetchedOptions, selected]);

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
        const filters: AccountFilters = { confirmed: true };
        if (query.trim()) {
          filters.lastname = query.trim();
        }

        const response = await listAccounts({
          page: targetPage,
          pageSize: PAGE_SIZE,
          filters,
        });

        // Ignore stale responses from a previous keystroke / reload.
        if (requestId !== requestIdRef.current) return;

        const results: IconSelectOption[] = response.data.items.map(toOption);
        for (const option of results) {
          const numericId = Number(option.value);
          if (!Number.isNaN(numericId)) {
            labelCacheRef.current.set(numericId, option.label);
          }
        }

        if (isFirstPage) {
          setFetchedOptions(results);
        } else {
          setFetchedOptions((prev) => {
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
        setLastPage(
          response.data.page * response.data.pageSize >= response.data.total,
        );
      } catch (err: unknown) {
        if (requestId !== requestIdRef.current) return;
        setError(
          extractErrorMessage(err, "Erreur lors du chargement des responsables"),
        );
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [],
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
    setFetchedOptions([]);
  }, []);

  return {
    options,
    isLoading,
    isLoadingMore,
    hasMore: !lastPage && !isLoading && fetchedOptions.length > 0,
    error,
    loadOptions,
    handleOpen,
    handleSearch,
    loadMore,
    reset,
  };
}
