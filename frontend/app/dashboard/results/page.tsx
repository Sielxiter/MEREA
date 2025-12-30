"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { BarChart3, Truck, MapPin, RotateCcw, FileText } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useAuth } from "../../state/AuthProvider";
import { useAppState } from "../../state/AppStateProvider";
import { getAllPackages, saveAllPackages } from "../../state/packages-db";

const LeafletRoutesMap = dynamic(() => import("../../results/LeafletRoutesMap").then((m) => m.LeafletRoutesMap), { ssr: false });

const ROUTE_COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7", "#14b8a6"];

export default function AdminResultsPage() {
  const { user } = useAuth();
  const { state, actions } = useAppState();
  const [mounted, setMounted] = useState(false);
  const [activeVehicleId, setActiveVehicleId] = useState<number | null>(null);
  const [hoverCityId, setHoverCityId] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const lastAlgo = state.results.lastAlgorithm;
  const resp = lastAlgo ? state.results[lastAlgo] : undefined;
  const sol = resp?.optimized;

  const enabledCities = useMemo(() => state.cities.filter((c) => c.enabled), [state.cities]);

  const routes = useMemo(() => {
    if (!sol?.routes) return [];
    return Object.entries(sol.routes).map(([k, path]) => ({ vehicleId: Number(k), path: path as number[] }));
  }, [sol]);

  const cityById = useMemo(() => {
    const m = new Map<number, (typeof state.cities)[number]>();
    state.cities.forEach((c) => m.set(c.id, c));
    return m;
  }, [state.cities]);

  const handleReset = () => {
    // Reset all packages to pending status
    const packages = getAllPackages();
    const resetPackages = packages.map((p) => ({
      ...p,
      status: "pending" as const,
      assignedVehicleId: undefined,
    }));
    saveAllPackages(resetPackages);

    // Clear stored solution
    if (typeof window !== "undefined") {
      localStorage.removeItem("vrp_last_solution");
    }

    // Reset results in app state
    actions.resetResults();

    // Force page refresh to update UI
    window.location.reload();
  };

  const exportPDF = () => {
    if (!sol) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(20);
    doc.setTextColor(37, 99, 235);
    doc.text("VRP Morocco - Optimization Report", pageWidth / 2, 20, { align: "center" });

    // Date
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth / 2, 28, { align: "center" });

    // Summary Section
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text("Summary", 14, 40);

    doc.setFontSize(11);
    doc.setTextColor(60);
    const summaryData = [
      ["Algorithm", String(sol.algorithm).toUpperCase()],
      ["Total Distance", `${Number(sol.distance_total ?? 0).toFixed(1)} km`],
      ["Total Cost", `€${Number(sol.cost_total ?? 0).toFixed(2)}`],
      ["Packages Delivered", `${sol.delivered_packages}/${sol.total_packages}`],
      ["Status", sol.is_valid ? "Valid" : "Invalid"],
    ];

    autoTable(doc, {
      startY: 45,
      head: [["Metric", "Value"]],
      body: summaryData,
      theme: "striped",
      headStyles: { fillColor: [37, 99, 235] },
      margin: { left: 14, right: 14 },
    });

    // Vehicle Statistics Section
    const finalY1 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text("Vehicle Statistics", 14, finalY1 + 15);

    const vehicleData = sol.vehicle_stats.map((vs) => [
      `Vehicle #${vs.vehicle_id}`,
      `${vs.distance_km.toFixed(1)} km`,
      `€${vs.cost_euros.toFixed(2)}`,
      `${vs.load_weight} kg`,
      `${vs.load_volume} m³`,
      vs.delivered_package_ids.length.toString(),
    ]);

    autoTable(doc, {
      startY: finalY1 + 20,
      head: [["Vehicle", "Distance", "Cost", "Weight", "Volume", "Packages"]],
      body: vehicleData,
      theme: "striped",
      headStyles: { fillColor: [16, 185, 129] },
      margin: { left: 14, right: 14 },
    });

    // Routes Section
    const finalY2 = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text("Routes", 14, finalY2 + 15);

    const routeData = routes.map((r) => [
      `Vehicle #${r.vehicleId}`,
      r.path.map((id) => cityById.get(id)?.name || `City ${id}`).join(" → "),
    ]);

    autoTable(doc, {
      startY: finalY2 + 20,
      head: [["Vehicle", "Route"]],
      body: routeData,
      theme: "striped",
      headStyles: { fillColor: [139, 92, 246] },
      margin: { left: 14, right: 14 },
      columnStyles: { 1: { cellWidth: "auto" } },
    });

    // Footer
    const pageCount = doc.internal.pages.length - 1;
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: "center" });
      doc.text("VRP Morocco - MEREA", 14, doc.internal.pageSize.getHeight() - 10);
    }

    doc.save("vrp-optimization-report.pdf");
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
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Optimization Results</h1>
          <p className="mt-1 text-sm text-zinc-500">View and analyze the optimized routes</p>
        </div>
        {sol && (
          <div className="flex gap-2">
            <button
              onClick={handleReset}
              className="flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              onClick={exportPDF}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-blue-500/30 hover:from-blue-600 hover:to-indigo-700"
            >
              <FileText className="h-4 w-4" />
              Export PDF
            </button>
          </div>
        )}
      </div>

      {!sol ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white py-16 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
            <BarChart3 className="h-10 w-10 text-zinc-400" />
          </div>
          <h2 className="mt-6 text-lg font-semibold text-zinc-900 dark:text-white">No Results Yet</h2>
          <p className="mt-2 text-sm text-zinc-500">Run an optimization in the Optimize page to see results here.</p>
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm text-zinc-500">Algorithm</p>
              <p className="text-2xl font-bold text-blue-500">{String(sol.algorithm).toUpperCase()}</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm text-zinc-500">Total Distance</p>
              <p className="text-2xl font-bold text-zinc-900 dark:text-white">{Number(sol.distance_total ?? 0).toFixed(1)} km</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm text-zinc-500">Total Cost</p>
              <p className="text-2xl font-bold text-emerald-500">€{Number(sol.cost_total ?? 0).toFixed(2)}</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm text-zinc-500">Packages Delivered</p>
              <p className="text-2xl font-bold text-zinc-900 dark:text-white">{sol.delivered_packages}/{sol.total_packages}</p>
            </div>
          </div>

          {/* Map and Routes */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Map */}
            <div className="lg:col-span-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
                <MapPin className="h-5 w-5 text-blue-500" />
                Route Map
              </h2>
              <div className="h-96 w-full overflow-hidden rounded-lg bg-zinc-50 dark:bg-zinc-800">
                <LeafletRoutesMap
                  enabledCities={enabledCities}
                  allCities={state.cities}
                  vehicles={state.vehicles}
                  routes={routes}
                  activeVehicleId={activeVehicleId}
                  onHoverCityIdChange={setHoverCityId}
                  routeColors={ROUTE_COLORS}
                />
              </div>
              {hoverCityId !== null && (
                <p className="mt-2 text-sm text-zinc-500">
                  Hover: <span className="font-medium text-zinc-900 dark:text-white">{cityById.get(hoverCityId)?.name ?? hoverCityId}</span>
                </p>
              )}
            </div>

            {/* Routes List */}
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
                  <Truck className="h-5 w-5 text-emerald-500" />
                  Routes
                </h2>
                <div className="space-y-3">
                  {routes.map((r, idx) => {
                    const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
                    const isActive = activeVehicleId === r.vehicleId;
                    const stats = sol.vehicle_stats.find((vs) => vs.vehicle_id === r.vehicleId);

                    return (
                      <button
                        key={r.vehicleId}
                        onClick={() => setActiveVehicleId(isActive ? null : r.vehicleId)}
                        className={`w-full rounded-lg border p-4 text-left transition-all ${
                          isActive
                            ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-900/20"
                            : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ backgroundColor: color + "20" }}>
                              <Truck className="h-5 w-5" style={{ color }} />
                            </div>
                            <div>
                              <p className="font-medium text-zinc-900 dark:text-white">Vehicle #{r.vehicleId}</p>
                              <p className="text-xs text-zinc-500">{stats?.delivered_package_ids.length ?? 0} packages</p>
                            </div>
                          </div>
                          <div className="h-2 w-8 rounded" style={{ backgroundColor: color }} />
                        </div>
                        {stats && (
                          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded bg-zinc-50 p-2 dark:bg-zinc-800">
                              <p className="text-zinc-500">Distance</p>
                              <p className="font-medium text-zinc-900 dark:text-white">{stats.distance_km.toFixed(1)} km</p>
                            </div>
                            <div className="rounded bg-zinc-50 p-2 dark:bg-zinc-800">
                              <p className="text-zinc-500">Cost</p>
                              <p className="font-medium text-zinc-900 dark:text-white">€{stats.cost_euros.toFixed(2)}</p>
                            </div>
                          </div>
                        )}
                        <p className="mt-2 text-xs text-zinc-500">{r.path.map((id) => cityById.get(id)?.name || id).join(" → ")}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Vehicle Stats Table */}
          <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-white">Vehicle Statistics</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800">
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Vehicle</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Distance</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Cost</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Load Weight</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Load Volume</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Packages</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold uppercase text-zinc-500">Cities</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {sol.vehicle_stats.map((vs) => (
                    <tr key={vs.vehicle_id}>
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">Vehicle #{vs.vehicle_id}</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{vs.distance_km.toFixed(1)} km</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">€{vs.cost_euros.toFixed(2)}</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{vs.load_weight} kg</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{vs.load_volume} m³</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{vs.delivered_package_ids.length}</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{vs.visited_city_ids.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
