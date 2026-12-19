import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Loader2, MapPin, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface Coordinates {
  lat: number;
  lng: number;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export interface LocationPickerProps {
  /** Currently selected coordinates, if any. */
  value?: Coordinates | null;
  /** Callback fired when the user selects or drags a location on the map. */
  onChange: (coords: Coordinates) => void;
  /** Initial map center when no value is provided (defaults to Algiers). */
  defaultCenter?: Coordinates;
  /** Initial map zoom level. */
  defaultZoom?: number;
  /** Disables map interaction and location selection. */
  disabled?: boolean;
  /** Height of the map container (CSS value). */
  height?: string;
  /** Additional classes for the outer wrapper. */
  className?: string;
}

const DEFAULT_CENTER: Coordinates = { lat: 36.7538, lng: 3.0588 };
const SEARCH_DEBOUNCE_MS = 450;
const MIN_SEARCH_LENGTH = 3;

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: "location-picker-pin",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;transform:translate(-50%,-100%);">
      <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="hsl(150, 80%, 38%)" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,0.35));">
        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/>
        <circle cx="12" cy="10" r="3" fill="white"/>
      </svg>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

/**
 * Interactive OpenStreetMap location picker built with Leaflet.
 * Supports debounced place-name search via Nominatim (showing suggestions before moving the map),
 * click-to-pick, and draggable marker.
 */
export function LocationPicker({
  value,
  onChange,
  defaultCenter = DEFAULT_CENTER,
  defaultZoom = 12,
  disabled = false,
  height = "260px",
  className,
}: LocationPickerProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const disabledRef = useRef(disabled);
  const skipNextSearchRef = useRef(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  onChangeRef.current = onChange;
  disabledRef.current = disabled;

  const placeOrMoveMarker = (map: L.Map, coords: Coordinates, pan = false) => {
    if (markerRef.current) {
      markerRef.current.setLatLng([coords.lat, coords.lng]);
    } else {
      const marker = L.marker([coords.lat, coords.lng], {
        icon: createPinIcon(),
        draggable: !disabledRef.current,
      }).addTo(map);

      marker.on("dragend", () => {
        if (disabledRef.current) return;
        const pos = marker.getLatLng();
        onChangeRef.current({ lat: pos.lat, lng: pos.lng });
      });

      markerRef.current = marker;
    }

    if (pan) {
      map.panTo([coords.lat, coords.lng]);
    }
  };

  // Initialize Leaflet map once on mount
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initialCenter = value ?? defaultCenter;
    const map = L.map(container, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom: defaultZoom,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (disabledRef.current) return;
      const coords = { lat: e.latlng.lat, lng: e.latlng.lng };
      placeOrMoveMarker(map, coords);
      onChangeRef.current(coords);
    });

    mapRef.current = map;

    if (value) {
      placeOrMoveMarker(map, value);
    }

    const timer = window.setTimeout(() => map.invalidateSize(), 150);
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => map.invalidateSize());
      resizeObserver.observe(container);
    }

    return () => {
      window.clearTimeout(timer);
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external `value` changes to the marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (value) {
      placeOrMoveMarker(map, value, true);
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [value?.lat, value?.lng]);

  // Sync `disabled` state to map and marker interactions
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (disabled) {
      map.dragging.disable();
      map.scrollWheelZoom.disable();
      map.doubleClickZoom.disable();
      markerRef.current?.dragging?.disable();
    } else {
      map.dragging.enable();
      map.scrollWheelZoom.enable();
      map.doubleClickZoom.enable();
      markerRef.current?.dragging?.enable();
    }
  }, [disabled]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced Nominatim search (shows suggestions only; map does not move until an option is clicked)
  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const trimmed = searchQuery.trim();
    if (trimmed.length < MIN_SEARCH_LENGTH || disabled) {
      setSuggestions([]);
      setSearchError(null);
      setIsSearching(false);
      setShowSuggestions(false);
      return;
    }

    const controller = new AbortController();
    const debounceTimer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(trimmed)}&limit=5&accept-language=fr`;
        const response = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          throw new Error("Search request failed");
        }
        const data: NominatimResult[] = await response.json();
        setSuggestions(data);
        setShowSuggestions(true);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setSuggestions([]);
        setSearchError("Impossible de rechercher ce lieu pour le moment.");
        setShowSuggestions(true);
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(debounceTimer);
      controller.abort();
    };
  }, [searchQuery, disabled]);

  const handleSelectSuggestion = (item: NominatimResult) => {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;

    const coords: Coordinates = { lat, lng };
    if (mapRef.current) {
      placeOrMoveMarker(mapRef.current, coords, true);
      mapRef.current.setZoom(15);
    }

    skipNextSearchRef.current = true;
    setSearchQuery(item.display_name);
    setShowSuggestions(false);
    setSuggestions([]);
    onChangeRef.current(coords);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSuggestions([]);
    setSearchError(null);
    setShowSuggestions(false);
  };

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "rounded-lg border border-border overflow-hidden bg-background",
        disabled && "opacity-70 pointer-events-none",
        className,
      )}
    >
      {/* Search bar */}
      <div className="relative p-2 bg-muted/30 border-b border-border">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => {
              if (suggestions.length > 0 || searchError) {
                setShowSuggestions(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
              } else if (e.key === "Escape") {
                setShowSuggestions(false);
              }
            }}
            placeholder="Rechercher un lieu (ex: Alger, Oran...)"
            disabled={disabled}
            className="h-8 pl-8 pr-8 text-xs bg-background"
            aria-label="Rechercher un lieu sur la carte"
          />
          {isSearching ? (
            <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-muted-foreground" />
          ) : (
            searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                disabled={disabled}
                aria-label="Effacer la recherche"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )
          )}
        </div>

        {showSuggestions && (
          <div
            role="listbox"
            aria-label="Suggestions de lieux"
            className="absolute left-2 right-2 top-[calc(100%-0.25rem)] z-[1000] max-h-48 overflow-y-auto rounded-md border border-border bg-popover text-popover-foreground shadow-md"
          >
            {searchError ? (
              <div className="px-3 py-2 text-xs text-destructive">
                {searchError}
              </div>
            ) : suggestions.length === 0 ? (
              <div className="px-3 py-2 text-xs text-muted-foreground">
                Aucun résultat trouvé
              </div>
            ) : (
              suggestions.map((item) => (
                <button
                  key={item.place_id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => handleSelectSuggestion(item)}
                  className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-accent hover:text-accent-foreground transition-colors border-b border-border/50 last:border-b-0"
                >
                  <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
                  <span className="line-clamp-2">{item.display_name}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Map */}
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full z-0"
        data-testid="osm-location-picker-map"
      />

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-muted/40 border-t border-border text-xs">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
          {value ? (
            <span className="font-mono text-foreground" data-testid="selected-coordinates">
              Lat: {value.lat.toFixed(6)} · Lng: {value.lng.toFixed(6)}
            </span>
          ) : (
            <span>Cliquez sur la carte pour sélectionner un emplacement</span>
          )}
        </div>
      </div>
    </div>
  );
}
