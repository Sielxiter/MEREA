from __future__ import annotations

from typing import Dict, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from ..models.ag_vrp import AlgorithmeGenetiqueVRP
from ..models.tabou import AlgorithmeTabou
from .exact import ExactLimits, solve_exact_small
from .adapter import build_instance, compute_assignments, compute_load_for_vehicle, route_distance_km
from .morocco import MOROCCO_CITIES, MOROCCO_DISTANCES
from .schemas import (
    Assignment,
    SolveExactRequest,
    SolveGARequest,
    SolveResponse,
    SolveTabuRequest,
    SolutionOut,
    VehicleStats,
)

app = FastAPI(title="VRP Optimizer API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"] ,
    allow_headers=["*"],
)


@app.get("/health")
def health() -> Dict[str, str]:
    return {"status": "ok"}


@app.get("/datasets/morocco")
def get_morocco_dataset() -> Dict:
    return {"name": "Morocco (built-in)", "cities": MOROCCO_CITIES, "distance_matrix": MOROCCO_DISTANCES}


def _solution_out(instance, algorithm: str, routes: Dict[int, List[int]], *, cost_total: float, distance_total: float, is_valid: bool) -> SolutionOut:
    assignment_by_pkg, delivered_by_vehicle = compute_assignments(instance, routes)

    vehicle_stats: List[VehicleStats] = []
    for vid, route in routes.items():
        dist = route_distance_km(instance, route)
        veh = instance.vehicules[vid]
        cost = dist * float(veh.cout_km)
        delivered = delivered_by_vehicle.get(vid, [])
        load_w, load_v = compute_load_for_vehicle(instance, delivered)
        vehicle_stats.append(
            VehicleStats(
                vehicle_id=vid,
                distance_km=dist,
                cost_euros=cost,
                load_weight=load_w,
                load_volume=load_v,
                delivered_package_ids=sorted(delivered),
                visited_city_ids=route,
            )
        )

    served_city_ids = sorted({cid for route in routes.values() for cid in route})

    assignments = [
        Assignment(package_id=d.id, vehicle_id=assignment_by_pkg.get(d.id), delivered=assignment_by_pkg.get(d.id) is not None)
        for d in instance.demandes
    ]

    delivered_count = sum(1 for a in assignments if a.delivered)

    return SolutionOut(
        algorithm=algorithm,  # type: ignore[arg-type]
        cost_total=float(cost_total),
        distance_total=float(distance_total),
        is_valid=bool(is_valid),
        routes={int(k): list(v) for k, v in routes.items()},
        vehicle_stats=sorted(vehicle_stats, key=lambda s: s.vehicle_id),
        assignments=assignments,
        served_city_ids=served_city_ids,
        delivered_packages=delivered_count,
        total_packages=len(instance.demandes),
    )


@app.post("/solve/ga", response_model=SolveResponse)
def solve_ga(req: SolveGARequest) -> SolveResponse:
    instance = build_instance(req.instance)
    errors = instance.valider()
    if errors:
        raise HTTPException(status_code=400, detail={"errors": errors})

    algo = AlgorithmeGenetiqueVRP(instance, config=req.config)

    # Baseline for comparison
    initial_ind = algo.generer_solution_initiale_gloutonne()

    best = algo.executer(verbose=False)

    initial_out = _solution_out(
        instance,
        "ga",
        initial_ind.routes,
        cost_total=initial_ind.fitness,
        distance_total=initial_ind.distance_totale,
        is_valid=initial_ind.est_valide,
    )

    optimized_out = _solution_out(
        instance,
        "ga",
        best.routes,
        cost_total=best.fitness,
        distance_total=best.distance_totale,
        is_valid=best.est_valide,
    )

    return SolveResponse(initial=initial_out, optimized=optimized_out, history=list(algo.historique_fitness))


@app.post("/solve/tabu", response_model=SolveResponse)
def solve_tabu(req: SolveTabuRequest) -> SolveResponse:
    instance = build_instance(req.instance)
    errors = instance.valider()
    if errors:
        raise HTTPException(status_code=400, detail={"errors": errors})

    algo = AlgorithmeTabou(
        instance,
        nb_iterations=req.nb_iterations,
        taille_tabu=req.taille_tabu,
        nb_voisins=req.nb_voisins,
        verbose=False,
    )

    best_solution = algo.resoudre()

    def _delivered_count(routes: Dict[int, List[int]]) -> int:
        assignment_by_pkg, _ = compute_assignments(instance, routes)
        return sum(1 for v in assignment_by_pkg.values() if v is not None)

    def _is_valid(routes: Dict[int, List[int]]) -> bool:
        return _delivered_count(routes) == len(instance.demandes)

    # Some solutions are tracked inside the algo (initial + history)
    initial_solution = getattr(algo, "solution_initiale", None)

    initial_out = None
    if initial_solution is not None:
        initial_out = _solution_out(
            instance,
            "tabu",
            initial_solution.routes,
            cost_total=initial_solution.cout,
            distance_total=initial_solution.distance_totale,
            is_valid=_is_valid(initial_solution.routes),
        )

    optimized_out = _solution_out(
        instance,
        "tabu",
        best_solution.routes,
        cost_total=best_solution.cout,
        distance_total=best_solution.distance_totale,
        is_valid=_is_valid(best_solution.routes),
    )

    return SolveResponse(initial=initial_out, optimized=optimized_out, history=list(getattr(algo, "historique_couts", [])))


@app.post("/solve/exact", response_model=SolveResponse)
def solve_exact(req: SolveExactRequest) -> SolveResponse:
    instance = build_instance(req.instance)
    errors = instance.valider()
    if errors:
        raise HTTPException(status_code=400, detail={"errors": errors})

    limits = ExactLimits(
        max_route_cities=req.max_route_cities,
        max_packages=req.max_packages,
        max_vehicles=req.max_vehicles,
    )

    try:
        routes, cost_total, dist_total, delivered = solve_exact_small(instance, limits=limits)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    optimized_out = _solution_out(
        instance,
        "exact",
        routes,
        cost_total=cost_total,
        distance_total=dist_total,
        is_valid=(delivered == len(instance.demandes)),
    )

    return SolveResponse(initial=None, optimized=optimized_out, history=None)
