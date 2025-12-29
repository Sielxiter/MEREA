"use client";

import { useMemo } from "react";

import { useAppState } from "../state/AppStateProvider";
import type { Vehicle } from "../state/types";
import { WizardNavButtons, WizardShell } from "../wizard/WizardShell";

function toNumber(value: string, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export default function TrucksPage() {
  const { state, actions } = useAppState();

  const cityOptions = useMemo(() => {
    return state.cities.filter((c) => c.enabled).map((c) => ({ id: c.id, name: c.name }));
  }, [state.cities]);

  function updateVehicle(id: number, patch: Partial<Vehicle>) {
    actions.setVehicles(state.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  }

  function addVehicle() {
    const nextId = (state.vehicles.at(-1)?.id ?? 0) + 1;
    actions.setVehicles([
      ...state.vehicles,
      {
        id: nextId,
        name: `Truck ${nextId}`,
        capacity_weight: 200,
        capacity_volume: 30,
        cost_per_km: 2,
        base_depot_id: 0,
      },
    ]);
  }

  return (
    <WizardShell>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <section className="rounded-xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Trucks</h2>
            <button
              type="button"
              className="rounded-md border border-black/10 px-3 py-1 text-sm hover:bg-black/4 dark:border-white/15 dark:hover:bg-white/10"
              onClick={addVehicle}
            >
              Add truck
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {state.vehicles.map((v) => (
              <div key={v.id} className="rounded-lg border border-black/10 p-4 dark:border-white/15">
                <div className="flex items-center justify-between">
                  <div className="font-medium">#{v.id}</div>
                  <button
                    type="button"
                    className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                    onClick={() => actions.setVehicles(state.vehicles.filter((x) => x.id !== v.id))}
                  >
                    Delete
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <label className="text-xs text-zinc-600 dark:text-zinc-400">
                    Name
                    <input
                      className="mt-1 w-full rounded-md border border-black/10 bg-transparent px-2 py-1 text-sm dark:border-white/15"
                      value={v.name ?? ""}
                      onChange={(e) => updateVehicle(v.id, { name: e.target.value })}
                    />
                  </label>

                  <label className="text-xs text-zinc-600 dark:text-zinc-400">
                    Cost/km
                    <input
                      className="mt-1 w-full rounded-md border border-black/10 bg-transparent px-2 py-1 text-sm dark:border-white/15"
                      value={v.cost_per_km}
                      onChange={(e) => updateVehicle(v.id, { cost_per_km: toNumber(e.target.value, 2) })}
                    />
                  </label>

                  <label className="text-xs text-zinc-600 dark:text-zinc-400">
                    Capacity weight
                    <input
                      className="mt-1 w-full rounded-md border border-black/10 bg-transparent px-2 py-1 text-sm dark:border-white/15"
                      value={v.capacity_weight}
                      onChange={(e) => updateVehicle(v.id, { capacity_weight: toNumber(e.target.value, 200) })}
                    />
                  </label>

                  <label className="text-xs text-zinc-600 dark:text-zinc-400">
                    Capacity volume
                    <input
                      className="mt-1 w-full rounded-md border border-black/10 bg-transparent px-2 py-1 text-sm dark:border-white/15"
                      value={v.capacity_volume}
                      onChange={(e) => updateVehicle(v.id, { capacity_volume: toNumber(e.target.value, 30) })}
                    />
                  </label>

                  <label className="col-span-2 text-xs text-zinc-600 dark:text-zinc-400">
                    Base depot
                    <select
                      className="mt-1 w-full rounded-md border border-black/10 bg-transparent px-2 py-2 text-sm dark:border-white/15"
                      value={v.base_depot_id}
                      onChange={(e) => updateVehicle(v.id, { base_depot_id: Number(e.target.value) })}
                    >
                      {cityOptions.length === 0 ? <option value={0}>0</option> : null}
                      {cityOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id} — {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <WizardNavButtons backHref="/" nextHref="/packages" nextDisabled={state.vehicles.length === 0} />
        </section>

        <aside className="rounded-xl border border-black/10 bg-white p-5 text-sm text-zinc-600 dark:border-white/15 dark:bg-black dark:text-zinc-400">
          <div className="font-medium text-foreground">Tip</div>
          <p className="mt-2">
            Keep capacities realistic. Later, the Settings step will warn if total package load exceeds total fleet capacity.
          </p>
          <button
            type="button"
            className="mt-4 w-full rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
            onClick={actions.loadDemo}
          >
            Preset demo scenario
          </button>
        </aside>
      </div>
    </WizardShell>
  );
}
