"use client";

import { useEffect, useState } from "react";
import { Package, Truck, MapPin, BarChart3, Users, TrendingUp } from "lucide-react";
import { useAuth } from "../state/AuthProvider";
import { getAllPackages, getPackagesByClient, getSolution, type ClientPackage } from "../state/packages-db";

function StatCard({ icon: Icon, title, value, color, subtitle }: { icon: React.ElementType; title: string; value: string | number; color: string; subtitle?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{title}</p>
          <p className="mt-2 text-3xl font-bold text-zinc-900 dark:text-white">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-zinc-500">{subtitle}</p>}
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [packages, setPackages] = useState<ClientPackage[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (user?.role === "admin") {
      setPackages(getAllPackages());
    } else if (user?.id) {
      setPackages(getPackagesByClient(user.id));
    }
  }, [user]);

  const solution = mounted ? getSolution() : null;

  const stats = {
    totalPackages: packages.length,
    pendingPackages: packages.filter(p => p.status === "pending").length,
    assignedPackages: packages.filter(p => p.status === "assigned").length,
    totalWeight: packages.reduce((sum, p) => sum + p.weight, 0),
  };

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="rounded-xl border border-zinc-200 bg-gradient-to-r from-blue-500 to-indigo-600 p-6 text-white dark:border-zinc-800">
        <h1 className="text-2xl font-bold">Welcome back, {user?.name}!</h1>
        <p className="mt-1 text-blue-100">
          {user?.role === "admin" 
            ? "Manage packages, optimize routes, and monitor deliveries."
            : "Track your packages and view delivery routes."}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Package}
          title="Total Packages"
          value={stats.totalPackages}
          color="bg-gradient-to-br from-blue-500 to-blue-600"
          subtitle={user?.role === "admin" ? "All clients" : "Your packages"}
        />
        <StatCard
          icon={TrendingUp}
          title="Pending"
          value={stats.pendingPackages}
          color="bg-gradient-to-br from-amber-500 to-orange-500"
          subtitle="Awaiting optimization"
        />
        <StatCard
          icon={Truck}
          title="Assigned"
          value={stats.assignedPackages}
          color="bg-gradient-to-br from-emerald-500 to-teal-500"
          subtitle="To vehicles"
        />
        <StatCard
          icon={BarChart3}
          title="Total Weight"
          value={`${stats.totalWeight} kg`}
          color="bg-gradient-to-br from-purple-500 to-indigo-500"
        />
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Packages */}
        <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
            <Package className="h-5 w-5 text-blue-500" />
            Recent Packages
          </h2>
          <div className="mt-4 space-y-3">
            {packages.slice(0, 5).map((pkg) => (
              <div
                key={pkg.id}
                className="flex items-center justify-between rounded-lg border border-zinc-100 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-800/50"
              >
                <div>
                  <p className="font-medium text-zinc-900 dark:text-white">Package #{pkg.id}</p>
                  <p className="text-xs text-zinc-500">
                    {user?.role === "admin" && <span className="text-blue-500">{pkg.clientName} · </span>}
                    {pkg.weight}kg · Priority {pkg.priority}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-1 text-xs font-medium ${
                    pkg.status === "pending"
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                      : pkg.status === "assigned"
                      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                      : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                  }`}
                >
                  {pkg.status}
                </span>
              </div>
            ))}
            {packages.length === 0 && (
              <p className="text-center text-sm text-zinc-500 py-4">No packages yet</p>
            )}
          </div>
        </div>

        {/* Route Status */}
        <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
            <MapPin className="h-5 w-5 text-emerald-500" />
            Route Status
          </h2>
          <div className="mt-4">
            {solution ? (
              <div className="space-y-4">
                <div className="rounded-lg bg-emerald-50 p-4 dark:bg-emerald-900/20">
                  <p className="font-medium text-emerald-700 dark:text-emerald-400">Routes Optimized</p>
                  <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-500">
                    Algorithm: {solution.algorithm.toUpperCase()} · {Object.keys(solution.routes).length} active routes
                  </p>
                  <p className="text-xs text-emerald-500 mt-1">
                    Last updated: {new Date(solution.timestamp).toLocaleString()}
                  </p>
                </div>
                <div className="space-y-2">
                  {solution.vehicleStats.slice(0, 3).map((vs) => (
                    <div key={vs.vehicle_id} className="flex items-center justify-between rounded-lg border border-zinc-100 p-3 dark:border-zinc-800">
                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4 text-zinc-400" />
                        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Vehicle {vs.vehicle_id}</span>
                      </div>
                      <span className="text-sm text-zinc-500">{vs.distance_km.toFixed(1)} km · {vs.delivered_package_ids.length} pkgs</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <MapPin className="h-8 w-8 text-zinc-400" />
                </div>
                <p className="mt-4 text-sm text-zinc-500">No routes optimized yet</p>
                {user?.role === "admin" && (
                  <p className="mt-1 text-xs text-zinc-400">Go to Optimize to run an algorithm</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Admin: Client Overview */}
      {user?.role === "admin" && (
        <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
            <Users className="h-5 w-5 text-purple-500" />
            Client Overview
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {["client1", "client2", "client3"].map((clientId) => {
              const clientPkgs = packages.filter((p) => p.clientId === clientId);
              const clientName = clientPkgs[0]?.clientName || clientId;
              return (
                <div key={clientId} className="rounded-lg border border-zinc-100 p-4 dark:border-zinc-800">
                  <p className="font-medium text-zinc-900 dark:text-white">{clientName}</p>
                  <p className="text-sm text-zinc-500">{clientPkgs.length} packages</p>
                  <div className="mt-2 flex gap-2">
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                      {clientPkgs.filter((p) => p.status === "pending").length} pending
                    </span>
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                      {clientPkgs.filter((p) => p.status === "assigned").length} assigned
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
