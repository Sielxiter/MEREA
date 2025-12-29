export type City = { id: number; name: string; lat?: number | null; lng?: number | null; enabled: boolean };

export type Vehicle = {
  id: number;
  name?: string | null;
  capacity_weight: number;
  capacity_volume: number;
  cost_per_km: number;
  base_depot_id: number;
};

export type Package = {
  id: number;
  origin_id: number;
  destination_id: number;
  weight: number;
  volume: number;
  priority: number;
};

export type Algorithm = "ga" | "tabu" | "exact";

export type GAConfig = {
  population: number;
  generations: number;
  mutationRate: number;
};

export type TabuConfig = {
  iterations: number;
  tabuSize: number;
  neighbors: number;
};

export type ExactConfig = {
  maxPackages: number;
  maxRouteCities: number;
  maxVehicles: number;
};

export type VehicleStats = {
  vehicle_id: number;
  distance_km: number;
  cost_euros: number;
  load_weight: number;
  load_volume: number;
  delivered_package_ids: number[];
  visited_city_ids: number[];
};

export type SolutionOut = {
  algorithm: Algorithm;
  cost_total: number;
  distance_total: number;
  is_valid: boolean;
  routes: Record<number, number[]>;
  vehicle_stats: VehicleStats[];
  served_city_ids: number[];
  delivered_packages: number;
  total_packages: number;
};

export type SolveResponse = {
  initial?: SolutionOut | null;
  optimized: SolutionOut;
  history?: number[] | null;
};

export type AppState = {
  apiBase: string;
  datasetLoaded: boolean;
  cities: City[];
  distanceMatrix: number[][];
  vehicles: Vehicle[];
  packages: Package[];
  algorithm: Algorithm;
  ga: GAConfig;
  tabu: TabuConfig;
  exact: ExactConfig;
  results: {
    ga?: SolveResponse;
    tabu?: SolveResponse;
    exact?: SolveResponse;
    lastAlgorithm?: Algorithm;
  };
};
