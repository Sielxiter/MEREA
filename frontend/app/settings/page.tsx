"use client";

import { useMemo, useState } from "react";

import { useAppState } from "../state/AppStateProvider";
import type { Algorithm, SolveResponse, SolutionOut } from "../state/types";
import { WizardNavButtons, WizardShell } from "../wizard/WizardShell";

function remapSolutionCityIds(sol: SolutionOut, newToOld: number[]): SolutionOut {
  const mapId = (id: number) => newToOld[id] ?? id;
  return {
    ...sol,
    routes: Object.fromEntries(Object.entries(sol.routes).map(([k, path]) => [k, (path as number[]).map(mapId)])),
    vehicle_stats: sol.vehicle_stats.map((vs) => ({
      ...vs,
      visited_city_ids: (vs.visited_city_ids ?? []).map(mapId),
    })),
    served_city_ids: (sol.served_city_ids ?? []).map(mapId),
  };
}

export default function SettingsPage() {
  const { state, actions } = useAppState();

  const hasResult = Boolean(state.results.lastAlgorithm && state.results[state.results.lastAlgorithm]);

  const [gaGenerations, setGaGenerations] = useState(200);
  const [gaPopulation, setGaPopulation] = useState(60);
  const [tabuIterations, setTabuIterations] = useState(500);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enabledCities = useMemo(() => state.cities.filter((c) => c.enabled).sort((a, b) => a.id - b.id), [state.cities]);
  const enabledCityIds = useMemo(() => new Set(enabledCities.map((c) => c.id)), [enabledCities]);

  const validation = useMemo(() => {
    const issues: string[] = [];
    if (!state.datasetLoaded) issues.push("Dataset not loaded.");
    if (enabledCityIds.size < 2) issues.push("Enable at least 2 cities.");

    // Vehicles must reference enabled depots.
    state.vehicles.forEach((v, idx) => {
      if (!(v.capacity_weight > 0)) issues.push(`Vehicle #${idx + 1} capacity_weight must be > 0.`);
      if (!(v.capacity_volume >= 0)) issues.push(`Vehicle #${idx + 1} capacity_volume must be ≥ 0.`);
      if (!enabledCityIds.has(v.base_depot_id)) issues.push(`Vehicle #${idx + 1} base depot city is disabled.`);
    });

    // Packages must refer to enabled cities.
    state.packages.forEach((p, idx) => {
      if (!enabledCityIds.has(p.origin_id)) issues.push(`Package #${idx + 1} origin city is disabled.`);
      if (!enabledCityIds.has(p.destination_id)) issues.push(`Package #${idx + 1} destination city is disabled.`);
      if (!(p.weight > 0)) issues.push(`Package #${idx + 1} weight must be > 0.`);
      if (!(p.volume >= 0)) issues.push(`Package #${idx + 1} volume must be ≥ 0.`);
    });

    // Basic weight feasibility check.
    const totalWeight = state.packages.reduce((sum, p) => sum + p.weight, 0);
    const totalCapW = state.vehicles.reduce((sum, v) => sum + v.capacity_weight, 0);
    if (totalWeight > totalCapW) issues.push(`Total package weight (${totalWeight}) exceeds total weight capacity (${totalCapW}).`);

    return issues;
  }, [enabledCityIds, state.datasetLoaded, state.packages, state.vehicles]);

  async function runSolve() {
    setError(null);
    if (validation.length) {
      setError(validation[0]);
      return;
    }

    setRunning(true);
    try {
      // Build enabled-city submatrix and remap IDs to 0..n-1 for backend consistency.
      const oldToNew = new Map<number, number>();
      const newToOld: number[] = [];
      enabledCities.forEach((c, idx) => {
        oldToNew.set(c.id, idx);
        newToOld[idx] = c.id;
      });

      const distance_matrix = enabledCities.map((ci) => enabledCities.map((cj) => state.distanceMatrix[ci.id]?.[cj.id] ?? 0));

      const instance = {
        name: "Instance",
        cities: enabledCities.map((c, idx) => ({ id: idx, name: c.name, lat: c.lat ?? null, lng: c.lng ?? null })),
        distance_matrix,
        vehicles: state.vehicles.map((v) => ({
          id: v.id,
          name: v.name ?? null,
          capacity_weight: v.capacity_weight,
          capacity_volume: v.capacity_volume,
          cost_per_km: v.cost_per_km,
          base_depot_id: oldToNew.get(v.base_depot_id) ?? 0,
        })),
        packages: state.packages.map((p) => ({
          id: p.id,
          origin_id: oldToNew.get(p.origin_id) ?? 0,
          destination_id: oldToNew.get(p.destination_id) ?? 0,
          weight: p.weight,
          volume: p.volume,
          priority: p.priority,
        })),
      };

      const algo: Algorithm = state.algorithm;

      let url = "";
      let body: Record<string, unknown> = { instance };

      if (algo === "ga") {
        url = `${state.apiBase}/solve/ga`;
        body = { instance, algorithm: "ga", config: { taille_population: gaPopulation, nb_generations: gaGenerations } };
      } else if (algo === "tabu") {
        url = `${state.apiBase}/solve/tabu`;
        body = { instance, algorithm: "tabu", nb_iterations: tabuIterations };
      } else {
        url = `${state.apiBase}/solve/exact`;
        body = { instance, algorithm: "exact" };
      }

      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        const t = await r.text().catch(() => "");
        throw new Error(`Solve error: ${r.status}${t ? ` — ${t}` : ""}`);
      }

      const out = (await r.json()) as SolveResponse;

      // Convert solution city IDs back to original dataset IDs for display.
      const remapped: SolveResponse = {
        ...out,
        initial: out.initial ? remapSolutionCityIds(out.initial, newToOld) : out.initial,
        optimized: remapSolutionCityIds(out.optimized, newToOld),
      };

      actions.setResult(algo, remapped);

      window.location.href = "/results";
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to solve";
      // In browsers, network/CORS failures typically show up as a TypeError("Failed to fetch").
      if (msg.toLowerCase().includes("failed to fetch")) {
        setError(`Failed to reach backend at ${state.apiBase}. Start the backend (VS Code Task: Backend: dev (FastAPI)) then retry.`);
      } else {
        setError(msg);
      }
    } finally {
      setRunning(false);
    }
  }

  return (
    <WizardShell>
      <section className="rounded-xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
        <h2 className="text-lg font-semibold">Settings</h2>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-black/10 p-4 dark:border-white/15">
            <div className="text-sm font-medium">Algorithm</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["ga", "tabu", "exact"] as Algorithm[]).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => actions.setAlgorithm(a)}
                  className={
                    "rounded-md px-3 py-1 text-sm border " +
                    (state.algorithm === a
                      ? "border-black/20 bg-black text-white dark:border-white/25 dark:bg-white dark:text-black"
                      : "border-black/10 bg-white text-black dark:border-white/15 dark:bg-black dark:text-white")
                  }
                >
                  {a.toUpperCase()}
                </button>
              ))}
            </div>

            {state.algorithm === "ga" ? (
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <label className="grid gap-1">
                  <span className="text-xs text-zinc-500">Generations</span>
                  <input
                    type="number"
                    value={gaGenerations}
                    min={10}
                    step={10}
                    onChange={(e) => setGaGenerations(Number(e.target.value))}
                    className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/15"
                  />
                </label>
                <label className="grid gap-1">
                  <span className="text-xs text-zinc-500">Population</span>
                  <input
                    type="number"
                    value={gaPopulation}
                    min={10}
                    step={10}
                    onChange={(e) => setGaPopulation(Number(e.target.value))}
                    className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/15"
                  />
                </label>
              </div>
            ) : null}

            {state.algorithm === "tabu" ? (
              <div className="mt-4 text-sm">
                <label className="grid gap-1">
                  <span className="text-xs text-zinc-500">Max iterations</span>
                  <input
                    type="number"
                    value={tabuIterations}
                    min={50}
                    step={50}
                    onChange={(e) => setTabuIterations(Number(e.target.value))}
                    className="rounded-md border border-black/10 bg-transparent px-3 py-2 dark:border-white/15"
                  />
                </label>
              </div>
            ) : null}

            {state.algorithm === "exact" ? (
              <div className="mt-4 text-xs text-zinc-500">
                Exact is for small toy instances only.
              </div>
            ) : null}
          </div>

          <div className="rounded-lg border border-black/10 p-4 dark:border-white/15">
            <div className="text-sm font-medium">Validation</div>
            {validation.length ? (
              <ul className="mt-3 list-disc pl-5 text-sm text-red-600 dark:text-red-400">
                {validation.slice(0, 6).map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
            ) : (
              <div className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">Looks good.</div>
            )}

            {error ? (
              <div className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            ) : null}

            <button
              type="button"
              disabled={running}
              onClick={() => void runSolve()}
              className={
                "mt-4 w-full rounded-md px-3 py-2 text-sm font-medium border " +
                (running
                  ? "cursor-not-allowed border-black/10 bg-zinc-100 text-zinc-500 dark:border-white/15 dark:bg-white/10"
                  : "border-black/20 bg-black text-white dark:border-white/25 dark:bg-white dark:text-black")
              }
            >
              {running ? "Running…" : "Run Optimization"}
            </button>
          </div>
        </div>

        <WizardNavButtons backHref="/cities" nextHref="/results" nextDisabled={!hasResult} />
      </section>
    </WizardShell>
  );
}
