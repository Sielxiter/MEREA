"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAppState } from "./state/AppStateProvider";
import { WizardNavButtons, WizardShell } from "./wizard/WizardShell";

export default function HomePage() {
  const { state, actions } = useAppState();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  async function loadMorocco() {
    setError(null);
    setLoading(true);
    try {
      const r = await fetch(`${state.apiBase}/datasets/morocco`);
      if (!r.ok) throw new Error(`Dataset error: ${r.status}`);
      const data = await r.json();
      actions.setDataset(data.cities ?? [], data.distance_matrix ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load dataset");
    } finally {
      setLoading(false);
    }
  }

  // Delay dataset status until after hydration to avoid mismatch.
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (state.datasetLoaded) return;
    void loadMorocco();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.datasetLoaded, state.apiBase]);

  return (
    <WizardShell>
      <section className="rounded-xl border border-black/10 bg-white p-6 dark:border-white/15 dark:bg-black">
        <h2 className="text-xl font-semibold">Transport & Colis</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Planifiez des tournées (VRP) sur la carte du Maroc.</p>

        {mounted ? (
          <div className="mt-3 text-xs text-zinc-500">
            Dataset: {state.datasetLoaded ? "ready" : loading ? "loading…" : "not loaded"} · Cities: {state.cities.length}
          </div>
        ) : null}

        {error ? (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/trucks"
            className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
          >
            Start wizard
          </Link>
          <Link
            href="/results"
            className="rounded-md border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/4 dark:border-white/15 dark:hover:bg-white/10"
          >
            View last results
          </Link>
        </div>

        <WizardNavButtons nextHref="/trucks" />
      </section>
    </WizardShell>
  );
}
