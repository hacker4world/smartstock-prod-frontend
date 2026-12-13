import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccountActivityCounts,
  AccountActivityType,
} from "@/models/Account.model";
import { getAccountActivity } from "@/services/account.service";

interface UseAccountActivityReturn {
  activeType: AccountActivityType;
  setActiveType: (type: AccountActivityType) => void;
  items: any[];
  itemsByType: Partial<Record<AccountActivityType, any[]>>;
  counts: AccountActivityCounts | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * Loads one activity table at a time. The request is fired every time the
 * selected type is activated (initial mount, tab switch, or when the parent
 * section becomes visible again) so the displayed data is always fresh.
 * Previously loaded tabs stay in memory to avoid a blank table while refetching.
 */
export function useAccountActivity(
  accountId: number | undefined,
  enabled = true,
): UseAccountActivityReturn {
  const [activeType, setActiveType] =
    useState<AccountActivityType>("imports");
  const [itemsByType, setItemsByType] = useState<
    Partial<Record<AccountActivityType, any[]>>
  >({});
  const [counts, setCounts] = useState<AccountActivityCounts | null>(null);
  const [loadingType, setLoadingType] = useState<AccountActivityType | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const loadActivity = useCallback(
    async (type: AccountActivityType) => {
      if (!accountId) return;

      const requestId = ++requestIdRef.current;
      setLoadingType(type);
      setError(null);

      try {
        const response = await getAccountActivity(accountId, type);
        // Ignore stale responses (user switched tabs in the meantime).
        if (requestId !== requestIdRef.current) return;

        const data = response.data;
        setItemsByType((prev) => ({ ...prev, [type]: data?.[type] ?? [] }));
        if (data?.counts) setCounts(data.counts);
      } catch (err: any) {
        if (requestId !== requestIdRef.current) return;
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Erreur lors du chargement de l'activité",
        );
      } finally {
        if (requestId === requestIdRef.current) setLoadingType(null);
      }
    },
    [accountId],
  );

  // A request is sent on first activation and every time the tab is
  // re-activated (including when the section is shown again).
  useEffect(() => {
    if (!enabled) return;
    loadActivity(activeType);
  }, [enabled, activeType, loadActivity]);

  const refresh = useCallback(() => {
    loadActivity(activeType);
  }, [loadActivity, activeType]);

  return {
    activeType,
    setActiveType,
    items: itemsByType[activeType] ?? [],
    itemsByType,
    counts,
    isLoading: loadingType === activeType,
    error,
    refresh,
  };
}
