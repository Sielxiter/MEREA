from __future__ import annotations

from typing import Dict, List, Optional, Tuple

import numpy as np

from ..classes.demande import Demande
from ..classes.depot import Depot
from ..classes.instance_vrp import InstanceVRP
from ..classes.vehicule import Vehicule
from .schemas import InstanceIn


def build_instance(data: InstanceIn) -> InstanceVRP:
    instance = InstanceVRP(data.name)

    # Depots / cities
    for c in sorted(data.cities, key=lambda x: x.id):
        instance.ajouter_depot(Depot(c.id, c.name))

    instance.set_matrice_distances(np.array(data.distance_matrix, dtype=float))

    # Vehicles
    for v in data.vehicles:
        instance.ajouter_vehicule(
            Vehicule(
                id=v.id,
                capacite_poids=v.capacity_weight,
                capacite_volume=v.capacity_volume,
                cout_km=v.cost_per_km,
                depot_base=v.base_depot_id,
                nom=v.name,
            )
        )

    # Packages / demands
    for p in data.packages:
        instance.ajouter_demande(
            Demande(
                id=p.id,
                origine=p.origin_id,
                destination=p.destination_id,
                poids=p.weight,
                volume=p.volume,
                priorite=p.priority,
            )
        )

    return instance


def route_distance_km(instance: InstanceVRP, route: List[int]) -> float:
    if len(route) < 2:
        return 0.0
    dist = 0.0
    for i in range(len(route) - 1):
        dist += float(instance.matrice_distances[route[i]][route[i + 1]])
    return dist


def demand_delivered_by_route(route: List[int], origin: int, destination: int) -> bool:
    if origin not in route or destination not in route:
        return False
    try:
        return route.index(origin) < route.index(destination)
    except ValueError:
        return False


def compute_assignments(instance: InstanceVRP, routes: Dict[int, List[int]]) -> Tuple[Dict[int, Optional[int]], Dict[int, List[int]]]:
    """Assign each demand to at most one vehicle (first vehicle that can deliver it).

    Returns:
      - assignment_by_package_id: {package_id: vehicle_id | None}
      - delivered_packages_by_vehicle: {vehicle_id: [package_ids...]}
    """
    assignment_by_package_id: Dict[int, Optional[int]] = {}
    delivered_by_vehicle: Dict[int, List[int]] = {vid: [] for vid in routes.keys()}

    vehicle_ids_sorted = sorted(routes.keys())

    for d in instance.demandes:
        chosen: Optional[int] = None
        for vid in vehicle_ids_sorted:
            if demand_delivered_by_route(routes[vid], d.origine, d.destination):
                chosen = vid
                break
        assignment_by_package_id[d.id] = chosen
        if chosen is not None:
            delivered_by_vehicle[chosen].append(d.id)

    return assignment_by_package_id, delivered_by_vehicle


def compute_load_for_vehicle(instance: InstanceVRP, package_ids: List[int]) -> Tuple[float, float]:
    poids = 0.0
    volume = 0.0
    demands_by_id = {d.id: d for d in instance.demandes}
    for pid in package_ids:
        d = demands_by_id.get(pid)
        if d is None:
            continue
        poids += float(d.poids)
        volume += float(d.volume)
    return poids, volume
