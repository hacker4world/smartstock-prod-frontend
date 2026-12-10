import * as React from "react";
import { Check, ChevronDown, Loader2, Search } from "lucide-react";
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
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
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
            </div>
          </Command>
        ) : (
          <div className="max-h-[300px] overflow-y-auto">
            {filteredOptions.length === 0 ? (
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
            {hasMore && onLoadMore && (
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
