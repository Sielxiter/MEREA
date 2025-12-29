
import random
import copy

# Support both package imports (FastAPI) and legacy sys.path hacks (Tkinter)
try:
    from ..classes.solution_vrp import SolutionVRP
except Exception:  # pragma: no cover
    from solution_vrp import SolutionVRP


class AlgorithmeTabou:
    def __init__(self, instance, nb_iterations=500, taille_tabu=20, 
                 nb_voisins=50, verbose=True, seed=42):
        """
        Initialise l'algorithme de recherche tabou
        
        Args:
            instance: Objet InstanceVRP contenant les données du problème
            nb_iterations (int): Nombre d'itérations totales
            taille_tabu (int): Taille de la liste tabou (nombre de mouvements mémorisés)
            nb_voisins (int): Nombre de voisins à explorer à chaque itération
            verbose (bool): Afficher la progression (True/False)
        """
        self.instance = instance
        self.nb_iterations = nb_iterations
        self.taille_tabu = taille_tabu
        self.nb_voisins = nb_voisins
        self.verbose = verbose
        self.seed = seed

        # Set random seed for reproducibility
        random.seed(self.seed)
        
        # Historique pour suivre la progression
        self.meilleure_solution = None
        self.meilleur_cout = float('inf')
        self.historique_couts = []
        self.liste_tabu = []  # Liste des mouvements tabous
        self.iterations_sans_amelioration = 0
    
    def resoudre(self):
        """
        Exécute l'algorithme de recherche tabou
        
        Processus:
        1. Génère une solution initiale
        2. Pour chaque itération:
           - Génère des voisins (mouvements)
           - Sélectionne le meilleur voisin acceptable
           - Met à jour la liste tabou
           - Met à jour la meilleure solution trouvée
        
        Returns:
            SolutionVRP: Meilleure solution trouvée
        """
        # Générer une solution initiale
        solution_actuelle = self._generer_solution_initiale()
        solution_actuelle.evaluer_cout(
            self.instance.matrice_distances,
            self.instance.vehicules,
            self.instance.demandes  # Pass demandes for penalty calculation
        )

        # Garder une copie pour comparaison (initial vs optimisé)
        self.solution_initiale = solution_actuelle.copie()
        
        self.meilleure_solution = solution_actuelle.copie()
        self.meilleur_cout = solution_actuelle.cout
        
        if self.verbose:
            print("\n" + "="*70)
            print("  🔍 ALGORITHME DE RECHERCHE TABOU")
            print("="*70)
            print(f"  Solution initiale: {solution_actuelle.cout:.2f} €")
            print(f"  Itérations: {self.nb_iterations}")
            print(f"  Taille tabou: {self.taille_tabu}")
            print("-"*70 + "\n")
        
        # Boucle principale
        for iteration in range(self.nb_iterations):
            # Générer les voisins
            voisins = self._generer_voisins(solution_actuelle, self.nb_voisins)
            
            # Sélectionner le meilleur voisin acceptable
            meilleur_voisin = None
            meilleur_cout_voisin = float('inf')
            
            for voisin, mouvement in voisins:
                voisin.evaluer_cout(
                    self.instance.matrice_distances,
                    self.instance.vehicules,
                    self.instance.demandes  # Pass demandes for penalty calculation
                )
                
                # Critère d'acceptation: non-tabou OU aspiration
                est_tabu = self._est_tabu(mouvement)
                satisfait_aspiration = voisin.cout < self.meilleur_cout
                
                if (not est_tabu or satisfait_aspiration) and voisin.cout < meilleur_cout_voisin:
                    meilleur_voisin = voisin
                    meilleur_cout_voisin = voisin.cout
                    meilleur_mouvement = mouvement
            
            # Si aucun voisin acceptable, prendre le moins tabou
            if meilleur_voisin is None and voisins:
                meilleur_voisin, meilleur_mouvement = min(
                    voisins,
                    key=lambda x: x[0].cout
                )
                meilleur_voisin.evaluer_cout(
                    self.instance.matrice_distances,
                    self.instance.vehicules,
                    self.instance.demandes  # Pass demandes for penalty calculation
                )
                meilleur_cout_voisin = meilleur_voisin.cout
            
            # Mise à jour de la solution actuelle
            if meilleur_voisin:
                solution_actuelle = meilleur_voisin
                
                # Ajouter le mouvement à la liste tabou
                self._ajouter_tabu(meilleur_mouvement)
                
                # Mise à jour de la meilleure solution
                if solution_actuelle.cout < self.meilleur_cout:
                    self.meilleure_solution = solution_actuelle.copie()
                    self.meilleur_cout = solution_actuelle.cout
                    self.iterations_sans_amelioration = 0
                    if self.verbose:
                        print(f"  ✓ Itération {iteration+1:4d}: "
                              f"Nouvelle meilleure solution = {self.meilleur_cout:.2f} €")
                else:
                    self.iterations_sans_amelioration += 1
            
            self.historique_couts.append(self.meilleur_cout)
            
            # Critère d'arrêt: pas d'amélioration depuis X itérations
            if self.iterations_sans_amelioration > 100:
                if self.verbose:
                    print(f"\n  ⏹️  Arrêt anticipé: pas d'amélioration depuis 100 itérations")
                break
        
        if self.verbose:
            print("-"*70)
            print(f"  ✅ Meilleure solution trouvée: {self.meilleur_cout:.2f} €")
            print(f"  📊 Véhicules utilisés: {self.meilleure_solution.nombre_vehicules_utilises()}")
            print("="*70 + "\n")
        
        return self.meilleure_solution
    
    def _generer_solution_initiale(self):
        """
        Génère une solution initiale garantissant que TOUTES les demandes
        sont livrables (origine avant destination dans la route).
        
        Stratégie:
        - Pour chaque demande, ajouter origine puis destination dans cet ordre
        - Distribuer les demandes entre véhicules de manière round-robin
        
        Returns:
            SolutionVRP: Solution initiale avec toutes demandes satisfaites
        """
        routes = {v_id: [v.depot_base] for v_id, v in self.instance.vehicules.items()}
        vehicule_ids = list(self.instance.vehicules.keys())
        
        # Distribuer les demandes en round-robin pour équilibrer la charge
        for idx, demande in enumerate(self.instance.demandes):
            vehicule_id = vehicule_ids[idx % len(vehicule_ids)]
            route = routes[vehicule_id]
            
            # IMPORTANT: toujours ajouter origine PUIS destination dans cet ordre
            # pour garantir que la demande est satisfaite (origine < destination)
            
            # Trouver la position de l'origine si elle existe déjà
            if demande.origine in route:
                pos_origine = route.index(demande.origine)
            else:
                # Ajouter l'origine avant le retour au dépôt (ou à la fin)
                pos_origine = len(route)  # sera inséré à la fin
                route.append(demande.origine)
            
            # Ajouter la destination APRÈS l'origine
            if demande.destination in route:
                # Vérifier si destination est après origine, sinon déplacer
                pos_dest = route.index(demande.destination)
                if pos_dest <= pos_origine:
                    # Déplacer destination après origine
                    route.pop(pos_dest)
                    # Recalculer pos_origine car on a supprimé un élément avant
                    pos_origine = route.index(demande.origine)
                    route.insert(pos_origine + 1, demande.destination)
            else:
                # Ajouter destination juste après origine
                pos_origine = route.index(demande.origine)
                route.insert(pos_origine + 1, demande.destination)
        
        # Fermer les routes (retour au dépôt de base)
        for v_id, v in self.instance.vehicules.items():
            if len(routes[v_id]) > 1 and routes[v_id][-1] != v.depot_base:
                routes[v_id].append(v.depot_base)
        
        return SolutionVRP(routes=routes)
    
    def _generer_voisins(self, solution, nb_voisins):
        """
        Génère des solutions voisines par mouvements locaux
        
        Mouvements appliqués:
        - 2-opt: Inverse une portion de route
        - Relocation: Déplace un dépôt d'une route à une autre
        - Échange: Échange deux dépôts entre routes
        
        Args:
            solution: Solution courante
            nb_voisins (int): Nombre de voisins à générer
        
        Returns:
            list: [(solution_voisin, mouvement), ...]
        """
        voisins = []
        
        for _ in range(nb_voisins):
            voisin = solution.copie()
            mouvement = self._appliquer_mouvement_aleatoire(voisin)
            if mouvement:
                voisins.append((voisin, mouvement))
        
        return voisins
    
    def _appliquer_mouvement_aleatoire(self, solution):
        """
        Applique un mouvement aléatoire à la solution
        
        Returns:
            str: Description du mouvement appliqué
        """
        type_mouvement = random.choice(['2-opt', 'relocation', 'echange'])
        
        if type_mouvement == '2-opt':
            return self._mouvement_2opt(solution)
        elif type_mouvement == 'relocation':
            return self._mouvement_relocation(solution)
        else:  # echange
            return self._mouvement_echange(solution)
    
    def _mouvement_2opt(self, solution):
        """
        Mouvement 2-opt: Inverse une portion de route
        Aide à éliminer les croisements entre routes
        
        Returns:
            str: Description du mouvement
        """
        vehicule_ids = list(solution.routes.keys())
        vehicule_id = random.choice(vehicule_ids)
        route = solution.routes[vehicule_id]
        
        if len(route) < 4:  # Besoin d'au moins 4 nœuds pour inverser
            return None
        
        i = random.randint(1, len(route) - 3)
        j = random.randint(i + 2, len(route) - 1)
        
        # Inverser la portion [i:j]
        route[i:j] = route[i:j][::-1]
        
        return f"2-opt: Véhicule {vehicule_id}, positions {i}-{j}"
    
    def _mouvement_relocation(self, solution):
        """
        Mouvement de relocation: Déplace un dépôt d'une route à une autre
        Permet de redistribuer les dépôts entre véhicules
        
        Returns:
            str: Description du mouvement
        """
        vehicule_ids = list(solution.routes.keys())
        
        # Choisir un véhicule source avec au moins 3 nœuds
        sources_possibles = [
            v_id for v_id in vehicule_ids 
            if len(solution.routes[v_id]) > 3
        ]
        
        if not sources_possibles:
            return None
        
        v_source = random.choice(sources_possibles)
        route_source = solution.routes[v_source]
        
        # Choisir un dépôt à déplacer (pas le dépôt de base)
        idx_depot = random.randint(1, len(route_source) - 2)
        depot_a_deplacer = route_source[idx_depot]
        
        # Choisir un véhicule destination différent
        v_destinations = [v_id for v_id in vehicule_ids if v_id != v_source]
        if not v_destinations:
            return None
        
        v_dest = random.choice(v_destinations)
        route_dest = solution.routes[v_dest]
        
        # Ajouter le dépôt à la destination (avant le retour au dépôt)
        if len(route_dest) > 1:
            idx_insertion = random.randint(1, len(route_dest) - 1)
            route_dest.insert(idx_insertion, depot_a_deplacer)
        
        # Enlever de la source
        route_source.pop(idx_depot)
        
        return f"Relocation: Dépôt {depot_a_deplacer}, {v_source}→{v_dest}"
    
    def _mouvement_echange(self, solution):
        """
        Mouvement d'échange: Échange deux dépôts de routes différentes
        Réorganise rapidement la structure des routes
        
        Returns:
            str: Description du mouvement
        """
        vehicule_ids = list(solution.routes.keys())
        
        # Choisir deux véhicules différents
        if len(vehicule_ids) < 2:
            return None
        
        v1, v2 = random.sample(vehicule_ids, 2)
        route1 = solution.routes[v1]
        route2 = solution.routes[v2]
        
        # Vérifier qu'il y a des éléments à échanger
        if len(route1) < 3 or len(route2) < 3:
            return None
        
        # Choisir des indices à échanger (pas le dépôt de base)
        idx1 = random.randint(1, len(route1) - 2)
        idx2 = random.randint(1, len(route2) - 2)
        
        # Échanger
        route1[idx1], route2[idx2] = route2[idx2], route1[idx1]
        
        return f"Échange: Dépôt {route1[idx1]} ↔ {route2[idx2]}"
    
    def _ajouter_tabu(self, mouvement):
        """
        Ajoute un mouvement à la liste tabou
        Maintient une taille maximale de liste
        
        Args:
            mouvement (str): Description du mouvement à ajouter
        """
        self.liste_tabu.append(mouvement)
        
        # Limiter la taille de la liste tabou
        if len(self.liste_tabu) > self.taille_tabu:
            self.liste_tabu.pop(0)
    
    def _est_tabu(self, mouvement):
        """
        Vérifie si un mouvement est dans la liste tabou
        
        Args:
            mouvement (str): Description du mouvement
        
        Returns:
            bool: True si le mouvement est tabou
        """
        return mouvement in self.liste_tabu
    
    def afficher_historique(self):
        """Affiche l'évolution du meilleur coût au fil des itérations"""
        print("\n" + "="*70)
        print("  📈 ÉVOLUTION DE LA MEILLEURE SOLUTION")
        print("="*70)
        
        if len(self.historique_couts) == 0:
            print("  Aucun historique disponible")
            return
        
        # Afficher les 5 dernières améliorations
        print(f"  Coût initial   : {self.historique_couts[0]:.2f} €")
        print(f"  Coût final     : {self.historique_couts[-1]:.2f} €")
        
        # Trouver les points clés de l'historique
        couts_croissants = []
        min_cout = float('inf')
        for i, cout in enumerate(self.historique_couts):
            if cout < min_cout:
                min_cout = cout
                couts_croissants.append((i, cout))
        
        print(f"\n  Améliorations majeures ({len(couts_croissants)} trouvées):")
        for iteration, cout in couts_croissants[-5:]:  # 5 dernières
            print(f"    - Itération {iteration+1}: {cout:.2f} €")
        
        print("="*70 + "\n")
