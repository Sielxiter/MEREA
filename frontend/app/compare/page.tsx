"use client";

import { useMemo, useState } from "react";

import { useAppState } from "../state/AppStateProvider";
import type { SolveResponse, SolutionOut } from "../state/types";
import { WizardNavButtons, WizardShell } from "../wizard/WizardShell";

type Algo = "ga" | "tabu";

export default function ComparePage() {
  const { state } = useAppState();

  const [a, setA] = useState<Algo>("ga");
  const [b, setB] = useState<Algo>("tabu");

  const canCompare = useMemo(() => {
    const enabledCount = state.cities.filter((c) => c.enabled).length;
    return state.datasetLoaded && state.vehicles.length > 0 && enabledCount >= 2;
  }, [state.cities, state.datasetLoaded, state.vehicles.length]);

  async function run(algorithm: Algo) {
    const enabledCities = state.cities.filter((c) => c.enabled).sort((a, b) => a.id - b.id);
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

    const url = algorithm === "ga" ? `${state.apiBase}/solve/ga` : `${state.apiBase}/solve/tabu`;
    const body =
      algorithm === "ga"
        ? { instance, algorithm: "ga", config: { taille_population: 60, nb_generations: 200 } }
        : { instance, algorithm: "tabu", nb_iterations: 500 };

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

    // Remap solution city IDs back to original IDs for display.
    const mapId = (id: number) => newToOld[id] ?? id;
    const remapSol = (sol: SolutionOut): SolutionOut => ({
      ...sol,
      routes: Object.fromEntries(Object.entries(sol.routes).map(([k, path]) => [k, (path as number[]).map(mapId)])),
      vehicle_stats: sol.vehicle_stats.map((vs) => ({
        ...vs,
        visited_city_ids: (vs.visited_city_ids ?? []).map(mapId),
      })),
      served_city_ids: (sol.served_city_ids ?? []).map(mapId),
    });

    return {
      ...out,
      initial: out.initial ? remapSol(out.initial) : out.initial,
      optimized: remapSol(out.optimized),
    } satisfies SolveResponse;
  }

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resA, setResA] = useState<SolveResponse | null>(null);
  const [resB, setResB] = useState<SolveResponse | null>(null);

  async function runCompare() {
    setError(null);
    if (!canCompare) {
      setError("Need dataset + at least one vehicle.");
      return;
    }

    if (a === b) {
      setError("Pick two different algorithms.");
      return;
    }

    setRunning(true);
    try {
      const [outA, outB] = await Promise.all([run(a), run(b)]);
      setResA(outA);
      setResB(outB);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Compare failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <WizardShell>
      <section className="rounded-xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Compare (GA vs Tabu)</h2>
          <button
            type="button"
            disabled={running}
            onClick={() => void runCompare()}
            className={
              "rounded-md border px-3 py-2 text-sm font-medium " +
              (running
                ? "cursor-not-allowed border-black/10 bg-zinc-100 text-zinc-500 dark:border-white/15 dark:bg-white/10"
                : "border-black/20 bg-black text-white dark:border-white/25 dark:bg-white dark:text-black")
            }
          >
            {running ? "Running…" : "Run Compare"}
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">{error}</div>
        ) : null}

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-black/10 p-4 dark:border-white/15">
            <div className="text-sm font-medium">A</div>
            <select
              value={a}
              onChange={(e) => setA(e.target.value as Algo)}
              className="mt-2 w-full rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm dark:border-white/15"
            >
              <option value="ga">GA</option>
              <option value="tabu">TABU</option>
            </select>
            <div className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              Cost: {resA ? Number(resA.optimized?.cost_total ?? 0).toFixed(1) : "—"} · Distance: {resA ? Number(resA.optimized?.distance_total ?? 0).toFixed(1) : "—"}
            </div>
          </div>

          <div className="rounded-lg border border-black/10 p-4 dark:border-white/15">
            <div className="text-sm font-medium">B</div>
            <select
              value={b}
              onChange={(e) => setB(e.target.value as Algo)}
              className="mt-2 w-full rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm dark:border-white/15"
            >
              <option value="tabu">TABU</option>
              <option value="ga">GA</option>
            </select>
            <div className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              Cost: {resB ? Number(resB.optimized?.cost_total ?? 0).toFixed(1) : "—"} · Distance: {resB ? Number(resB.optimized?.distance_total ?? 0).toFixed(1) : "—"}
            </div>
          </div>
        </div>

        {resA && resB ? (
          <div className="mt-5 rounded-lg border border-black/10 p-4 text-sm dark:border-white/15">
            <div className="font-medium">Summary</div>
            <div className="mt-2 text-zinc-600 dark:text-zinc-400">
              Winner: {Number(resA.optimized?.cost_total ?? 0) <= Number(resB.optimized?.cost_total ?? 0) ? "A" : "B"}
            </div>
          </div>
        ) : null}

        <WizardNavButtons backHref="/results" nextHref="/" nextDisabled />
      </section>
    </WizardShell>
  );
}
