import * as React from "react";
import { Building2, Check, Loader2, MapPin, Search, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { IconSelectOption } from "@/components/reusables/CustomSelect";
import { cn } from "@/lib/utils";

interface WarehouseMultiSelectProps {
  options: IconSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  loading?: boolean;
  error?: string | null;
  disabled?: boolean;
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Multi-select list of warehouses. Used when creating/editing a product so it
 * can be associated with several warehouses at once.
 */
export function WarehouseMultiSelect({
  options,
  value,
  onChange,
  loading = false,
  error = null,
  disabled = false,
}: WarehouseMultiSelectProps) {
  const idPrefix = React.useId();
  const [search, setSearch] = React.useState("");

  const filteredOptions = React.useMemo(() => {
    const query = normalize(search.trim());
    if (!query) return options;
    return options.filter(
      (option) =>
        normalize(option.label).includes(query) ||
        normalize(option.description ?? "").includes(query),
    );
  }, [options, search]);

  const selectedOptions = React.useMemo(
    () =>
      options.filter((option) => value.includes(String(option.value))),
    [options, value],
  );

  const allFilteredSelected =
    filteredOptions.length > 0 &&
    filteredOptions.every((option) => value.includes(String(option.value)));

  const toggle = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter((item) => item !== optionValue));
    } else {
      onChange([...value, optionValue]);
    }
  };

  const toggleSelectAllFiltered = () => {
    const filteredValues = filteredOptions.map((option) =>
      String(option.value),
    );
    if (allFilteredSelected) {
      onChange(value.filter((item) => !filteredValues.includes(item)));
    } else {
      onChange(Array.from(new Set([...value, ...filteredValues])));
    }
  };

  return (
    <div className="space-y-3">
      {/* Search toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher un dépôt..."
            aria-label="Rechercher un dépôt"
            disabled={disabled || loading}
            className="h-10 bg-background pl-9 pr-9 shadow-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Effacer la recherche"
              disabled={disabled}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {!loading && options.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleSelectAllFiltered}
            disabled={disabled || filteredOptions.length === 0}
            className="h-10 shrink-0 gap-1.5 text-xs"
          >
            <Check className="h-3.5 w-3.5" />
            {allFilteredSelected
              ? "Tout désélectionner"
              : "Tout sélectionner"}
          </Button>
        )}
      </div>

      {/* Selected chips */}
      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedOptions.map((option) => {
            const optionValue = String(option.value);
            return (
              <span
                key={optionValue}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 py-1 pl-2.5 pr-1.5 text-xs font-medium text-primary"
              >
                <Building2 className="h-3 w-3" />
                {option.label}
                <button
                  type="button"
                  onClick={() => toggle(optionValue)}
                  disabled={disabled}
                  aria-label={`Retirer ${option.label}`}
                  className="rounded-full p-0.5 transition-colors hover:bg-primary/20 disabled:pointer-events-none disabled:opacity-50"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Options list */}
      <div className="max-h-72 overflow-y-auto rounded-xl border border-input bg-background p-2 shadow-inner">
        {loading ? (
          <div className="flex items-center gap-2 px-3 py-4 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Chargement des dépôts...
          </div>
        ) : options.length === 0 ? (
          <div className="flex flex-col items-center gap-1 px-3 py-8 text-center">
            <Building2 className="h-6 w-6 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              Aucun dépôt disponible.
            </p>
          </div>
        ) : filteredOptions.length === 0 ? (
          <div className="flex flex-col items-center gap-1 px-3 py-8 text-center">
            <Search className="h-6 w-6 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              Aucun dépôt ne correspond à « {search} ».
            </p>
            <button
              type="button"
              onClick={() => setSearch("")}
              className="text-xs font-medium text-primary hover:underline"
            >
              Effacer la recherche
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredOptions.map((option) => {
              const optionValue = String(option.value);
              const checkboxId = `${idPrefix}-${optionValue}`;
              const checked = value.includes(optionValue);

              return (
                <div
                  key={optionValue}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm shadow-sm transition-colors",
                    checked
                      ? "border-primary/50 bg-primary/5"
                      : "border-border/70 bg-card hover:border-primary/30 hover:bg-muted/40",
                    disabled && "opacity-60",
                  )}
                >
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1",
                      checked
                        ? "bg-primary/15 text-primary ring-primary/25"
                        : "bg-muted text-muted-foreground ring-border",
                    )}
                  >
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Label
                      htmlFor={checkboxId}
                      className={cn(
                        "block cursor-pointer truncate text-sm font-medium",
                        checked ? "text-foreground" : "text-foreground/90",
                      )}
                      title={option.label}
                    >
                      {option.label}
                    </Label>
                    <p
                      className={cn(
                        "mt-0.5 flex items-center gap-1 truncate text-xs",
                        option.description
                          ? "text-muted-foreground"
                          : "italic text-muted-foreground/60",
                      )}
                      title={option.description || undefined}
                    >
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {option.description || "Adresse non renseignée"}
                      </span>
                    </p>
                  </div>
                  <Checkbox
                    id={checkboxId}
                    checked={checked}
                    onCheckedChange={() => toggle(optionValue)}
                    disabled={disabled}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!loading && options.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {filteredOptions.length} dépôt
          {filteredOptions.length > 1 ? "s" : ""} affiché
          {filteredOptions.length > 1 ? "s" : ""}
          {search.trim() ? ` sur ${options.length}` : ""}
        </p>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
