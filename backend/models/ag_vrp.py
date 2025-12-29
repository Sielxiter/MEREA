"""
Algorithme Génétique pour VRP Multi-Dépôts avec Transbordement

STRUCTURE:
- Individu = Une solution complète (ensemble de routes pour tous les véhicules)
- Population = Ensemble d'individus
- Fitness = Coût total de la solution (à minimiser)

OPÉRATEURS:
- Sélection par tournoi
- Croisement PMX (Partially Mapped Crossover)
- Mutation : swap, insertion, inversion
"""

import random
import copy
import numpy as np
from typing import List, Dict, Tuple


class IndividuVRP:
    """
    Représente UN individu (une solution) dans la population
    
    Structure:
        - routes: {vehicule_id: [liste_depots]}
        - fitness: coût total (calculé)
        - assignations: {demande_id: [(depot_i, depot_j, vehicule_k), ...]}
    """
    
    def __init__(self, routes: Dict[int, List[int]] = None):
        self.routes = routes or {}
        self.fitness = float('inf')
        self.assignations = {}  # Pour tracer le chemin de chaque demande
        self.est_valide = False
        self.distance_totale = 0
    
    def copie(self):
        """Crée une copie profonde de l'individu"""
        nouvel = IndividuVRP()
        nouvel.routes = copy.deepcopy(self.routes)
        nouvel.fitness = self.fitness
        nouvel.assignations = copy.deepcopy(self.assignations)
        nouvel.est_valide = self.est_valide
        nouvel.distance_totale = self.distance_totale
        return nouvel
    
    def __repr__(self):
        nb_veh = sum(1 for r in self.routes.values() if len(r) > 2)
        return f"Individu(fitness={self.fitness:.2f}€, dist={self.distance_totale:.1f}km, veh={nb_veh})"


class AlgorithmeGenetiqueVRP:
    """
    Algorithme Génétique pour résoudre le VRP Multi-Dépôts
    """
    
    def __init__(self, instance, config=None, seed=42):
        """
        Initialise l'algorithme génétique
        
        Args:
            instance: InstanceVRP avec tous les dépôts, véhicules, demandes
            config: Dictionnaire de paramètres (optionnel)
            seed: Graine aléatoire pour reproductibilité (défaut: 42)
        """
        self.instance = instance
        self.seed = seed
        
        # Set random seed for reproducibility
        random.seed(self.seed)
        np.random.seed(self.seed)
        
        # Paramètres par défaut
        self.config = {
            'taille_population': 100,
            'nb_generations': 500,
            'taux_croisement': 0.8,
            'taux_mutation': 0.2,
            'taille_tournoi': 5,
            'elite_size': 10,  # Nombre de meilleurs individus à conserver
            'prob_mutation_swap': 0.4,
            'prob_mutation_insert': 0.3,
            'prob_mutation_inverse': 0.3,
        }
        
        if config:
            self.config.update(config)
        
        self.population = []
        self.meilleur_individu = None
        self.historique_fitness = []
    
    def generer_solution_initiale_gloutonne(self) -> IndividuVRP:
        """
        Génère UNE solution initiale avec heuristique gloutonne
        
        Stratégie:
        1. Pour chaque demande, calculer le chemin direct (origine → destination)
        2. Assigner à un véhicule en respectant les capacités
        3. Essayer de consolider si possible
        """
        individu = IndividuVRP()
        
        # Initialiser les routes vides pour tous les véhicules
        for veh_id in self.instance.vehicules.keys():
            depot_base = self.instance.vehicules[veh_id].depot_base
            individu.routes[veh_id] = [depot_base]
        
        # Trier les demandes par priorité puis par distance
        demandes_triees = sorted(
            self.instance.demandes,
            key=lambda d: (-d.priorite, self._distance(d.origine, d.destination))
        )
        
        # Assigner chaque demande
        for demande in demandes_triees:
            self._assigner_demande_gloutonne(individu, demande)
        
        # Fermer toutes les routes (retour au dépôt)
        for veh_id, route in individu.routes.items():
            depot_base = self.instance.vehicules[veh_id].depot_base
            if len(route) > 1 and route[-1] != depot_base:
                route.append(depot_base)
            elif len(route) == 1:
                # Véhicule non utilisé, garder juste [depot_base]
                pass
        
        self._evaluer_individu(individu)
        return individu
    
    def _assigner_demande_gloutonne(self, individu: IndividuVRP, demande):
        """Assigne une demande à un véhicule de façon gloutonne"""
        meilleur_vehicule = None
        meilleur_cout = float('inf')
        meilleur_insertion = None
        
        for veh_id, vehicule in self.instance.vehicules.items():
            # Vérifier capacité
            if not vehicule.peut_charger(demande.poids, demande.volume):
                continue
            
            route = individu.routes[veh_id]
            
            # Essayer d'insérer la demande à différentes positions
            # On n'insère jamais avant le dépôt de base (index 0),
            # sinon la route ne démarre plus au dépôt.
            for i in range(1, len(route) + 1):
                # Calculer le coût d'insertion
                cout_insertion = self._cout_insertion_demande(
                    route, i, demande, vehicule
                )
                
                if cout_insertion < meilleur_cout:
                    meilleur_cout = cout_insertion
                    meilleur_vehicule = veh_id
                    meilleur_insertion = i
        
        # Insérer la demande
        if meilleur_vehicule is not None:
            route = individu.routes[meilleur_vehicule]
            
            # Insérer origine puis destination
            if demande.origine not in route:
                route.insert(max(1, meilleur_insertion), demande.origine)
            
            # Trouver position pour destination après origine
            pos_origine = route.index(demande.origine)
            if demande.destination not in route[pos_origine:]:
                route.insert(pos_origine + 1, demande.destination)
            
            # Enregistrer l'assignation
            if demande.id not in individu.assignations:
                individu.assignations[demande.id] = []
            individu.assignations[demande.id].append({
                'vehicule': meilleur_vehicule,
                'route': route.copy()
            })
    
    def _cout_insertion_demande(self, route, position, demande, vehicule):
        """Calcule le coût d'insertion d'une demande"""
        if len(route) == 0:
            return 0
        
        # Distance directe origine → destination
        dist_directe = self._distance(demande.origine, demande.destination)
        
        # Distance supplémentaire si on insère dans la route
        if position > 0:
            dist_avant = self._distance(route[position-1], demande.origine)
        else:
            dist_avant = 0
        
        if position < len(route):
            dist_apres = self._distance(demande.origine, route[position])
        else:
            dist_apres = 0
        
        return (dist_avant + dist_directe + dist_apres) * vehicule.cout_km
    
    def generer_solution_aleatoire(self) -> IndividuVRP:
        """
        Génère UNE solution aléatoire valide
        
        Stratégie simple:
        - Assigner chaque demande à un véhicule aléatoire
        - Créer une route aléatoire passant par origine et destination
        """
        individu = IndividuVRP()
        
        # Initialiser routes
        for veh_id in self.instance.vehicules.keys():
            depot_base = self.instance.vehicules[veh_id].depot_base
            individu.routes[veh_id] = [depot_base]
        
        # Assigner chaque demande aléatoirement
        for demande in self.instance.demandes:
            veh_id = random.choice(list(self.instance.vehicules.keys()))
            route = individu.routes[veh_id]
            
            # Ajouter origine et destination à des positions aléatoires
            if demande.origine not in route:
                route.insert(random.randint(1, len(route)), demande.origine)
            
            pos_origine = route.index(demande.origine)
            if demande.destination not in route[pos_origine:]:
                route.insert(random.randint(pos_origine + 1, len(route)), demande.destination)
        
        # Fermer les routes
        for veh_id, route in individu.routes.items():
            depot_base = self.instance.vehicules[veh_id].depot_base
            if len(route) > 1 and route[-1] != depot_base:
                route.append(depot_base)
        
        self._evaluer_individu(individu)
        return individu
    
    def initialiser_population(self, verbose: bool = True):
        """
        Crée la population initiale
        
        Stratégie:
        - 20% solutions gloutonnes
        - 80% solutions aléatoires
        """
        if verbose:
            print(f"🧬 Génération de {self.config['taille_population']} individus...")
        
        nb_gloutons = max(1, int(0.2 * self.config['taille_population']))
        nb_aleatoires = self.config['taille_population'] - nb_gloutons
        
        # Solutions gloutonnes
        for i in range(nb_gloutons):
            individu = self.generer_solution_initiale_gloutonne()
            self.population.append(individu)
        
        # Solutions aléatoires
        for i in range(nb_aleatoires):
            individu = self.generer_solution_aleatoire()
            self.population.append(individu)
        
        # Trier par fitness
        self.population.sort(key=lambda x: x.fitness)
        self.meilleur_individu = self.population[0].copie()
        
        if verbose:
            print(f"✅ Population initiale créée")
            print(f"   Meilleur: {self.meilleur_individu.fitness:.2f}€")
            print(f"   Pire: {self.population[-1].fitness:.2f}€")
    
    def _evaluer_individu(self, individu: IndividuVRP):
        """
        Évalue la fitness d'un individu
        
        Fitness = Coût total + Pénalités (si contraintes violées)
        """
        self._normaliser_routes(individu)

        cout_total = 0
        distance_totale = 0
        penalites = 0
        
        # Calculer le coût de chaque route
        for veh_id, route in individu.routes.items():
            if len(route) < 2:
                continue
            
            vehicule = self.instance.vehicules[veh_id]
            
            # Distance de la route
            for i in range(len(route) - 1):
                dist = self._distance(route[i], route[i+1])
                distance_totale += dist
                cout_total += dist * vehicule.cout_km
        
        # Vérifier les contraintes
        # Pénalité si une demande n'est pas satisfaite
        for demande in self.instance.demandes:
            satisfaite = self._demande_satisfaite(individu, demande)
            if not satisfaite:
                penalites += 10000  # Pénalité très élevée
        
        # Pénalité capacité (simplifié)
        for veh_id, route in individu.routes.items():
            vehicule = self.instance.vehicules[veh_id]
            poids_route, volume_route = self._calculer_charge_route(route)
            
            if poids_route > vehicule.capacite_poids:
                penalites += (poids_route - vehicule.capacite_poids) * 100
            
            if volume_route > vehicule.capacite_volume:
                penalites += (volume_route - vehicule.capacite_volume) * 100
        
        individu.fitness = cout_total + penalites
        individu.distance_totale = distance_totale
        individu.est_valide = (penalites == 0)

    def _normaliser_routes(self, individu: IndividuVRP):
        """Assure une représentation cohérente des routes.

        Invariants:
        - Chaque route commence par le dépôt de base du véhicule
        - Si la route visite au moins un autre dépôt, elle se termine par le dépôt de base
        """
        for veh_id, route in individu.routes.items():
            vehicule = self.instance.vehicules[veh_id]
            depot_base = vehicule.depot_base

            if route is None or len(route) == 0:
                individu.routes[veh_id] = [depot_base]
                continue

            if route[0] != depot_base:
                route.insert(0, depot_base)

            if len(route) > 1 and route[-1] != depot_base:
                route.append(depot_base)
    
    def _demande_satisfaite(self, individu: IndividuVRP, demande) -> bool:
        """Vérifie si une demande est satisfaite dans une solution"""
        for route in individu.routes.values():
            if demande.origine in route and demande.destination in route:
                pos_o = route.index(demande.origine)
                pos_d = route.index(demande.destination)
                if pos_o < pos_d:
                    return True
        return False
    
    def _calculer_charge_route(self, route: List[int]) -> Tuple[float, float]:
        """Calcule le poids et volume total d'une route (simplifié)"""
        # Version simplifiée: on compte toutes les demandes qui touchent cette route
        poids_total = 0
        volume_total = 0
        
        depots_route = set(route)
        for demande in self.instance.demandes:
            if demande.origine in depots_route or demande.destination in depots_route:
                poids_total += demande.poids
                volume_total += demande.volume
        
        return poids_total, volume_total
    
    def selection_tournoi(self, taille_tournoi: int) -> IndividuVRP:
        """
        Sélection par tournoi
        
        1. Choisir k individus aléatoirement
        2. Retourner le meilleur
        """
        participants = random.sample(self.population, taille_tournoi)
        return min(participants, key=lambda x: x.fitness)
    
    def croisement_pmx(self, parent1: IndividuVRP, parent2: IndividuVRP) -> IndividuVRP:
        """
        Croisement PMX (Partially Mapped Crossover) adapté au VRP
        
        Stratégie:
        - Prendre une route aléatoire de parent1
        - Compléter avec des routes de parent2
        """
        enfant = IndividuVRP()
        
        # Choisir aléatoirement des routes de chaque parent
        for veh_id in self.instance.vehicules.keys():
            if random.random() < 0.5:
                enfant.routes[veh_id] = parent1.routes[veh_id].copy()
            else:
                enfant.routes[veh_id] = parent2.routes[veh_id].copy()
        
        return enfant
    
    def mutation_swap(self, individu: IndividuVRP):
        """
        Mutation SWAP: Échanger deux dépôts dans une route
        """
        # Choisir une route non-vide
        routes_valides = [(k, v) for k, v in individu.routes.items() if len(v) > 3]
        if not routes_valides:
            return
        
        veh_id, route = random.choice(routes_valides)
        
        # Exclure le dépôt de base (premier et dernier)
        if len(route) <= 3:
            return
        
        i = random.randint(1, len(route) - 2)
        j = random.randint(1, len(route) - 2)
        
        route[i], route[j] = route[j], route[i]
    
    def mutation_insertion(self, individu: IndividuVRP):
        """
        Mutation INSERTION: Déplacer un dépôt vers une autre position
        """
        routes_valides = [(k, v) for k, v in individu.routes.items() if len(v) > 3]
        if not routes_valides:
            return
        
        veh_id, route = random.choice(routes_valides)
        
        if len(route) <= 3:
            return
        
        i = random.randint(1, len(route) - 2)
        j = random.randint(1, len(route) - 1)
        
        depot = route.pop(i)
        route.insert(j, depot)
    
    def mutation_inverse(self, individu: IndividuVRP):
        """
        Mutation INVERSE: Inverser un segment de route
        """
        routes_valides = [(k, v) for k, v in individu.routes.items() if len(v) > 3]
        if not routes_valides:
            return
        
        veh_id, route = random.choice(routes_valides)
        
        if len(route) <= 3:
            return
        
        i = random.randint(1, len(route) - 2)
        j = random.randint(i + 1, len(route) - 1)
        
        route[i:j] = reversed(route[i:j])
    
    def mutation(self, individu: IndividuVRP):
        """
        Applique une mutation aléatoire
        """
        rand = random.random()
        
        if rand < self.config['prob_mutation_swap']:
            self.mutation_swap(individu)
        elif rand < self.config['prob_mutation_swap'] + self.config['prob_mutation_insert']:
            self.mutation_insertion(individu)
        else:
            self.mutation_inverse(individu)
    
    def evoluer_generation(self):
        """
        Fait évoluer la population d'une génération
        
        1. Élitisme: Garder les meilleurs
        2. Sélection + Croisement + Mutation
        3. Remplacer l'ancienne population
        """
        nouvelle_population = []
        
        # ÉLITISME: Garder les N meilleurs
        elite = sorted(self.population, key=lambda x: x.fitness)[:self.config['elite_size']]
        nouvelle_population.extend([ind.copie() for ind in elite])
        
        # Générer le reste de la population
        while len(nouvelle_population) < self.config['taille_population']:
            # Sélection
            parent1 = self.selection_tournoi(self.config['taille_tournoi'])
            parent2 = self.selection_tournoi(self.config['taille_tournoi'])
            
            # Croisement
            if random.random() < self.config['taux_croisement']:
                enfant = self.croisement_pmx(parent1, parent2)
            else:
                enfant = parent1.copie()
            
            # Mutation
            if random.random() < self.config['taux_mutation']:
                self.mutation(enfant)
            
            # Évaluer
            self._evaluer_individu(enfant)
            nouvelle_population.append(enfant)
        
        self.population = nouvelle_population
    
    def executer(self, verbose=True):
        """
        Exécute l'algorithme génétique complet
        
        Returns:
            IndividuVRP: Meilleure solution trouvée
        """
        if verbose:
            print("\n" + "="*70)
            print("  🧬 ALGORITHME GÉNÉTIQUE - DÉMARRAGE")
            print("="*70)
            print(f"  Population: {self.config['taille_population']}")
            print(f"  Générations: {self.config['nb_generations']}")
            print(f"  Taux croisement: {self.config['taux_croisement']}")
            print(f"  Taux mutation: {self.config['taux_mutation']}")
            print("="*70 + "\n")
        
        # Initialiser population
        self.initialiser_population(verbose=verbose)
        
        # Évolution
        for generation in range(self.config['nb_generations']):
            self.evoluer_generation()
            
            # Mettre à jour le meilleur
            meilleur_actuel = min(self.population, key=lambda x: x.fitness)
            if meilleur_actuel.fitness < self.meilleur_individu.fitness:
                self.meilleur_individu = meilleur_actuel.copie()
            
            self.historique_fitness.append(self.meilleur_individu.fitness)
            
            # Affichage périodique
            if verbose and (generation % 50 == 0 or generation == self.config['nb_generations'] - 1):
                fitness_moy = np.mean([ind.fitness for ind in self.population])
                print(f"  Gen {generation:4d} | "
                      f"Meilleur: {self.meilleur_individu.fitness:8.2f}€ | "
                      f"Moyenne: {fitness_moy:8.2f}€ | "
                      f"Valide: {self.meilleur_individu.est_valide}")
        
        if verbose:
            print("\n" + "="*70)
            print("  ✅ ALGORITHME TERMINÉ")
            print("="*70)
            print(f"  💰 Coût final: {self.meilleur_individu.fitness:.2f}€")
            print(f"  📏 Distance: {self.meilleur_individu.distance_totale:.2f} km")
            print(f"  ✓ Solution valide: {self.meilleur_individu.est_valide}")
            print("="*70 + "\n")
        
        return self.meilleur_individu
    
    def _distance(self, depot_i: int, depot_j: int) -> float:
        """Retourne la distance entre deux dépôts"""
        return self.instance.matrice_distances[depot_i][depot_j]
    
    def afficher_convergence(self):
        """Affiche un graphique de convergence"""
        try:
            import matplotlib.pyplot as plt
            
            plt.figure(figsize=(10, 6))
            plt.plot(self.historique_fitness, linewidth=2, color='#3498db')
            plt.xlabel('Génération', fontsize=12)
            plt.ylabel('Fitness (Coût €)', fontsize=12)
            plt.title('Convergence de l\'Algorithme Génétique', fontsize=14, fontweight='bold')
            plt.grid(True, alpha=0.3)
            plt.tight_layout()
            plt.show()
            print("✅ Graphique affiché")
        except ImportError:
            print("⚠️  Matplotlib non disponible. Installez-le avec: pip install matplotlib")
        except Exception as e:
            print(f"⚠️  Erreur lors de l'affichage du graphique: {e}")