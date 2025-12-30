"use client";

import { useEffect, useMemo, useState } from "react";
import { Package, Plus, Trash2, Search, Edit2, Check, X } from "lucide-react";
import { useAuth } from "../../state/AuthProvider";
import { getAllPackages, addPackage, deletePackage, updatePackage, type ClientPackage } from "../../state/packages-db";
import { useAppState } from "../../state/AppStateProvider";
import { USERS } from "../../state/auth";

export default function AdminPackagesPage() {
  const { user } = useAuth();
  const { state } = useAppState();
  const [packages, setPackages] = useState<ClientPackage[]>([]);
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState("");
  const [filterClient, setFilterClient] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // New package form state
  const [newPkg, setNewPkg] = useState({
    origin_id: 0,
    destination_id: 1,
    weight: 10,
    volume: 2,
    priority: 1,
    clientId: "client1",
  });

  useEffect(() => {
    setMounted(true);
    setPackages(getAllPackages());
  }, []);

  const enabledCities = useMemo(() => state.cities.filter((c) => c.enabled), [state.cities]);
  const cityOptions = enabledCities.length ? enabledCities : [{ id: 0, name: "Casablanca" }, { id: 1, name: "Rabat" }];
  const clients = USERS.filter((u) => u.role === "client");

  const filteredPackages = packages.filter((pkg) => {
    if (filterClient && pkg.clientId !== filterClient) return false;
    if (filterStatus && pkg.status !== filterStatus) return false;
    if (search) {
      const searchLower = search.toLowerCase();
      return (
        pkg.id.toString().includes(search) ||
        pkg.clientName.toLowerCase().includes(searchLower) ||
        pkg.status.includes(searchLower)
      );
    }
    return true;
  });

  const handleAddPackage = () => {
    const client = clients.find((c) => c.id === newPkg.clientId);
    if (!client) return;
    const created = addPackage({
      origin_id: newPkg.origin_id,
      destination_id: newPkg.destination_id,
      weight: newPkg.weight,
      volume: newPkg.volume,
      priority: newPkg.priority,
      clientId: client.id,
      clientName: client.name,
      status: "pending",
    });
    setPackages([...packages, created]);
    setShowForm(false);
    setNewPkg({ origin_id: 0, destination_id: 1, weight: 10, volume: 2, priority: 1, clientId: "client1" });
  };

  const handleDelete = (id: number) => {
    deletePackage(id);
    setPackages(packages.filter((p) => p.id !== id));
  };

  const handleUpdate = (id: number, patch: Partial<ClientPackage>) => {
    updatePackage(id, patch);
    setPackages(packages.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  // Redirect non-admin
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
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">All Packages</h1>
          <p className="mt-1 text-sm text-zinc-500">Manage all client packages</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-blue-500/30 transition-all hover:from-blue-600 hover:to-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Package
        </button>
      </div>

      {/* Add Package Form */}
      {showForm && (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-white">Add New Package</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Client</label>
              <select
                value={newPkg.clientId}
                onChange={(e) => setNewPkg({ ...newPkg, clientId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Origin</label>
              <select
                value={newPkg.origin_id}
                onChange={(e) => setNewPkg({ ...newPkg, origin_id: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              >
                {cityOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Destination</label>
              <select
                value={newPkg.destination_id}
                onChange={(e) => setNewPkg({ ...newPkg, destination_id: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              >
                {cityOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Weight (kg)</label>
              <input
                type="number"
                value={newPkg.weight}
                onChange={(e) => setNewPkg({ ...newPkg, weight: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Volume (m³)</label>
              <input
                type="number"
                value={newPkg.volume}
                onChange={(e) => setNewPkg({ ...newPkg, volume: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Priority</label>
              <select
                value={newPkg.priority}
                onChange={(e) => setNewPkg({ ...newPkg, priority: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              >
                <option value={1}>Low</option>
                <option value={2}>Medium</option>
                <option value={3}>High</option>
              </select>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={handleAddPackage}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600"
            >
              Add Package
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

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search packages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
          />
        </div>
        <select
          value={filterClient}
          onChange={(e) => setFilterClient(e.target.value)}
          className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
        >
          <option value="">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="assigned">Assigned</option>
          <option value="in-transit">In Transit</option>
          <option value="delivered">Delivered</option>
        </select>
      </div>

      {/* Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Total Packages</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-white">{packages.length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Pending</p>
          <p className="text-2xl font-bold text-amber-500">{packages.filter(p => p.status === "pending").length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Assigned</p>
          <p className="text-2xl font-bold text-blue-500">{packages.filter(p => p.status === "assigned").length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Total Weight</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-white">{packages.reduce((s, p) => s + p.weight, 0)} kg</p>
        </div>
      </div>

      {/* Packages Table */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/50">
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">ID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Client</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Origin</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Destination</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Weight</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Priority</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-zinc-500">Status</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-zinc-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {filteredPackages.map((pkg) => {
              const originCity = cityOptions.find((c) => c.id === pkg.origin_id);
              const destCity = cityOptions.find((c) => c.id === pkg.destination_id);
              return (
                <tr key={pkg.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <td className="px-4 py-3 text-sm font-medium text-zinc-900 dark:text-white">#{pkg.id}</td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-zinc-900 dark:text-white">{pkg.clientName}</p>
                    <p className="text-xs text-zinc-500">{pkg.clientId}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{originCity?.name || `City ${pkg.origin_id}`}</td>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{destCity?.name || `City ${pkg.destination_id}`}</td>
                  <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{pkg.weight} kg</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      pkg.priority === 3 ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                      pkg.priority === 2 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                      "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}>
                      {pkg.priority === 3 ? "High" : pkg.priority === 2 ? "Medium" : "Low"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      pkg.status === "pending" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                      pkg.status === "assigned" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
                      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                    }`}>
                      {pkg.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(pkg.id)}
                      className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredPackages.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-zinc-300 dark:text-zinc-700" />
            <p className="mt-4 text-sm text-zinc-500">No packages found</p>
          </div>
        )}
      </div>
    </div>
  );
}
