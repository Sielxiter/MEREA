"use client";

import { useEffect, useState } from "react";
import { User, Plus, Trash2, X } from "lucide-react";
import { useAuth } from "../../state/AuthProvider";
import { getUsers, addUser, deleteUser, type User as UserType } from "../../state/auth";
import { getAllPackages, type ClientPackage } from "../../state/packages-db";

export default function AdminClientsPage() {
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [packages, setPackages] = useState<ClientPackage[]>([]);
  const [clients, setClients] = useState<UserType[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newClient, setNewClient] = useState({ name: "", username: "", password: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    setMounted(true);
    setPackages(getAllPackages());
    setClients(getUsers().filter((u) => u.role === "client"));
  }, []);

  const handleAddClient = () => {
    setError("");
    if (!newClient.name || !newClient.username || !newClient.password) {
      setError("All fields are required");
      return;
    }
    const allUsers = getUsers();
    if (allUsers.some((u) => u.username === newClient.username)) {
      setError("Username already exists");
      return;
    }
    const created = addUser({
      name: newClient.name,
      username: newClient.username,
      password: newClient.password,
      role: "client",
    });
    setClients([...clients, created]);
    setNewClient({ name: "", username: "", password: "" });
    setShowAddForm(false);
  };

  const handleDeleteClient = (clientId: string) => {
    deleteUser(clientId);
    setClients(clients.filter((c) => c.id !== clientId));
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
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Clients</h1>
          <p className="mt-1 text-sm text-zinc-500">Overview of all registered clients</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-blue-500/30 transition-all hover:from-blue-600 hover:to-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Client
        </button>
      </div>

      {/* Add Client Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Add New Client</h2>
              <button onClick={() => setShowAddForm(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Full Name</label>
                <input
                  type="text"
                  value={newClient.name}
                  onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  placeholder="e.g., John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Username</label>
                <input
                  type="text"
                  value={newClient.username}
                  onChange={(e) => setNewClient({ ...newClient, username: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  placeholder="e.g., johndoe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Password</label>
                <input
                  type="text"
                  value={newClient.password}
                  onChange={(e) => setNewClient({ ...newClient, password: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  placeholder="e.g., password123"
                />
              </div>
              {error && (
                <p className="text-sm text-red-500">{error}</p>
              )}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleAddClient}
                  className="flex-1 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600"
                >
                  Add Client
                </button>
                <button
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Total Clients</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-white">{clients.length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Total Packages</p>
          <p className="text-2xl font-bold text-blue-500">{packages.length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Avg Packages/Client</p>
          <p className="text-2xl font-bold text-emerald-500">{(packages.length / clients.length).toFixed(1)}</p>
        </div>
      </div>

      {/* Clients List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clients.map((client) => {
          const clientPackages = packages.filter((p) => p.clientId === client.id);
          const pendingCount = clientPackages.filter((p) => p.status === "pending").length;
          const assignedCount = clientPackages.filter((p) => p.status === "assigned").length;
          const totalWeight = clientPackages.reduce((s, p) => s + p.weight, 0);

          return (
            <div key={client.id} className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-xl font-bold text-white">
                  {client.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-900 dark:text-white">{client.name}</h3>
                  <p className="text-sm text-zinc-500">@{client.username}</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
                  <p className="text-xs text-zinc-500">Total Packages</p>
                  <p className="text-lg font-bold text-zinc-900 dark:text-white">{clientPackages.length}</p>
                </div>
                <div className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800">
                  <p className="text-xs text-zinc-500">Total Weight</p>
                  <p className="text-lg font-bold text-zinc-900 dark:text-white">{totalWeight} kg</p>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                  {pendingCount} pending
                </span>
                <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                  {assignedCount} assigned
                </span>
              </div>

              {/* Recent Packages */}
              {clientPackages.length > 0 && (
                <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                  <p className="mb-2 text-xs font-medium text-zinc-500">Recent Packages</p>
                  <div className="space-y-2">
                    {clientPackages.slice(0, 3).map((pkg) => (
                      <div key={pkg.id} className="flex items-center justify-between text-sm">
                        <span className="text-zinc-600 dark:text-zinc-400">Package #{pkg.id}</span>
                        <span className={`text-xs ${
                          pkg.status === "pending" ? "text-amber-500" : "text-blue-500"
                        }`}>
                          {pkg.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Login Credentials Reference */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
          <User className="h-5 w-5 text-purple-500" />
          Login Credentials
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Name</th>
                <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Username</th>
                <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Password</th>
                <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Role</th>
                <th className="px-4 py-2 text-right text-xs font-semibold uppercase text-zinc-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {getUsers().map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">{u.name}</td>
                  <td className="px-4 py-3">
                    <code className="rounded bg-zinc-100 px-2 py-1 text-sm dark:bg-zinc-800">{u.username}</code>
                  </td>
                  <td className="px-4 py-3">
                    <code className="rounded bg-zinc-100 px-2 py-1 text-sm dark:bg-zinc-800">{u.password}</code>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      u.role === "admin" 
                        ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                        : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role === "client" && (
                      <button
                        onClick={() => handleDeleteClient(u.id)}
                        className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
