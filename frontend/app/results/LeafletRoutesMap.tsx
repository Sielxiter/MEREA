"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip, useMap } from "react-leaflet";

import type { City, Vehicle } from "../state/types";

type Route = { vehicleId: number; path: number[] };

type Props = {
  enabledCities: City[];
  allCities: City[];
  vehicles: Vehicle[];
  routes: Route[];
  activeVehicleId: number | null;
  onHoverCityIdChange: (id: number | null) => void;
  routeColors: string[];
};

type LatLng = [number, number];

function FitBounds({ points }: { points: LatLng[] }) {
  const map = useMap();

  useEffect(() => {
    if (!points.length) return;
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled) return;
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [20, 20] });
    })().catch(() => {
      // Ignore fit failures; the map still renders.
    });
    return () => {
      cancelled = true;
    };
  }, [map, points]);

  return null;
}

function toLatLng(c: City): LatLng | null {
  if (typeof c.lat !== "number" || typeof c.lng !== "number") return null;
  return [c.lat, c.lng];
}

export function LeafletRoutesMap({
  enabledCities,
  allCities,
  vehicles,
  routes,
  activeVehicleId,
  onHoverCityIdChange,
  routeColors,
}: Props) {
  const cityById = useMemo(() => {
    const m = new Map<number, City>();
    allCities.forEach((c) => m.set(c.id, c));
    return m;
  }, [allCities]);

  const points = useMemo(() => enabledCities.map(toLatLng).filter(Boolean) as LatLng[], [enabledCities]);

  const center: LatLng = useMemo(() => {
    if (!points.length) return [31.7917, -7.0926]; // Morocco default
    const lat = points.reduce((s, p) => s + p[0], 0) / points.length;
    const lng = points.reduce((s, p) => s + p[1], 0) / points.length;
    return [lat, lng];
  }, [points]);

  const depotIds = useMemo(() => new Set(vehicles.map((v) => v.base_depot_id)), [vehicles]);

  const routePolylines = useMemo(() => {
    return routes
      .filter((r) => (activeVehicleId === null ? true : r.vehicleId === activeVehicleId))
      .map((r, idx) => {
        const coords = r.path
          .map((id) => cityById.get(id))
          .filter(Boolean)
          .map((c) => toLatLng(c!))
          .filter(Boolean) as LatLng[];

        return {
          vehicleId: r.vehicleId,
          color: routeColors[idx % routeColors.length],
          coords,
        };
      })
      .filter((p) => p.coords.length >= 2);
  }, [routes, activeVehicleId, cityById, routeColors]);

  return (
    <MapContainer center={center} zoom={6} scrollWheelZoom className="h-90 w-full rounded-md">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <FitBounds points={points} />

      {routePolylines.map((p) => (
        <Polyline key={p.vehicleId} positions={p.coords} pathOptions={{ color: p.color, weight: 4, opacity: 0.9 }} />
      ))}

      {enabledCities
        .map((c) => {
          const ll = toLatLng(c);
          if (!ll) return null;
          const isDepot = depotIds.has(c.id);
          return (
            <CircleMarker
              key={c.id}
              center={ll}
              radius={isDepot ? 7 : 5}
              pathOptions={{ color: isDepot ? "#111827" : "#6b7280", fillColor: isDepot ? "#111827" : "#6b7280", fillOpacity: 0.9 }}
              eventHandlers={{
                mouseover: () => onHoverCityIdChange(c.id),
                mouseout: () => onHoverCityIdChange(null),
              }}
            >
              <Tooltip direction="top" offset={[0, -4]} opacity={0.9}>
                {c.name}
              </Tooltip>
            </CircleMarker>
          );
        })
        .filter(Boolean)}
    </MapContainer>
  );
}
