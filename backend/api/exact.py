from __future__ import annotations

import itertools
from dataclasses import dataclass
from typing import Dict, Iterable, List, Optional, Sequence, Set, Tuple

from ..classes.instance_vrp import InstanceVRP


@dataclass(frozen=True)
class ExactLimits:
    # Max number of unique non-base cities per vehicle for brute-force permutations.
    max_route_cities: int = 9
    # Max packages for brute-force assignments.
    max_packages: int = 10
    # Max vehicles to consider.
    max_vehicles: int = 4


def _precedence_constraints(instance: InstanceVRP, package_ids: Sequence[int]) -> Set[Tuple[int, int]]:
    """Return precedence edges (origin -> destination) at city level."""
    demands_by_id = {d.id: d for d in instance.demandes}
    edges: Set[Tuple[int, int]] = set()
    for pid in package_ids:
        d = demands_by_id.get(pid)
        if d is None:
            continue
        if d.origine != d.destination:
            edges.add((int(d.origine), int(d.destination)))
    return edges


def _is_route_feasible(route: List[int], precedence_edges: Set[Tuple[int, int]]) -> bool:
    pos = {city: i for i, city in enumerate(route)}
    for a, b in precedence_edges:
        if a not in pos or b not in pos:
            return False
        if pos[a] >= pos[b]:
            return False
    return True


def _route_cost(instance: InstanceVRP, veh_id: int, route: List[int]) -> Tuple[float, float]:
    veh = instance.vehicules[veh_id]
    dist = 0.0
    for i in range(len(route) - 1):
        dist += float(instance.matrice_distances[route[i]][route[i + 1]])
    return dist * float(veh.cout_km), dist


def _sum_load(instance: InstanceVRP, package_ids: Sequence[int]) -> Tuple[float, float]:
    demands_by_id = {d.id: d for d in instance.demandes}
    w = 0.0
    v = 0.0
    for pid in package_ids:
        d = demands_by_id.get(pid)
        if d is None:
            continue
        w += float(d.poids)
        v += float(d.volume)
    return w, v


def _best_route_for_vehicle(
    instance: InstanceVRP,
    veh_id: int,
    package_ids: Sequence[int],
    limits: ExactLimits,
) -> Optional[Tuple[List[int], float, float]]:
    """Return (route, cost, distance) or None if infeasible."""
    veh = instance.vehicules[veh_id]
    base = int(veh.depot_base)

    w, v = _sum_load(instance, package_ids)
    if w > float(veh.capacite_poids) or v > float(veh.capacite_volume):
        return None

    demands_by_id = {d.id: d for d in instance.demandes}
    cities: Set[int] = set([base])
    for pid in package_ids:
        d = demands_by_id.get(pid)
        if d is None:
            continue
        cities.add(int(d.origine))
        cities.add(int(d.destination))

    other_cities = [c for c in cities if c != base]
    if len(other_cities) == 0:
        return ([base], 0.0, 0.0)
    if len(other_cities) > limits.max_route_cities:
        return None

    precedence = _precedence_constraints(instance, package_ids)

    best: Optional[Tuple[List[int], float, float]] = None
    for perm in itertools.permutations(other_cities):
        route = [base, *perm, base]
        if not _is_route_feasible(route, precedence):
            continue
        cost, dist = _route_cost(instance, veh_id, route)
        if best is None or cost < best[1]:
            best = (route, cost, dist)
    return best


def solve_exact_small(instance: InstanceVRP, limits: ExactLimits = ExactLimits()) -> Tuple[Dict[int, List[int]], float, float, int]:
    """Exact solver for small instances.

    Objective (lexicographic):
      1) maximize delivered packages
      2) minimize total cost

    Returns:
      routes, total_cost, total_distance, delivered_packages
    """
    package_ids = [int(d.id) for d in instance.demandes]
    vehicle_ids = sorted(int(v) for v in instance.vehicules.keys())

    if len(package_ids) > limits.max_packages:
        raise ValueError(f"Exact solver limited to <= {limits.max_packages} packages")
    if len(vehicle_ids) > limits.max_vehicles:
        raise ValueError(f"Exact solver limited to <= {limits.max_vehicles} vehicles")

    best_routes: Dict[int, List[int]] = {vid: [int(instance.vehicules[vid].depot_base)] for vid in vehicle_ids}
    best_cost = float("inf")
    best_dist = float("inf")
    best_delivered = -1

    # Enumerate assignments: for each package choose a vehicle or None (undelivered).
    choices = list(range(len(vehicle_ids) + 1))  # last index means None

    for assignment in itertools.product(choices, repeat=len(package_ids)):
        assigned: Dict[int, List[int]] = {vid: [] for vid in vehicle_ids}
        delivered = 0
        for pkg_idx, choice in enumerate(assignment):
            pid = package_ids[pkg_idx]
            if choice == len(vehicle_ids):
                continue
            vid = vehicle_ids[choice]
            assigned[vid].append(pid)
            delivered += 1

        # Upper bound pruning on delivered
        if delivered < best_delivered:
            continue

        total_cost = 0.0
        total_dist = 0.0
        routes: Dict[int, List[int]] = {}
        feasible = True

        for vid in vehicle_ids:
            best_for_vehicle = _best_route_for_vehicle(instance, vid, assigned[vid], limits)
            if best_for_vehicle is None:
                feasible = False
                break
            route, cost, dist = best_for_vehicle
            routes[vid] = route
            total_cost += cost
            total_dist += dist

        if not feasible:
            continue

        if delivered > best_delivered or (delivered == best_delivered and total_cost < best_cost):
            best_delivered = delivered
            best_cost = total_cost
            best_dist = total_dist
            best_routes = routes

    if best_delivered < 0:
        raise ValueError("No feasible solution found")

    return best_routes, float(best_cost), float(best_dist), int(best_delivered)
