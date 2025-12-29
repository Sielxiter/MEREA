"use client";

import { useMemo, useState } from "react";

import { useAppState } from "../state/AppStateProvider";
import type { Package } from "../state/types";
import { WizardNavButtons, WizardShell } from "../wizard/WizardShell";

function toNumber(value: string, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export default function PackagesPage() {
  const { state, actions } = useAppState();

  const [filterOrigin, setFilterOrigin] = useState<string>("");
  const [filterDest, setFilterDest] = useState<string>("");
  const [minWeight, setMinWeight] = useState<string>("");

  const enabledCities = useMemo(() => state.cities.filter((c) => c.enabled), [state.cities]);

  const filtered = useMemo(() => {
    return state.packages.filter((p) => {
      if (filterOrigin && String(p.origin_id) !== filterOrigin) return false;
      if (filterDest && String(p.destination_id) !== filterDest) return false;
      if (minWeight) {
        const n = Number(minWeight);
        if (Number.isFinite(n) && p.weight < n) return false;
      }
      return true;
    });
  }, [state.packages, filterOrigin, filterDest, minWeight]);

  function updatePackage(id: number, patch: Partial<Package>) {
    actions.setPackages(state.packages.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function addPackage() {
    const nextId = (state.packages.at(-1)?.id ?? 0) + 1;
    actions.setPackages([
      ...state.packages,
      { id: nextId, origin_id: 0, destination_id: 1, weight: 10, volume: 2, priority: 1 },
    ]);
  }

  const cityOptions = enabledCities.length ? enabledCities : [{ id: 0, name: "City 0" }];

  return (
    <WizardShell>
      <section className="rounded-xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Packages (Colis)</h2>
          <button
            type="button"
            className="rounded-md border border-black/10 px-3 py-1 text-sm hover:bg-black/4 dark:border-white/15 dark:hover:bg-white/10"
            onClick={addPackage}
          >
            Add package
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="text-xs text-zinc-600 dark:text-zinc-400">
            Filter by origin
            <select
              className="mt-1 w-full rounded-md border border-black/10 bg-transparent px-2 py-2 text-sm dark:border-white/15"
              value={filterOrigin}
              onChange={(e) => setFilterOrigin(e.target.value)}
            >
              <option value="">All</option>
              {cityOptions.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.id} — {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-zinc-600 dark:text-zinc-400">
            Filter by destination
            <select
              className="mt-1 w-full rounded-md border border-black/10 bg-transparent px-2 py-2 text-sm dark:border-white/15"
              value={filterDest}
              onChange={(e) => setFilterDest(e.target.value)}
            >
              <option value="">All</option>
              {cityOptions.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.id} — {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-zinc-600 dark:text-zinc-400">
            Min weight
            <input
              className="mt-1 w-full rounded-md border border-black/10 bg-transparent px-2 py-2 text-sm dark:border-white/15"
              value={minWeight}
              onChange={(e) => setMinWeight(e.target.value)}
              placeholder="e.g. 10"
            />
          </label>
        </div>

        <div className="mt-6 overflow-x-auto rounded-lg border border-black/10 dark:border-white/15">
          <table className="w-full text-left text-sm">
            <thead className="bg-black/5 text-xs uppercase text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Origin</th>
                <th className="px-3 py-2">Destination</th>
                <th className="px-3 py-2">Weight</th>
                <th className="px-3 py-2">Volume</th>
                <th className="px-3 py-2">Priority</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-t border-black/10 dark:border-white/15">
                  <td className="px-3 py-2 font-medium">{p.id}</td>
                  <td className="px-3 py-2">
                    <select
                      className="w-full rounded-md border border-black/10 bg-transparent px-2 py-1 text-sm dark:border-white/15"
                      value={p.origin_id}
                      onChange={(e) => updatePackage(p.id, { origin_id: Number(e.target.value) })}
                    >
                      {cityOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id} — {c.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      className="w-full rounded-md border border-black/10 bg-transparent px-2 py-1 text-sm dark:border-white/15"
                      value={p.destination_id}
                      onChange={(e) => updatePackage(p.id, { destination_id: Number(e.target.value) })}
                    >
                      {cityOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id} — {c.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      className="w-24 rounded-md border border-black/10 bg-transparent px-2 py-1 text-sm dark:border-white/15"
                      value={p.weight}
                      onChange={(e) => updatePackage(p.id, { weight: toNumber(e.target.value, p.weight) })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      className="w-24 rounded-md border border-black/10 bg-transparent px-2 py-1 text-sm dark:border-white/15"
                      value={p.volume}
                      onChange={(e) => updatePackage(p.id, { volume: toNumber(e.target.value, p.volume) })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      className="w-20 rounded-md border border-black/10 bg-transparent px-2 py-1 text-sm dark:border-white/15"
                      value={p.priority}
                      onChange={(e) => updatePackage(p.id, { priority: toNumber(e.target.value, p.priority) })}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                      onClick={() => actions.setPackages(state.packages.filter((x) => x.id !== p.id))}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3 text-xs text-zinc-500">
          Showing {filtered.length}/{state.packages.length} packages
        </div>

        <WizardNavButtons backHref="/trucks" nextHref="/cities" nextDisabled={state.packages.length === 0} />
      </section>
    </WizardShell>
  );
}
