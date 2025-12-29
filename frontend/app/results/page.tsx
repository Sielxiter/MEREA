"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";

import { useAppState } from "../state/AppStateProvider";
import { WizardNavButtons, WizardShell } from "../wizard/WizardShell";

const LeafletRoutesMap = dynamic(() => import("./LeafletRoutesMap").then((m) => m.LeafletRoutesMap), { ssr: false });

const ROUTE_COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7", "#14b8a6"];

export default function ResultsPage() {
  const { state } = useAppState();
  const cities = state.cities;
  const vehicles = state.vehicles;
  const lastAlgo = state.results.lastAlgorithm;
  const resp = lastAlgo ? state.results[lastAlgo] : undefined;
  const sol = resp?.optimized;

  const [activeVehicleId, setActiveVehicleId] = useState<number | null>(null);
  const [hoverCityId, setHoverCityId] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  // Intentionally delay solution display until after hydration to avoid mismatch.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  const enabledCities = useMemo(() => cities.filter((c) => c.enabled), [cities]);

  const routes = useMemo(() => {
    if (!sol?.routes) return [] as Array<{ vehicleId: number; path: number[] }>;
    return Object.entries(sol.routes).map(([k, path]) => ({ vehicleId: Number(k), path: path as number[] }));
  }, [sol]);

  const cityById = useMemo(() => {
    const m = new Map<number, (typeof cities)[number]>();
    cities.forEach((c) => m.set(c.id, c));
    return m;
  }, [cities]);

  const hasSolution = !!sol;

  return (
    <WizardShell>
      <section className="rounded-xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Results</h2>
          {mounted && sol ? (
            <div className="text-sm text-zinc-600 dark:text-zinc-400">
              Algo: <span className="font-medium text-black dark:text-white">{String(sol.algorithm).toUpperCase()}</span> · Distance: {Number(sol.distance_total ?? 0).toFixed(1)} km · Cost: {Number(sol.cost_total ?? 0).toFixed(1)}
            </div>
          ) : mounted ? (
            <div className="text-sm text-zinc-600 dark:text-zinc-400">No solution yet. Run in Settings.</div>
          ) : null}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-lg border border-black/10 p-3 dark:border-white/15">
            <div className="relative">
              <div className="h-90 w-full overflow-hidden rounded-md bg-zinc-50 dark:bg-white/5">
                <LeafletRoutesMap
                  enabledCities={enabledCities}
                  allCities={cities}
                  vehicles={vehicles}
                  routes={routes}
                  activeVehicleId={activeVehicleId}
                  onHoverCityIdChange={setHoverCityId}
                  routeColors={ROUTE_COLORS}
                />
              </div>

              {hoverCityId !== null ? (
                <div className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                  Hover: <span className="font-medium text-black dark:text-white">{cityById.get(hoverCityId)?.name ?? hoverCityId}</span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="rounded-lg border border-black/10 p-4 dark:border-white/15">
            <div className="text-sm font-medium">Routes</div>
            {!hasSolution ? (
              <div className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">No routes to show.</div>
            ) : (
              <div className="mt-3 grid gap-2">
                {routes.map((r, idx) => {
                  const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
                  const isActive = activeVehicleId === r.vehicleId;

                  return (
                    <button
                      key={r.vehicleId}
                      type="button"
                      onClick={() => setActiveVehicleId(isActive ? null : r.vehicleId)}
                      className={
                        "w-full rounded-md border px-3 py-2 text-left text-sm " +
                        (isActive
                          ? "border-black/20 bg-black text-white dark:border-white/25 dark:bg-white dark:text-black"
                          : "border-black/10 bg-transparent text-black dark:border-white/15 dark:text-white")
                      }
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-medium">Vehicle {r.vehicleId}</div>
                        <div className="h-2 w-10 rounded" style={{ background: color }} />
                      </div>
                      <div className="mt-1 text-xs opacity-80">{r.path.join(" → ")}</div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={!sol}
                onClick={() => {
                  if (!sol) return;
                  const data = JSON.stringify(sol, null, 2);
                  const blob = new Blob([data], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "vrp-solution.json";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className={
                  "flex-1 rounded-md border px-3 py-2 text-sm " +
                  (!sol
                    ? "cursor-not-allowed border-black/10 bg-zinc-100 text-zinc-500 dark:border-white/15 dark:bg-white/10"
                    : "border-black/20 bg-black text-white dark:border-white/25 dark:bg-white dark:text-black")
                }
              >
                Export JSON
              </button>
            </div>
          </div>
        </div>

        <WizardNavButtons backHref="/settings" nextHref="/compare" nextDisabled={!sol} />
      </section>
    </WizardShell>
  );
}
