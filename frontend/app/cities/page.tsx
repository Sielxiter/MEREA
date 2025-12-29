"use client";

import { useEffect, useMemo, useState } from "react";

import { useAppState } from "../state/AppStateProvider";
import { WizardNavButtons, WizardShell } from "../wizard/WizardShell";

export default function CitiesPage() {
  const { state, actions } = useAppState();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (state.datasetLoaded) return;
      setLoading(true);
      setError(null);
      try {
        const r = await fetch(`${state.apiBase}/datasets/morocco`);
        if (!r.ok) throw new Error(`Dataset error: ${r.status}`);
        const data = await r.json();
        if (cancelled) return;
        actions.setDataset(data.cities ?? [], data.distance_matrix ?? []);
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : "Failed to load dataset");
      } finally {
        if (cancelled) return;
        setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [actions, state.apiBase, state.datasetLoaded]);

  const enabledCount = useMemo(() => state.cities.filter((c) => c.enabled).length, [state.cities]);

  const requiredCityIds = useMemo(() => {
    const ids = new Set<number>();
    // Keep vehicles' base depots always enabled.
    state.vehicles.forEach((v) => ids.add(v.base_depot_id));
    // Keep package endpoints enabled (origin + destination).
    state.packages.forEach((p) => {
      ids.add(p.origin_id);
      ids.add(p.destination_id);
    });
    return ids;
  }, [state.packages, state.vehicles]);

  useEffect(() => {
    // Auto-heal: if a required city is disabled, re-enable it.
    if (!state.cities.length) return;
    for (const id of requiredCityIds) {
      const c = state.cities.find((x) => x.id === id);
      if (c && !c.enabled) actions.setCityEnabled(id, true);
    }
  }, [actions, requiredCityIds, state.cities]);

  return (
    <WizardShell>
      <section className="rounded-xl border border-black/10 bg-white p-5 dark:border-white/15 dark:bg-black">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Cities / Depots</h2>
          <div className="text-sm text-zinc-600 dark:text-zinc-400">Enabled: {enabledCount}/{state.cities.length}</div>
        </div>

        {error ? (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">Loading dataset…</div>
        ) : null}

        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
          {state.cities.map((c) => (
            
            <label
              key={c.id}
              className="flex items-center justify-between gap-4 rounded-lg border border-black/10 px-4 py-3 text-sm dark:border-white/15"
            >
              <div>
                <div className="font-medium">
                  {c.id} — {c.name}
                </div>
                <div className="text-xs text-zinc-500">
                  {typeof c.lat === "number" && typeof c.lng === "number" ? `(${c.lat.toFixed(2)}, ${c.lng.toFixed(2)})` : "(no coords)"}
                </div>
              </div>

              <input
                type="checkbox"
                checked={c.enabled}
                disabled={requiredCityIds.has(c.id)}
                onChange={(e) => actions.setCityEnabled(c.id, e.target.checked)}
                className="h-4 w-4"
              />
            </label>
          ))}
        </div>

        <div className="mt-4 text-xs text-zinc-500">
          Cities referenced by trucks/packages are locked on (auto-enabled) so destinations always remain selectable.
        </div>

        <WizardNavButtons backHref="/packages" nextHref="/settings" nextDisabled={!state.datasetLoaded || enabledCount < 2} />
      </section>
    </WizardShell>
  );
}
