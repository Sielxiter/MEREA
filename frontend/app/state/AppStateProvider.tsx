"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

import { loadState, saveState } from "./storage";
import type { Algorithm, AppState, City, Package, SolveResponse, Vehicle } from "./types";

const DEFAULT_STATE: AppState = {
  apiBase: process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000",
  datasetLoaded: false,
  cities: [],
  distanceMatrix: [],
  vehicles: [
    { id: 1, name: "Truck 1", capacity_weight: 200, capacity_volume: 30, cost_per_km: 2, base_depot_id: 0 },
    { id: 2, name: "Truck 2", capacity_weight: 200, capacity_volume: 30, cost_per_km: 2, base_depot_id: 0 },
  ],
  packages: [
    { id: 1, origin_id: 0, destination_id: 1, weight: 10, volume: 2, priority: 1 },
    { id: 2, origin_id: 3, destination_id: 4, weight: 20, volume: 3, priority: 2 },
  ],
  algorithm: "ga",
  ga: { population: 60, generations: 200, mutationRate: 0.2 },
  tabu: { iterations: 300, tabuSize: 20, neighbors: 50 },
  exact: { maxPackages: 10, maxRouteCities: 9, maxVehicles: 4 },
  results: {},
};

type AppActions = {
  setVehicles(next: Vehicle[]): void;
  setPackages(next: Package[]): void;
  setCities(next: City[]): void;
  setCityEnabled(cityId: number, enabled: boolean): void;
  setAlgorithm(algo: Algorithm): void;
  setApiBase(apiBase: string): void;
  setDataset(cities: Omit<City, "enabled">[], distanceMatrix: number[][]): void;
  setResult(algo: Algorithm, result: SolveResponse): void;
  loadDemo(): void;
  resetResults(): void;
};

type Ctx = {
  state: AppState;
  actions: AppActions;
};

const AppStateContext = createContext<Ctx | null>(null);

function withEnabledFlag(cities: Omit<City, "enabled">[]): City[] {
  return cities.map((c) => ({ ...c, enabled: true }));
}

function ensureCitiesEnabled(cities: City[], requiredIds: Set<number>): City[] {
  if (!cities.length || requiredIds.size === 0) return cities;
  return cities.map((c) => (requiredIds.has(c.id) ? { ...c, enabled: true } : c));
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  // IMPORTANT for Next.js hydration:
  // - Server render cannot read localStorage, so it uses DEFAULT_STATE.
  // - First client render must match the server HTML to avoid hydration errors.
  // Therefore we rehydrate from localStorage *after* mount.
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [rehydrated, setRehydrated] = useState(false);

  useEffect(() => {
    const loaded = loadState<AppState>();
    if (loaded) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState((s) => ({ ...s, ...loaded }));
    }
    setRehydrated(true);
  }, []);

  useEffect(() => {
    if (!rehydrated) return;
    saveState(state);
  }, [rehydrated, state]);

  const actions = useMemo<AppActions>(() => {
    return {
      setVehicles(next) {
        setState((s) => {
          const required = new Set<number>();
          next.forEach((v) => required.add(v.base_depot_id));
          s.packages.forEach((p) => {
            required.add(p.origin_id);
            required.add(p.destination_id);
          });
          return { ...s, vehicles: next, cities: ensureCitiesEnabled(s.cities, required) };
        });
      },
      setPackages(next) {
        setState((s) => {
          const required = new Set<number>();
          s.vehicles.forEach((v) => required.add(v.base_depot_id));
          next.forEach((p) => {
            required.add(p.origin_id);
            required.add(p.destination_id);
          });
          return { ...s, packages: next, cities: ensureCitiesEnabled(s.cities, required) };
        });
      },
      setCities(next) {
        setState((s) => ({ ...s, cities: next }));
      },
      setCityEnabled(cityId, enabled) {
        setState((s) => ({
          ...s,
          cities: s.cities.map((c) => (c.id === cityId ? { ...c, enabled } : c)),
        }));
      },
      setAlgorithm(algo) {
        setState((s) => ({ ...s, algorithm: algo }));
      },
      setApiBase(apiBase) {
        setState((s) => ({ ...s, apiBase }));
      },
      setDataset(rawCities, distanceMatrix) {
        setState((s) => ({
          ...s,
          datasetLoaded: true,
          cities: withEnabledFlag(rawCities),
          distanceMatrix,
        }));
      },
      setResult(algo, result) {
        setState((s) => ({
          ...s,
          results: { ...s.results, [algo]: result, lastAlgorithm: algo },
        }));
      },
      loadDemo() {
        setState((s) => ({
          ...s,
          vehicles: [
            { id: 1, name: "Truck 1", capacity_weight: 200, capacity_volume: 30, cost_per_km: 2, base_depot_id: 0 },
            { id: 2, name: "Truck 2", capacity_weight: 200, capacity_volume: 30, cost_per_km: 2, base_depot_id: 0 },
            { id: 3, name: "Truck 3", capacity_weight: 150, capacity_volume: 20, cost_per_km: 1.8, base_depot_id: 0 },
          ],
          packages: [
            { id: 1, origin_id: 0, destination_id: 1, weight: 10, volume: 2, priority: 1 },
            { id: 2, origin_id: 3, destination_id: 4, weight: 20, volume: 3, priority: 2 },
            { id: 3, origin_id: 5, destination_id: 0, weight: 15, volume: 2, priority: 1 },
            { id: 4, origin_id: 2, destination_id: 7, weight: 25, volume: 4, priority: 3 },
            { id: 5, origin_id: 11, destination_id: 10, weight: 8, volume: 1, priority: 1 },
          ],
        }));
      },
      resetResults() {
        setState((s) => ({ ...s, results: {} }));
      },
    };
  }, []);

  return <AppStateContext.Provider value={{ state, actions }}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("AppStateProvider missing");
  return ctx;
}
