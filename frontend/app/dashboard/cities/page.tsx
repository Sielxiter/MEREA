"use client";

import { useEffect, useMemo, useState } from "react";
import { MapPin, Search, Check, X } from "lucide-react";
import { useAuth } from "../../state/AuthProvider";
import { useAppState } from "../../state/AppStateProvider";

export default function AdminCitiesPage() {
  const { user } = useAuth();
  const { state, actions } = useAppState();
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!state.datasetLoaded && mounted) {
      loadMorocco();
    }
  }, [state.datasetLoaded, mounted]);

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

  const filteredCities = state.cities.filter((city) => {
    if (!search) return true;
    return city.name.toLowerCase().includes(search.toLowerCase()) || city.id.toString().includes(search);
  });

  const enabledCount = state.cities.filter((c) => c.enabled).length;

  const toggleCity = (cityId: number, enabled: boolean) => {
    actions.setCityEnabled(cityId, enabled);
  };

  const toggleAll = (enabled: boolean) => {
    const updated = state.cities.map((c) => ({ ...c, enabled }));
    actions.setCities(updated);
  };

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Cities</h1>
          <p className="mt-1 text-sm text-zinc-500">Manage available delivery locations in Morocco</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => toggleAll(true)}
            className="flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Check className="h-4 w-4" />
            Enable All
          </button>
          <button
            onClick={() => toggleAll(false)}
            className="flex items-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
            Disable All
          </button>
        </div>
      </div>

      {/* Status */}
      {loading && (
        <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-700 dark:bg-blue-900/20 dark:text-blue-400">
          Loading Morocco dataset...
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
          {error}
          <button onClick={loadMorocco} className="ml-2 underline">Retry</button>
        </div>
      )}

      {/* Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Total Cities</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-white">{state.cities.length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Enabled</p>
          <p className="text-2xl font-bold text-emerald-500">{enabledCount}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Disabled</p>
          <p className="text-2xl font-bold text-zinc-400">{state.cities.length - enabledCount}</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          placeholder="Search cities..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
        />
      </div>

      {/* Cities Grid */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredCities.map((city) => (
          <div
            key={city.id}
            className={`flex items-center justify-between rounded-lg border p-4 transition-all ${
              city.enabled
                ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-900/20"
                : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                city.enabled ? "bg-emerald-100 dark:bg-emerald-900/50" : "bg-zinc-100 dark:bg-zinc-800"
              }`}>
                <MapPin className={`h-5 w-5 ${city.enabled ? "text-emerald-600" : "text-zinc-400"}`} />
              </div>
              <div>
                <p className={`font-medium ${city.enabled ? "text-zinc-900 dark:text-white" : "text-zinc-500"}`}>
                  {city.name}
                </p>
                <p className="text-xs text-zinc-500">ID: {city.id}</p>
              </div>
            </div>
            <button
              onClick={() => toggleCity(city.id, !city.enabled)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                city.enabled
                  ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-400"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
              }`}
            >
              {city.enabled ? "Enabled" : "Disabled"}
            </button>
          </div>
        ))}
      </div>

      {filteredCities.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white py-16 dark:border-zinc-800 dark:bg-zinc-900">
          <MapPin className="h-16 w-16 text-zinc-300 dark:text-zinc-700" />
          <p className="mt-4 text-sm text-zinc-500">No cities found</p>
        </div>
      )}
    </div>
  );
}
