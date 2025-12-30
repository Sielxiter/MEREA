"use client";

import { useEffect, useMemo, useState } from "react";
import { Truck, Plus, Trash2, Edit2 } from "lucide-react";
import { useAuth } from "../../state/AuthProvider";
import { useAppState } from "../../state/AppStateProvider";
import type { Vehicle } from "../../state/types";

export default function AdminTrucksPage() {
  const { user } = useAuth();
  const { state, actions } = useAppState();
  const [mounted, setMounted] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [newTruck, setNewTruck] = useState({
    name: "",
    capacity_weight: 200,
    capacity_volume: 30,
    cost_per_km: 2,
    base_depot_id: 0,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const enabledCities = useMemo(() => state.cities.filter((c) => c.enabled), [state.cities]);
  const cityOptions = enabledCities.length ? enabledCities : [{ id: 0, name: "Casablanca" }];

  const handleAddTruck = () => {
    const nextId = (state.vehicles.at(-1)?.id ?? 0) + 1;
    const vehicle: Vehicle = {
      id: nextId,
      name: newTruck.name || `Truck ${nextId}`,
      capacity_weight: newTruck.capacity_weight,
      capacity_volume: newTruck.capacity_volume,
      cost_per_km: newTruck.cost_per_km,
      base_depot_id: newTruck.base_depot_id,
    };
    actions.setVehicles([...state.vehicles, vehicle]);
    setShowForm(false);
    setNewTruck({ name: "", capacity_weight: 200, capacity_volume: 30, cost_per_km: 2, base_depot_id: 0 });
  };

  const handleDelete = (id: number) => {
    actions.setVehicles(state.vehicles.filter((v) => v.id !== id));
  };

  const handleUpdate = (id: number, patch: Partial<Vehicle>) => {
    actions.setVehicles(state.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)));
    setEditingId(null);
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
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Trucks</h1>
          <p className="mt-1 text-sm text-zinc-500">Manage your fleet of delivery vehicles</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-emerald-500/30 transition-all hover:from-emerald-600 hover:to-teal-700"
        >
          <Plus className="h-4 w-4" />
          Add Truck
        </button>
      </div>

      {/* Add Truck Form */}
      {showForm && (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-white">Add New Truck</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Name</label>
              <input
                type="text"
                value={newTruck.name}
                onChange={(e) => setNewTruck({ ...newTruck, name: e.target.value })}
                placeholder="e.g., Truck 4"
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Weight Capacity (kg)</label>
              <input
                type="number"
                value={newTruck.capacity_weight}
                onChange={(e) => setNewTruck({ ...newTruck, capacity_weight: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Volume Capacity (m³)</label>
              <input
                type="number"
                value={newTruck.capacity_volume}
                onChange={(e) => setNewTruck({ ...newTruck, capacity_volume: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Cost per km (€)</label>
              <input
                type="number"
                step="0.1"
                value={newTruck.cost_per_km}
                onChange={(e) => setNewTruck({ ...newTruck, cost_per_km: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Base Depot</label>
              <select
                value={newTruck.base_depot_id}
                onChange={(e) => setNewTruck({ ...newTruck, base_depot_id: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              >
                {cityOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={handleAddTruck}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              Add Truck
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Total Trucks</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-white">{state.vehicles.length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Total Weight Capacity</p>
          <p className="text-2xl font-bold text-emerald-500">{state.vehicles.reduce((s, v) => s + v.capacity_weight, 0)} kg</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Total Volume Capacity</p>
          <p className="text-2xl font-bold text-blue-500">{state.vehicles.reduce((s, v) => s + v.capacity_volume, 0)} m³</p>
        </div>
      </div>

      {/* Trucks Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {state.vehicles.map((truck) => {
          const depotCity = cityOptions.find((c) => c.id === truck.base_depot_id);
          return (
            <div key={truck.id} className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600">
                    <Truck className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-zinc-900 dark:text-white">{truck.name || `Truck ${truck.id}`}</h3>
                    <p className="text-xs text-zinc-500">ID: {truck.id}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(truck.id)}
                  className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
                  <p className="text-xs text-zinc-500">Weight Capacity</p>
                  <p className="font-semibold text-zinc-900 dark:text-white">{truck.capacity_weight} kg</p>
                </div>
                <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
                  <p className="text-xs text-zinc-500">Volume Capacity</p>
                  <p className="font-semibold text-zinc-900 dark:text-white">{truck.capacity_volume} m³</p>
                </div>
                <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
                  <p className="text-xs text-zinc-500">Cost per km</p>
                  <p className="font-semibold text-zinc-900 dark:text-white">€{truck.cost_per_km}</p>
                </div>
                <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
                  <p className="text-xs text-zinc-500">Base Depot</p>
                  <p className="font-semibold text-zinc-900 dark:text-white">{depotCity?.name || `City ${truck.base_depot_id}`}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {state.vehicles.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white py-16 dark:border-zinc-800 dark:bg-zinc-900">
          <Truck className="h-16 w-16 text-zinc-300 dark:text-zinc-700" />
          <p className="mt-4 text-sm text-zinc-500">No trucks configured. Add your first truck to get started.</p>
        </div>
      )}
    </div>
  );
}
