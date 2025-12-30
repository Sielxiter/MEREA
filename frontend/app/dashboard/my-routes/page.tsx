"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Route, Truck, Package, MapPin } from "lucide-react";
import { useAuth } from "../../state/AuthProvider";
import { getPackagesByClient, getSolution, type ClientPackage, type StoredSolution } from "../../state/packages-db";
import { useAppState } from "../../state/AppStateProvider";

const LeafletRoutesMap = dynamic(() => import("../../results/LeafletRoutesMap").then((m) => m.LeafletRoutesMap), { ssr: false });

const ROUTE_COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7", "#14b8a6"];

export default function MyRoutesPage() {
  const { user } = useAuth();
  const { state } = useAppState();
  const [packages, setPackages] = useState<ClientPackage[]>([]);
  const [solution, setSolution] = useState<StoredSolution | null>(null);
  const [mounted, setMounted] = useState(false);
  const [activeVehicleId, setActiveVehicleId] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
    if (user?.id) {
      setPackages(getPackagesByClient(user.id));
    }
    setSolution(getSolution());
  }, [user]);

  const enabledCities = useMemo(() => state.cities.filter((c) => c.enabled), [state.cities]);

  // Find vehicles that carry this client's packages
  const myVehicles = useMemo(() => {
    if (!solution) return [];
    const myPackageIds = new Set(packages.map((p) => p.id));
    return solution.vehicleStats.filter((vs) =>
      vs.delivered_package_ids.some((pid) => myPackageIds.has(pid))
    );
  }, [solution, packages]);

  const routes = useMemo(() => {
    if (!solution?.routes) return [];
    // Only show routes for vehicles that carry this client's packages
    const myVehicleIds = new Set(myVehicles.map((v) => v.vehicle_id));
    return Object.entries(solution.routes)
      .filter(([k]) => myVehicleIds.has(Number(k)))
      .map(([k, path]) => ({ vehicleId: Number(k), path: path as number[] }));
  }, [solution, myVehicles]);

  const cityById = useMemo(() => {
    const m = new Map<number, (typeof state.cities)[number]>();
    state.cities.forEach((c) => m.set(c.id, c));
    return m;
  }, [state.cities]);

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">My Routes</h1>
        <p className="mt-1 text-sm text-zinc-500">View the delivery routes for your packages</p>
      </div>

      {!solution ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white py-16 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
            <Route className="h-10 w-10 text-zinc-400" />
          </div>
          <h2 className="mt-6 text-lg font-semibold text-zinc-900 dark:text-white">No Routes Available</h2>
          <p className="mt-2 text-sm text-zinc-500">Routes have not been optimized yet. Please wait for the admin to process deliveries.</p>
        </div>
      ) : myVehicles.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white py-16 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
            <Package className="h-10 w-10 text-amber-500" />
          </div>
          <h2 className="mt-6 text-lg font-semibold text-zinc-900 dark:text-white">Your Packages Pending</h2>
          <p className="mt-2 text-sm text-zinc-500">Your packages have not been assigned to any routes yet.</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Map */}
          <div className="lg:col-span-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
              <MapPin className="h-5 w-5 text-blue-500" />
              Route Map
            </h2>
            <div className="h-96 w-full overflow-hidden rounded-lg bg-zinc-50 dark:bg-zinc-800">
              <LeafletRoutesMap
                enabledCities={enabledCities}
                allCities={state.cities}
                vehicles={state.vehicles}
                routes={routes}
                activeVehicleId={activeVehicleId}
                onHoverCityIdChange={() => {}}
                routeColors={ROUTE_COLORS}
              />
            </div>
          </div>

          {/* Vehicle Details */}
          <div className="space-y-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
                <Truck className="h-5 w-5 text-emerald-500" />
                Your Vehicles
              </h2>
              <div className="space-y-3">
                {myVehicles.map((vs, idx) => {
                  const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
                  const isActive = activeVehicleId === vs.vehicle_id;
                  const myPkgIds = packages.map((p) => p.id);
                  const deliveredMine = vs.delivered_package_ids.filter((pid) => myPkgIds.includes(pid));

                  return (
                    <button
                      key={vs.vehicle_id}
                      onClick={() => setActiveVehicleId(isActive ? null : vs.vehicle_id)}
                      className={`w-full rounded-lg border p-4 text-left transition-all ${
                        isActive
                          ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-900/20"
                          : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ backgroundColor: color + "20" }}>
                            <Truck className="h-5 w-5" style={{ color }} />
                          </div>
                          <div>
                            <p className="font-medium text-zinc-900 dark:text-white">Vehicle #{vs.vehicle_id}</p>
                            <p className="text-xs text-zinc-500">{deliveredMine.length} of your packages</p>
                          </div>
                        </div>
                        <div className="h-2 w-8 rounded" style={{ backgroundColor: color }} />
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded bg-zinc-50 p-2 dark:bg-zinc-800">
                          <p className="text-zinc-500">Distance</p>
                          <p className="font-medium text-zinc-900 dark:text-white">{vs.distance_km.toFixed(1)} km</p>
                        </div>
                        <div className="rounded bg-zinc-50 p-2 dark:bg-zinc-800">
                          <p className="text-zinc-500">Cost</p>
                          <p className="font-medium text-zinc-900 dark:text-white">€{vs.cost_euros.toFixed(2)}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Route Details */}
            {activeVehicleId && (
              <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-white">Route for Vehicle #{activeVehicleId}</h3>
                <div className="space-y-2">
                  {solution.routes[activeVehicleId]?.map((cityId: number, idx: number) => {
                    const city = cityById.get(cityId);
                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                          {idx + 1}
                        </div>
                        <span className="text-sm text-zinc-700 dark:text-zinc-300">{city?.name || `City ${cityId}`}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Packages with Routes */}
      {myVehicles.length > 0 && (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
            <Package className="h-5 w-5 text-indigo-500" />
            Package Assignment
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Package</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Route</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Vehicle</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {packages.map((pkg) => {
                  const vehicle = myVehicles.find((vs) => vs.delivered_package_ids.includes(pkg.id));
                  const originCity = cityById.get(pkg.origin_id);
                  const destCity = cityById.get(pkg.destination_id);
                  return (
                    <tr key={pkg.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-zinc-900 dark:text-white">Package #{pkg.id}</p>
                        <p className="text-xs text-zinc-500">{pkg.weight}kg · Priority {pkg.priority}</p>
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                        {originCity?.name || `City ${pkg.origin_id}`} → {destCity?.name || `City ${pkg.destination_id}`}
                      </td>
                      <td className="px-4 py-3">
                        {vehicle ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                            <Truck className="h-3 w-3" />
                            Vehicle #{vehicle.vehicle_id}
                          </span>
                        ) : (
                          <span className="text-sm text-zinc-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          vehicle
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                            : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        }`}>
                          {vehicle ? "Assigned" : "Pending"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
