import * as React from "react";
import { AlertCircle, Check, ChevronDown, Loader2, RefreshCw, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { LucideIcon } from "lucide-react";

export interface IconSelectOption {
  value: string | number;
  label: string;
  /** Optional secondary text (e.g. a warehouse address). */
  description?: string;
  icon?: LucideIcon;
  iconColor?: string;
}

interface IconSelectProps {
  options: IconSelectOption[];
  value?: string | number;
  onValueChange?: (value: string | number) => void;
  onSearch?: (query: string) => void;
  /** Called whenever the dropdown is opened (used to fetch a fresh page). */
  onOpen?: () => void;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  className?: string;
  /** Delay before `onSearch` is called while typing, in ms. Defaults to 300. */
  searchDebounceMs?: number;
  /** Whether another page of options can be loaded. */
  hasMore?: boolean;
  /** Whether a "load more" request is currently in flight. */
  isLoadingMore?: boolean;
  /** Called when the user asks for the next page of options. */
  onLoadMore?: () => void;
  /** Label for the load-more action. Defaults to "Charger plus". */
  loadMoreLabel?: string;
  /** Whether the options are being fetched from the server. */
  isLoading?: boolean;
  /** Error message from the last options fetch. Shown inside the dropdown. */
  error?: string | null;
  /** Retry handler for the error state. Falls back to retrying the search/open. */
  onRetry?: () => void;
}

export function CustomSelect({
  options,
  value,
  onValueChange,
  onSearch,
  onOpen,
  placeholder = "Sélectionner...",
  searchable = false,
  disabled = false,
  className,
  searchDebounceMs = 300,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  loadMoreLabel = "Charger plus",
  isLoading = false,
  error = null,
  onRetry,
}: IconSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [internalSearchQuery, setInternalSearchQuery] = React.useState("");
  const searchTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const selectedOption = options.find((option) => option.value === value);

  // If no external onSearch is provided, we filter locally as the user types.
  // If onSearch IS provided, we just show the `options` passed in by the parent.
  const filteredOptions =
    !onSearch && searchable && internalSearchQuery
      ? options.filter((option) =>
          option.label
            .toLowerCase()
            .includes(internalSearchQuery.toLowerCase()),
        )
      : options;

  const clearSearchTimeout = React.useCallback(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = null;
    }
  }, []);

  React.useEffect(() => clearSearchTimeout, [clearSearchTimeout]);

  const handleSelect = (selectedValue: string | number) => {
    onValueChange?.(selectedValue);
    setOpen(false);
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    setInternalSearchQuery(""); // Reset search whenever the dropdown opens/closes
    clearSearchTimeout();

    if (isOpen) {
      // Let the parent fetch a fresh first page, bypassing any cache.
      onOpen?.();
    }
  };

  // Updates the visual input and, for remote searches, notifies the parent
  // after a debounce while the user types (no Enter required).
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInternalSearchQuery(value);

    if (!onSearch) return;

    clearSearchTimeout();
    searchTimeoutRef.current = setTimeout(() => {
      onSearch(value);
    }, searchDebounceMs);
  };

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
      return;
    }
    if (onSearch) {
      onSearch(internalSearchQuery);
      return;
    }
    onOpen?.();
  };

  const loadingState = (
    <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      Chargement...
    </div>
  );

  const errorState = (
    <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
      <AlertCircle className="h-5 w-5 text-destructive" />
      <p className="text-sm text-destructive">{error}</p>
      {(onRetry || onOpen || onSearch) && (
        <button
          type="button"
          onClick={handleRetry}
          className="mt-1 inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Réessayer
        </button>
      )}
    </div>
  );

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal={true}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
            "placeholder:text-muted-foreground",
            "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "[&>span]:line-clamp-1",
            className,
          )}
        >
          {selectedOption ? (
            <div className="flex items-center gap-2">
              {selectedOption.icon && (
                <selectedOption.icon
                  className={cn("h-4 w-4", selectedOption.iconColor)}
                />
              )}
              <span>{selectedOption.label}</span>
            </div>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          {isLoading ? (
            <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin opacity-70" />
          ) : (
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
      >
        {searchable ? (
          <Command shouldFilter={false}>
            <div className="max-h-[340px] overflow-y-auto">
              <div className="sticky top-0 z-10 flex items-center border-b bg-popover px-3">
                <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={internalSearchQuery}
                  onChange={handleSearchChange}
                  className="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
                />
              </div>
              {isLoading ? (
                loadingState
              ) : error ? (
                errorState
              ) : (
                <>
                  <CommandList className="max-h-none overflow-visible">
                    <CommandEmpty>Aucun résultat trouvé.</CommandEmpty>
                    <CommandGroup>
                      {filteredOptions.map((option) => {
                        const IconComponent = option.icon;
                        return (
                          <CommandItem
                            key={String(option.value)}
                            value={String(option.value)}
                            onSelect={() => handleSelect(option.value)}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            {IconComponent && (
                              <IconComponent
                                className={cn("h-4 w-4", option.iconColor)}
                              />
                            )}
                            <span>{option.label}</span>
                            {option.value === value && (
                              <Check className="ml-auto h-4 w-4" />
                            )}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                  {hasMore && onLoadMore && (
                    <div className="border-t border-border p-1">
                      <button
                        type="button"
                        onClick={onLoadMore}
                        disabled={isLoadingMore}
                        className="flex w-full items-center justify-center gap-2 rounded-sm px-2 py-2 text-sm text-muted-foreground hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isLoadingMore ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                        {loadMoreLabel}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </Command>
        ) : (
          <div className="max-h-[300px] overflow-y-auto">
            {isLoading ? (
              loadingState
            ) : error ? (
              errorState
            ) : filteredOptions.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                Aucune option disponible
              </div>
            ) : (
              filteredOptions.map((option) => {
                const IconComponent = option.icon;
                return (
                  <div
                    key={String(option.value)}
                    onClick={() => handleSelect(option.value)}
                    className={cn(
                      "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none",
                      "hover:bg-neutral-100 hover:text-neutral-900",
                      option.value === value &&
                        "bg-accent text-accent-foreground",
                    )}
                  >
                    {IconComponent && (
                      <IconComponent
                        className={cn("h-4 w-4", option.iconColor)}
                      />
                    )}
                    <span>{option.label}</span>
                    {option.value === value && (
                      <span className="absolute right-2">
                        <Check className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                );
              })
            )}
            {!isLoading && !error && hasMore && onLoadMore && (
              <button
                type="button"
                onClick={onLoadMore}
                disabled={isLoadingMore}
                className="flex w-full items-center justify-center gap-2 border-t border-border px-2 py-2 text-sm text-muted-foreground hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoadingMore ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
                {loadMoreLabel}
              </button>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
