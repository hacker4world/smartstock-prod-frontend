import { useCallback, useEffect, useRef, useState } from "react";
import { PurchaseRequestEntity } from "@/models/purchaseRequest.model";
import { listAccountPurchaseRequests } from "@/services/account.service";

const PAGE_SIZE = 10;

interface UseAccountPurchaseRequestsReturn {
  requests: PurchaseRequestEntity[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
  isLoading: boolean;
  error: string | null;
  loadNextPage: () => void;
  loadPreviousPage: () => void;
  refresh: () => void;
}

/**
 * Loads the purchase requests created by a given account, one page at a time.
 * The list is only fetched while the account purchase-requests tab is active.
 */
export function useAccountPurchaseRequests(
  accountId: number | undefined,
  enabled = true,
): UseAccountPurchaseRequestsReturn {
  const [requests, setRequests] = useState<PurchaseRequestEntity[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [lastPage, setLastPage] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const loadPage = useCallback(
    async (targetPage: number) => {
      if (!accountId) return;

      const requestId = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const response = await listAccountPurchaseRequests(accountId, {
          page: targetPage,
          pageSize: PAGE_SIZE,
        });
        if (requestId !== requestIdRef.current) return;

        const data = response.data;
        setRequests(data?.items ?? []);
        setTotal(data?.total ?? 0);
        setPage(data?.page ?? targetPage);
        setPageSize(data?.pageSize ?? PAGE_SIZE);
        setLastPage(data?.lastPage ?? true);
      } catch (err: any) {
        if (requestId !== requestIdRef.current) return;
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Erreur lors du chargement des demandes d’achat",
        );
      } finally {
        if (requestId === requestIdRef.current) setIsLoading(false);
      }
    },
    [accountId],
  );

  // Reset and load the first page whenever the tab becomes active or the
  // displayed account changes.
  useEffect(() => {
    requestIdRef.current++;
    setRequests([]);
    setTotal(0);
    setPage(1);
    setLastPage(false);
    setError(null);

    if (!enabled || !accountId) {
      setIsLoading(false);
      return;
    }

    void loadPage(1);
  }, [accountId, enabled, loadPage]);

  const loadNextPage = useCallback(() => {
    if (isLoading || lastPage) return;
    void loadPage(page + 1);
  }, [isLoading, lastPage, loadPage, page]);

  const loadPreviousPage = useCallback(() => {
    if (isLoading || page <= 1) return;
    void loadPage(page - 1);
  }, [isLoading, loadPage, page]);

  const refresh = useCallback(() => {
    if (isLoading) return;
    void loadPage(page);
  }, [isLoading, loadPage, page]);

  return {
    requests,
    total,
    page,
    pageSize,
    lastPage,
    isLoading,
    error,
    loadNextPage,
    loadPreviousPage,
    refresh,
  };
}
