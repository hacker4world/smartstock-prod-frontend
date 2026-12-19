import { useState } from "react";
import { Map, PenLine } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  LocationPicker,
  type Coordinates,
} from "@/components/reusables/LocationPicker";
import { cn } from "@/lib/utils";

export type AddressInputType = "typed" | "map";
export type LocationType = "manual" | "map";

export interface AddressModeInputProps {
  /** Current string value of the address field (e.g. typed text or formatted "lat, lng"). */
  value: string;
  /** Called with the updated address string whenever the user types or picks on the map. */
  onChange: (value: string) => void;
  /** Controlled location type ("manual" | "map"). If omitted, managed internally. */
  locationType?: LocationType;
  /** Called when the user switches between manual typing and map selection. */
  onLocationTypeChange?: (locationType: LocationType) => void;
  /** Controlled latitude (when locationType === "map"). */
  lat?: number | null;
  /** Controlled longitude (when locationType === "map"). */
  long?: number | null;
  /** Optional callback giving the parent the raw selected { lat, lng } coordinates (or null when manual). */
  onCoordinatesChange?: (coords: Coordinates | null) => void;
  placeholder?: string;
  disabled?: boolean;
  mapHeight?: string;
  defaultMode?: AddressInputType;
}

const COORDS_REGEX = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;

function parseCoordinates(value: string): Coordinates | null {
  const match = COORDS_REGEX.exec(value);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }
  return { lat, lng };
}

/**
 * Address field supporting two input modes: manual text entry or OpenStreetMap selection.
 * Updates the parent's string address value and optionally reports raw { lat, lng } coordinates.
 */
export function AddressModeInput({
  value,
  onChange,
  locationType,
  onLocationTypeChange,
  lat,
  long,
  onCoordinatesChange,
  placeholder = "Entrez l'adresse",
  disabled = false,
  mapHeight = "250px",
  defaultMode = "typed",
}: AddressModeInputProps) {
  const [internalMode, setInternalMode] = useState<AddressInputType>(
    locationType === "map" ? "map" : defaultMode,
  );
  const [selectedCoords, setSelectedCoords] = useState<Coordinates | null>(() => {
    if (lat != null && long != null) return { lat, lng: long };
    return parseCoordinates(value);
  });

  const mode: AddressInputType =
    locationType !== undefined
      ? locationType === "map"
        ? "map"
        : "typed"
      : internalMode;

  const handleModeChange = (nextMode: AddressInputType) => {
    if (disabled || nextMode === mode) return;
    if (locationType === undefined) {
      setInternalMode(nextMode);
    }
    onLocationTypeChange?.(nextMode === "map" ? "map" : "manual");

    if (nextMode === "typed") {
      setSelectedCoords(null);
      onCoordinatesChange?.(null);
      return;
    }

    if (nextMode === "map") {
      const existing =
        lat != null && long != null
          ? { lat, lng: long }
          : parseCoordinates(value);
      if (existing) {
        setSelectedCoords(existing);
        onCoordinatesChange?.(existing);
      }
    }
  };

  const handleMapSelect = (coords: Coordinates) => {
    setSelectedCoords(coords);
    onLocationTypeChange?.("map");
    onCoordinatesChange?.(coords);
    onChange(`${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`);
  };

  const activeCoords =
    lat != null && long != null
      ? { lat, lng: long }
      : selectedCoords ?? parseCoordinates(value);

  return (
    <div className="space-y-2.5">
      <div
        role="group"
        aria-label="Type d'adresse"
        className="inline-flex rounded-lg border border-border bg-muted/40 p-1 gap-1"
      >
        <button
          type="button"
          onClick={() => handleModeChange("typed")}
          disabled={disabled}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
            mode === "typed"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <PenLine className="h-3.5 w-3.5" />
          Saisie manuelle
        </button>
        <button
          type="button"
          onClick={() => handleModeChange("map")}
          disabled={disabled}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
            mode === "map"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Map className="h-3.5 w-3.5" />
          Sélection sur carte
        </button>
      </div>

      {mode === "typed" ? (
        <Input
          value={value}
          onChange={(e) => {
            setSelectedCoords(null);
            onCoordinatesChange?.(null);
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          disabled={disabled}
        />
      ) : (
        <LocationPicker
          value={activeCoords}
          onChange={handleMapSelect}
          disabled={disabled}
          height={mapHeight}
        />
      )}
    </div>
  );
}
