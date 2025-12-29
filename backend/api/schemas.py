from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class CityIn(BaseModel):
    id: int = Field(ge=0)
    name: str
    lat: Optional[float] = None
    lng: Optional[float] = None


class VehicleIn(BaseModel):
    id: int = Field(ge=1)
    name: Optional[str] = None
    capacity_weight: float = Field(ge=0)
    capacity_volume: float = Field(ge=0)
    cost_per_km: float = Field(ge=0)
    base_depot_id: int = Field(ge=0)


class PackageIn(BaseModel):
    id: int = Field(ge=1)
    origin_id: int = Field(ge=0)
    destination_id: int = Field(ge=0)
    weight: float = Field(ge=0)
    volume: float = Field(ge=0)
    priority: int = Field(default=1, ge=1, le=3)


class InstanceIn(BaseModel):
    name: str = "Instance"
    cities: List[CityIn]
    distance_matrix: List[List[float]]
    vehicles: List[VehicleIn]
    packages: List[PackageIn]


class SolveRequest(BaseModel):
    instance: InstanceIn


class SolveGARequest(SolveRequest):
    algorithm: Literal["ga"] = "ga"
    config: Optional[Dict[str, Any]] = None


class SolveTabuRequest(SolveRequest):
    algorithm: Literal["tabu"] = "tabu"
    nb_iterations: int = Field(default=500, ge=1)
    taille_tabu: int = Field(default=20, ge=1)
    nb_voisins: int = Field(default=50, ge=1)


class SolveExactRequest(SolveRequest):
    algorithm: Literal["exact"] = "exact"
    max_packages: int = Field(default=10, ge=1, le=14)
    max_route_cities: int = Field(default=9, ge=2, le=12)
    max_vehicles: int = Field(default=4, ge=1, le=8)


class VehicleStats(BaseModel):
    vehicle_id: int
    distance_km: float
    cost_euros: float
    load_weight: float
    load_volume: float
    delivered_package_ids: List[int]
    visited_city_ids: List[int]


class Assignment(BaseModel):
    package_id: int
    vehicle_id: Optional[int] = None
    delivered: bool


class SolutionOut(BaseModel):
    algorithm: Literal["ga", "tabu", "exact"]
    cost_total: float
    distance_total: float
    is_valid: bool
    routes: Dict[int, List[int]]
    vehicle_stats: List[VehicleStats]
    assignments: List[Assignment]
    served_city_ids: List[int]
    delivered_packages: int
    total_packages: int


class SolveResponse(BaseModel):
    initial: Optional[SolutionOut] = None
    optimized: SolutionOut
    history: Optional[List[float]] = None
