import { useCallback, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { getAllFamilies } from "@/services/family.service";
import type { IconSelectOption } from "@/components/reusables/CustomSelect";

interface UseRemoteFamilyOptionsParams {
  /** Currently selected family id (kept visible even when absent from the fetched list). */
  selectedId?: number | null;
  /** Label used to display the selected family before/while fetching. */
  selectedLabel?: string | null;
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
 * Family options for relationship selects.
 *
 * Every open goes straight to the API (all families, never cached); the list is
 * then filtered locally while the user types. Call `handleOpen` when the
 * dropdown opens and `handleSearch` (debounced by CustomSelect) while typing.
 */
export function useRemoteFamilyOptions({
  selectedId = null,
  selectedLabel = null,
}: UseRemoteFamilyOptionsParams = {}) {
  const selectedOption: IconSelectOption | null =
    selectedId !== null && selectedId !== undefined && selectedLabel
      ? { value: selectedId, label: selectedLabel }
      : null;

  const [options, setOptions] = useState<IconSelectOption[]>(
    selectedOption ? [selectedOption] : [],
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allOptionsRef = useRef<IconSelectOption[]>(
    selectedOption ? [selectedOption] : [],
  );
  const requestIdRef = useRef(0);
  const currentQueryRef = useRef("");

  // Keep the selected option visible even if it is not part of the fetched list.
  useEffect(() => {
    if (selectedId === null || selectedId === undefined || !selectedLabel) {
      return;
    }
    const option = { value: selectedId, label: selectedLabel };
    allOptionsRef.current = allOptionsRef.current.some(
      (item) => String(item.value) === String(selectedId),
    )
      ? allOptionsRef.current.map((item) =>
          String(item.value) === String(selectedId) ? option : item,
        )
      : [option, ...allOptionsRef.current];
    setOptions((prev) =>
      prev.some((item) => String(item.value) === String(selectedId))
        ? prev.map((item) =>
            String(item.value) === String(selectedId) ? option : item,
          )
        : [option, ...prev],
    );
  }, [selectedId, selectedLabel]);

  const withSelected = useCallback(
    (results: IconSelectOption[]): IconSelectOption[] => {
      const selection =
        selectedId !== null && selectedId !== undefined && selectedLabel
          ? { value: selectedId, label: selectedLabel }
          : null;

      if (
        selection &&
        !results.some(
          (option) => String(option.value) === String(selection.value),
        )
      ) {
        return [selection, ...results];
      }
      return results;
    },
    [selectedId, selectedLabel],
  );

  const applyQuery = useCallback(
    (query: string) => {
      const term = query.trim().toLowerCase();
      const filtered = term
        ? allOptionsRef.current.filter((option) =>
            option.label.toLowerCase().includes(term),
          )
        : allOptionsRef.current;
      setOptions(withSelected(filtered));
    },
    [withSelected],
  );

  const loadOptions = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);

    try {
      const response = await getAllFamilies();

      // Ignore stale responses from a previous open.
      if (requestId !== requestIdRef.current) return;

      const results: IconSelectOption[] = response.data.map((family) => ({
        value: family.id,
        label: family.name,
      }));

      allOptionsRef.current = results;
      applyQuery(currentQueryRef.current);
    } catch (err: unknown) {
      if (requestId !== requestIdRef.current) return;
      setError(
        extractErrorMessage(err, "Erreur lors du chargement des familles"),
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [applyQuery]);

  const handleOpen = useCallback(() => {
    currentQueryRef.current = "";
    void loadOptions();
  }, [loadOptions]);

  const handleSearch = useCallback(
    async (query: string) => {
      currentQueryRef.current = query;
      applyQuery(query);
    },
    [applyQuery],
  );

  const reset = useCallback(() => {
    requestIdRef.current += 1;
    setIsLoading(false);
    setError(null);
    currentQueryRef.current = "";
    const initial = selectedOption ? [selectedOption] : [];
    allOptionsRef.current = initial;
    setOptions(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, selectedLabel]);

  return {
    options,
    isLoading,
    isLoadingMore: false,
    hasMore: false,
    error,
    loadOptions,
    handleOpen,
    handleSearch,
    loadMore: handleOpen,
    reset,
  };
}
