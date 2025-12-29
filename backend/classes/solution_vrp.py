"""
Classe SolutionVRP - Représente UNE solution complète au problème

RÔLE: Une solution contient:
- Les routes de TOUS les véhicules
- Le coût total de la solution
- Permet de comparer différentes solutions
"""


class SolutionVRP:
    def __init__(self, routes=None, cout=0):
        """
        Crée une solution VRP
        
        Args:
            routes (dict): {vehicule_id: [liste des dépôts visités]}
                          Exemple: {1: [0, 2, 3, 0], 2: [0, 1, 0]}
            cout (float): Coût total (€) - sera calculé automatiquement
        
        Exemple:
            solution = SolutionVRP(routes={
                1: [0, 1, 2, 0],  # Véhicule 1: depot0 → depot1 → depot2 → depot0
                2: [0]             # Véhicule 2: non utilisé
            })
        """
        self.routes = routes or {}
        self.cout = cout
        self.distance_totale = 0
    
    def evaluer_cout(self, matrice_distances, vehicules, demandes=None):
        """
        Calcule le coût total de la solution
        
        Pour chaque véhicule:
            - Parcourt sa route dépôt par dépôt
            - Calcule: distance × coût_par_km
            - Additionne tout
        
        Si demandes est fourni, ajoute une pénalité pour chaque demande
        non satisfaite (origine pas avant destination).
        
        Args:
            matrice_distances: Tableau 2D des distances entre dépôts
                              matrice_distances[i][j] = distance de i vers j
            vehicules (dict): {vehicule_id: objet Vehicule}
            demandes (list, optional): Liste des demandes pour vérifier satisfaction
        
        Returns:
            float: Coût total en euros (incluant pénalités)
        """
        cout_total = 0
        distance_totale = 0
        
        for vehicule_id, route in self.routes.items():
            if len(route) < 2:  # Route vide ou invalide
                continue
            
            vehicule = vehicules[vehicule_id]
            
            # Calculer la distance de cette route
            for i in range(len(route) - 1):
                depot_depart = route[i]
                depot_arrivee = route[i + 1]
                distance = matrice_distances[depot_depart][depot_arrivee]
                distance_totale += distance
                cout_total += distance * vehicule.cout_km
        
        # Pénalité pour demandes non satisfaites
        if demandes:
            for demande in demandes:
                if not self._demande_satisfaite(demande):
                    cout_total += 10000  # Grosse pénalité
        
        self.cout = cout_total
        self.distance_totale = distance_totale
        return cout_total
    
    def _demande_satisfaite(self, demande) -> bool:
        """Vérifie si une demande est satisfaite (origine avant destination)"""
        for route in self.routes.values():
            if demande.origine in route and demande.destination in route:
                pos_o = route.index(demande.origine)
                pos_d = route.index(demande.destination)
                if pos_o < pos_d:
                    return True
        return False
    
    def nombre_vehicules_utilises(self):
        """
        Compte combien de véhicules sont réellement utilisés
        
        Returns:
            int: Nombre de véhicules avec une route non-vide
        """
        return sum(1 for route in self.routes.values() if len(route) > 2)
    
    def copie(self):
        """
        Crée une copie indépendante de la solution
        Utile pour les algorithmes d'optimisation
        """
        import copy
        return copy.deepcopy(self)
    
    def afficher_details(self, depots=None):
        """
        Affiche les détails de la solution
        
        Args:
            depots (list): Liste des dépôts pour afficher les noms
        """
        print("\n" + "="*70)
        print(f"  📊 SOLUTION VRP")
        print("="*70)
        print(f"  💰 Coût total    : {self.cout:.2f} €")
        print(f"  📏 Distance      : {self.distance_totale:.2f} km")
        print(f"  🚚 Véhicules     : {self.nombre_vehicules_utilises()}")
        print("\n  🛣️  ROUTES:")
        
        for vehicule_id, route in self.routes.items():
            if len(route) > 0:
                if depots:
                    noms_depots = [depots[i].nom for i in route]
                    route_str = " → ".join(noms_depots)
                else:
                    route_str = " → ".join(map(str, route))
                print(f"     Véhicule {vehicule_id}: {route_str}")
        
        print("="*70 + "\n")
    
    def __repr__(self):
        nb_veh = self.nombre_vehicules_utilises()
        return (f"Solution(cout={self.cout:.2f}€, "
                f"distance={self.distance_totale:.2f}km, "
                f"vehicules={nb_veh})")