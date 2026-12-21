import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { AddressModeInput } from "@/components/reusables/AddressModeInput";
import { LocationPicker } from "@/components/reusables/LocationPicker";

const mapClickHandlers: Array<(e: { latlng: { lat: number; lng: number } }) => void> = [];
const tileLayerSpy = vi.fn();

vi.mock("leaflet", () => {
  const createMapMock = () => ({
    on: vi.fn((event: string, handler: (e: { latlng: { lat: number; lng: number } }) => void) => {
      if (event === "click") {
        mapClickHandlers.push(handler);
      }
    }),
    panTo: vi.fn(),
    setZoom: vi.fn(),
    invalidateSize: vi.fn(),
    remove: vi.fn(),
    dragging: { enable: vi.fn(), disable: vi.fn() },
    scrollWheelZoom: { enable: vi.fn(), disable: vi.fn() },
    doubleClickZoom: { enable: vi.fn(), disable: vi.fn() },
  });

  const createMarkerMock = () => ({
    addTo: vi.fn().mockReturnThis(),
    on: vi.fn(),
    setLatLng: vi.fn(),
    getLatLng: vi.fn(() => ({ lat: 0, lng: 0 })),
    remove: vi.fn(),
    dragging: { enable: vi.fn(), disable: vi.fn() },
  });

  const L = {
    map: vi.fn(() => createMapMock()),
    tileLayer: vi.fn((url: string, options: unknown) => {
      tileLayerSpy(url, options);
      return { addTo: vi.fn().mockReturnThis() };
    }),
    marker: vi.fn(() => createMarkerMock()),
    divIcon: vi.fn(() => ({})),
  };

  return { default: L, ...L };
});

describe("LocationPicker", () => {
  beforeEach(() => {
    mapClickHandlers.length = 0;
    tileLayerSpy.mockClear();
  });

  it("mounts OpenStreetMap tile layer and reports lat/lng on click", async () => {
    const L = (await import("leaflet")).default;
    const onChange = vi.fn();
    render(<LocationPicker value={null} onChange={onChange} />);

    expect(L.map).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({
        center: [36.81, 10.18],
      }),
    );
    expect(tileLayerSpy).toHaveBeenCalledWith(
      expect.stringContaining("openstreetmap.org"),
      expect.any(Object),
    );
    expect(screen.getByText(/Cliquez sur la carte/i)).toBeInTheDocument();

    expect(mapClickHandlers.length).toBeGreaterThan(0);
    mapClickHandlers[0]({ latlng: { lat: 36.7538, lng: 3.0588 } });

    expect(onChange).toHaveBeenCalledWith({ lat: 36.7538, lng: 3.0588 });
  });

  it("displays selected coordinates when value is provided", () => {
    render(
      <LocationPicker
        value={{ lat: 36.7538, lng: 3.0588 }}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByTestId("selected-coordinates")).toHaveTextContent(
      "Lat: 36.753800 · Lng: 3.058800",
    );
  });

  it("debounces search, shows suggestions without moving map, and updates map on option click", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          place_id: 1,
          display_name: "Alger, Algérie",
          lat: "36.7538",
          lon: "3.0588",
        },
        {
          place_id: 2,
          display_name: "Oran, Algérie",
          lat: "35.6971",
          lon: "-0.6308",
        },
      ],
    });
    vi.stubGlobal("fetch", fetchMock);

    const onChange = vi.fn();
    render(<LocationPicker value={null} onChange={onChange} />);

    const searchInput = screen.getByLabelText("Rechercher un lieu sur la carte");
    fireEvent.change(searchInput, { target: { value: "Alg" } });

    // Before debounce finishes, fetch and onChange have not been called
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();

    // Advance past debounce
    await act(async () => {
      vi.advanceTimersByTime(500);
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("nominatim.openstreetmap.org/search"),
      expect.any(Object),
    );

    // Suggestions are shown, but map/onChange has NOT moved yet
    const option = screen.getByRole("option", { name: /Alger, Algérie/i });
    expect(option).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    // Clicking a suggestion moves the map and notifies parent
    fireEvent.click(option);
    expect(onChange).toHaveBeenCalledWith({ lat: 36.7538, lng: 3.0588 });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
});

describe("AddressModeInput", () => {
  beforeEach(() => {
    mapClickHandlers.length = 0;
    tileLayerSpy.mockClear();
  });

  it("switches between typed input and map picker and updates parent values", () => {
    const onChange = vi.fn();
    const onCoordinatesChange = vi.fn();

    render(
      <AddressModeInput
        value=""
        onChange={onChange}
        onCoordinatesChange={onCoordinatesChange}
        placeholder="Entrez l'adresse du fabricant"
      />,
    );

    // Defaults to typed input
    const input = screen.getByPlaceholderText("Entrez l'adresse du fabricant");
    fireEvent.change(input, { target: { value: "Alger Centre" } });
    expect(onChange).toHaveBeenCalledWith("Alger Centre");
    expect(onCoordinatesChange).toHaveBeenCalledWith(null);

    // Switch to map mode
    fireEvent.click(screen.getByRole("button", { name: /Sélection sur carte/i }));
    expect(screen.getByTestId("osm-location-picker-map")).toBeInTheDocument();

    // Simulate clicking on the map
    act(() => {
      mapClickHandlers[0]({ latlng: { lat: 36.7525, lng: 3.042 } });
    });
    expect(onCoordinatesChange).toHaveBeenCalledWith({
      lat: 36.7525,
      lng: 3.042,
    });
    expect(onChange).toHaveBeenCalledWith("36.752500, 3.042000");

    // Switch back to typed mode
    fireEvent.click(screen.getByRole("button", { name: /Saisie manuelle/i }));
    expect(
      screen.getByPlaceholderText("Entrez l'adresse du fabricant"),
    ).toBeInTheDocument();
  });
});
