// In-memory/localStorage database for packages with client ownership

import type { Package } from "./types";

export type ClientPackage = Package & {
  clientId: string;
  clientName: string;
  status: "pending" | "assigned" | "in-transit" | "delivered";
  createdAt: string;
  assignedVehicleId?: number;
};

const PACKAGES_KEY = "vrp_client_packages";

// Initial demo packages
const DEMO_PACKAGES: ClientPackage[] = [
  { id: 1, origin_id: 0, destination_id: 1, weight: 10, volume: 2, priority: 1, clientId: "client1", clientName: "Mohamed Alami", status: "pending", createdAt: new Date().toISOString() },
  { id: 2, origin_id: 3, destination_id: 4, weight: 20, volume: 3, priority: 2, clientId: "client1", clientName: "Mohamed Alami", status: "pending", createdAt: new Date().toISOString() },
  { id: 3, origin_id: 2, destination_id: 5, weight: 15, volume: 2, priority: 1, clientId: "client2", clientName: "Fatima Benali", status: "pending", createdAt: new Date().toISOString() },
  { id: 4, origin_id: 0, destination_id: 6, weight: 25, volume: 4, priority: 3, clientId: "client2", clientName: "Fatima Benali", status: "pending", createdAt: new Date().toISOString() },
  { id: 5, origin_id: 7, destination_id: 8, weight: 8, volume: 1, priority: 1, clientId: "client3", clientName: "Ahmed Tazi", status: "pending", createdAt: new Date().toISOString() },
];

export function getAllPackages(): ClientPackage[] {
  if (typeof window === "undefined") return DEMO_PACKAGES;
  try {
    const stored = localStorage.getItem(PACKAGES_KEY);
    if (stored) {
      return JSON.parse(stored) as ClientPackage[];
    }
  } catch {
    // ignore
  }
  // Initialize with demo packages
  saveAllPackages(DEMO_PACKAGES);
  return DEMO_PACKAGES;
}

export function saveAllPackages(packages: ClientPackage[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PACKAGES_KEY, JSON.stringify(packages));
}

export function getPackagesByClient(clientId: string): ClientPackage[] {
  return getAllPackages().filter((p) => p.clientId === clientId);
}

export function addPackage(pkg: Omit<ClientPackage, "id" | "createdAt">): ClientPackage {
  const all = getAllPackages();
  const newPkg: ClientPackage = {
    ...pkg,
    id: (all.at(-1)?.id ?? 0) + 1,
    createdAt: new Date().toISOString(),
  };
  saveAllPackages([...all, newPkg]);
  return newPkg;
}

export function updatePackage(id: number, patch: Partial<ClientPackage>): void {
  const all = getAllPackages();
  const updated = all.map((p) => (p.id === id ? { ...p, ...patch } : p));
  saveAllPackages(updated);
}

export function deletePackage(id: number): void {
  const all = getAllPackages();
  saveAllPackages(all.filter((p) => p.id !== id));
}

export function updatePackagesWithRoutes(vehicleStats: Array<{ vehicle_id: number; delivered_package_ids: number[] }>): void {
  const all = getAllPackages();
  const updated = all.map((pkg) => {
    const stat = vehicleStats.find((vs) => vs.delivered_package_ids.includes(pkg.id));
    if (stat) {
      return { ...pkg, status: "assigned" as const, assignedVehicleId: stat.vehicle_id };
    }
    return pkg;
  });
  saveAllPackages(updated);
}

// Solution storage for clients to view their routes
const SOLUTION_KEY = "vrp_last_solution";

export type StoredSolution = {
  routes: Record<number, number[]>;
  vehicleStats: Array<{
    vehicle_id: number;
    distance_km: number;
    cost_euros: number;
    delivered_package_ids: number[];
    visited_city_ids: number[];
  }>;
  algorithm: string;
  timestamp: string;
};

export function saveSolution(solution: StoredSolution): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SOLUTION_KEY, JSON.stringify(solution));
}

export function getSolution(): StoredSolution | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(SOLUTION_KEY);
    if (stored) return JSON.parse(stored) as StoredSolution;
  } catch {
    // ignore
  }
  return null;
}
