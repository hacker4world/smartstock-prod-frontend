/**
 * Lightweight, page-scoped cache for paginated listing stores.
 *
 * Behaviour:
 * - Pages that were already fetched while the listing page is mounted are
 *   served from memory, so switching back and forth between page numbers does
 *   not hit the API again.
 * - `reset()` on the listing store clears the cache, so leaving the page drops
 *   everything and re-entering always fetches page 1 fresh from the API.
 * - Every request gets a token. Starting a new request (or clearing the cache)
 *   invalidates older in-flight responses, which prevents a late response from
 *   overwriting fresher data (e.g. after navigating away and back quickly).
 */
export interface PageSnapshot<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  lastPage: boolean;
}

export interface PageCache<T> {
  /** Returns the cached snapshot for a page, if it was already fetched. */
  get: (page: number) => PageSnapshot<T> | undefined;
  /** Stores a fetched page for later navigations. */
  set: (page: number, snapshot: PageSnapshot<T>) => void;
  /** Drops every cached page and invalidates in-flight requests. */
  clear: () => void;
  /** Starts a new request and returns its token. */
  begin: () => number;
  /** True while `token` is still the latest request of this cache. */
  isCurrent: (token: number) => boolean;
}

export function createPageCache<T>(): PageCache<T> {
  let pages = new Map<number, PageSnapshot<T>>();
  let version = 0;

  return {
    get: (page) => pages.get(page),
    set: (page, snapshot) => {
      pages.set(page, snapshot);
    },
    clear: () => {
      pages.clear();
      version += 1;
    },
    begin: () => {
      version += 1;
      return version;
    },
    isCurrent: (token) => token === version,
  };
}
