"use client";

import { useEffect, useMemo, useState } from "react";
import { Settings, Play, Loader2, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../state/AuthProvider";
import { useAppState } from "../../state/AppStateProvider";
import { getAllPackages, saveAllPackages, saveSolution, type ClientPackage } from "../../state/packages-db";
import type { Algorithm, SolveResponse, SolutionOut } from "../../state/types";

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

export default function OptimizePage() {
  const { user } = useAuth();
  const { state, actions } = useAppState();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  const [algorithm, setAlgorithm] = useState<"ga" | "tabu">("ga");
  const [gaGenerations, setGaGenerations] = useState(200);
  const [gaPopulation, setGaPopulation] = useState(60);
  const [tabuIterations, setTabuIterations] = useState(500);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [packages, setPackages] = useState<ClientPackage[]>([]);

  useEffect(() => {
    setMounted(true);
    setPackages(getAllPackages());
  }, []);

  const enabledCities = useMemo(() => state.cities.filter((c) => c.enabled).sort((a, b) => a.id - b.id), [state.cities]);
  const enabledCityIds = useMemo(() => new Set(enabledCities.map((c) => c.id)), [enabledCities]);

  // Use packages from our client database
  const validPackages = useMemo(() => {
    return packages.filter(
      (p) => enabledCityIds.has(p.origin_id) && enabledCityIds.has(p.destination_id)
    );
  }, [packages, enabledCityIds]);

  const validation = useMemo(() => {
    const issues: string[] = [];
    if (!state.datasetLoaded) issues.push("Dataset not loaded. Go to Cities page first.");
    if (enabledCityIds.size < 2) issues.push("Enable at least 2 cities.");
    if (state.vehicles.length === 0) issues.push("Add at least one truck.");
    if (validPackages.length === 0) issues.push("No valid packages to deliver.");

    state.vehicles.forEach((v, idx) => {
      if (!(v.capacity_weight > 0)) issues.push(`Truck #${idx + 1} capacity must be > 0.`);
      if (!enabledCityIds.has(v.base_depot_id)) issues.push(`Truck #${idx + 1} base depot city is disabled.`);
    });

    const totalWeight = validPackages.reduce((sum, p) => sum + p.weight, 0);
    const totalCapW = state.vehicles.reduce((sum, v) => sum + v.capacity_weight, 0);
    if (totalWeight > totalCapW) issues.push(`Total package weight (${totalWeight}) exceeds total capacity (${totalCapW}).`);

    return issues;
  }, [enabledCityIds, state.datasetLoaded, validPackages, state.vehicles]);

  async function runSolve() {
    setError(null);
    if (validation.length) {
      setError(validation[0]);
      return;
    }

    setRunning(true);
    try {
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
        packages: validPackages.map((p) => ({
          id: p.id,
          origin_id: oldToNew.get(p.origin_id) ?? 0,
          destination_id: oldToNew.get(p.destination_id) ?? 0,
          weight: p.weight,
          volume: p.volume,
          priority: p.priority,
        })),
      };

      let url = "";
      let body: Record<string, unknown> = { instance };

      if (algorithm === "ga") {
        url = `${state.apiBase}/solve/ga`;
        body = { instance, algorithm: "ga", config: { taille_population: gaPopulation, nb_generations: gaGenerations } };
      } else {
        url = `${state.apiBase}/solve/tabu`;
        body = { instance, algorithm: "tabu", nb_iterations: tabuIterations };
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

      const remapped: SolveResponse = {
        ...out,
        initial: out.initial ? remapSolutionCityIds(out.initial, newToOld) : out.initial,
        optimized: remapSolutionCityIds(out.optimized, newToOld),
      };

      actions.setResult(algorithm, remapped);

      // Save solution for clients to view
      saveSolution({
        routes: remapped.optimized.routes,
        vehicleStats: remapped.optimized.vehicle_stats,
        algorithm: algorithm,
        timestamp: new Date().toISOString(),
      });

      // Update package assignments
      const updatedPackages = packages.map((pkg) => {
        const stat = remapped.optimized.vehicle_stats.find((vs) => vs.delivered_package_ids.includes(pkg.id));
        if (stat) {
          return { ...pkg, status: "assigned" as const, assignedVehicleId: stat.vehicle_id };
        }
        return pkg;
      });
      saveAllPackages(updatedPackages);

      router.push("/dashboard/results");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to solve";
      if (msg.toLowerCase().includes("failed to fetch")) {
        setError(`Failed to reach backend at ${state.apiBase}. Make sure the backend is running.`);
      } else {
        setError(msg);
      }
    } finally {
      setRunning(false);
    }
  }

  if (mounted && user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-zinc-500">Access denied. Admin only.</p>
      </div>
    );
  }

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Optimize Routes</h1>
        <p className="mt-1 text-sm text-zinc-500">Configure and run optimization algorithms</p>
      </div>

      {/* Algorithm Selection */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
          <Settings className="h-5 w-5 text-blue-500" />
          Algorithm Selection
        </h2>

        <div className="flex gap-4">
          <button
            onClick={() => setAlgorithm("ga")}
            className={`flex-1 rounded-lg border-2 p-4 text-left transition-all ${
              algorithm === "ga"
                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800"
            }`}
          >
            <h3 className="font-semibold text-zinc-900 dark:text-white">Genetic Algorithm (GA)</h3>
            <p className="mt-1 text-sm text-zinc-500">Evolutionary optimization with populations and mutations</p>
          </button>
          <button
            onClick={() => setAlgorithm("tabu")}
            className={`flex-1 rounded-lg border-2 p-4 text-left transition-all ${
              algorithm === "tabu"
                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800"
            }`}
          >
            <h3 className="font-semibold text-zinc-900 dark:text-white">Tabu Search</h3>
            <p className="mt-1 text-sm text-zinc-500">Local search with memory to avoid cycling</p>
          </button>
        </div>

        {/* Parameters */}
        <div className="mt-6">
          <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Parameters</h3>
          {algorithm === "ga" ? (
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs text-zinc-500">Generations</label>
                <input
                  type="number"
                  value={gaGenerations}
                  onChange={(e) => setGaGenerations(Number(e.target.value))}
                  min={10}
                  step={10}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500">Population Size</label>
                <input
                  type="number"
                  value={gaPopulation}
                  onChange={(e) => setGaPopulation(Number(e.target.value))}
                  min={10}
                  step={10}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
            </div>
          ) : (
            <div className="mt-3 max-w-xs">
              <label className="block text-xs text-zinc-500">Iterations</label>
              <input
                type="number"
                value={tabuIterations}
                onChange={(e) => setTabuIterations(Number(e.target.value))}
                min={50}
                step={50}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>
          )}
        </div>
      </div>

      {/* Problem Summary */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-white">Problem Summary</h2>
        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800">
            <p className="text-xs text-zinc-500">Enabled Cities</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-white">{enabledCities.length}</p>
          </div>
          <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800">
            <p className="text-xs text-zinc-500">Trucks</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-white">{state.vehicles.length}</p>
          </div>
          <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800">
            <p className="text-xs text-zinc-500">Valid Packages</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-white">{validPackages.length}</p>
          </div>
          <div className="rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800">
            <p className="text-xs text-zinc-500">Total Weight</p>
            <p className="text-xl font-bold text-zinc-900 dark:text-white">{validPackages.reduce((s, p) => s + p.weight, 0)} kg</p>
          </div>
        </div>
      </div>

      {/* Validation Issues */}
      {validation.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-800 dark:bg-amber-900/20">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-amber-700 dark:text-amber-400">
            <AlertCircle className="h-5 w-5" />
            Validation Issues
          </h2>
          <ul className="space-y-2">
            {validation.map((issue, idx) => (
              <li key={idx} className="text-sm text-amber-600 dark:text-amber-500">• {issue}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Run Button */}
      <button
        onClick={runSolve}
        disabled={running || validation.length > 0}
        className={`flex w-full items-center justify-center gap-2 rounded-xl py-4 text-lg font-semibold transition-all ${
          running || validation.length > 0
            ? "cursor-not-allowed bg-zinc-200 text-zinc-500 dark:bg-zinc-800"
            : "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/30 hover:from-blue-600 hover:to-indigo-700"
        }`}
      >
        {running ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Optimizing...
          </>
        ) : (
          <>
            <Play className="h-5 w-5" />
            Run {algorithm.toUpperCase()} Optimization
          </>
        )}
      </button>
    </div>
  );
}
