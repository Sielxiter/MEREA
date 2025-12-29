"""
Classe InstanceVRP - Contient TOUTES les données du problème

RÔLE: Cette classe centralise:
- Tous les dépôts du réseau
- Tous les véhicules disponibles
- Toutes les demandes à satisfaire
- La matrice des distances entre dépôts

VERSION SIMPLIFIÉE: La matrice de distances est fournie directement
(pas de calcul à partir de coordonnées x, y)
"""
import numpy as np


class InstanceVRP:
    def __init__(self, nom="Instance VRP"):
        """
        Crée une instance vide du problème VRP
        
        Args:
            nom (str): Nom descriptif de l'instance
        """
        self.nom = nom
        self.depots = []           # Liste de tous les dépôts
        self.vehicules = {}        # {vehicule_id: objet Vehicule}
        self.demandes = []         # Liste de toutes les demandes
        self.matrice_distances = None  # Tableau 2D des distances
    
    def ajouter_depot(self, depot):
        """
        Ajoute un dépôt à l'instance
        
        Args:
            depot (Depot): Objet Depot à ajouter
        """
        self.depots.append(depot)
    
    def ajouter_vehicule(self, vehicule):
        """
        Ajoute un véhicule à l'instance
        
        Args:
            vehicule (Vehicule): Objet Vehicule à ajouter
        """
        self.vehicules[vehicule.id] = vehicule
    
    def ajouter_demande(self, demande):
        """
        Ajoute une demande à l'instance
        
        Args:
            demande (Demande): Objet Demande à ajouter
        """
        self.demandes.append(demande)
    
    def set_matrice_distances(self, matrice):
        """
        Définit la matrice de distances entre les dépôts
        
        Args:
            matrice: Tableau 2D (numpy array ou liste de listes)
                    matrice[i][j] = distance du dépôt i vers le dépôt j
        
        Exemple:
            # 3 dépôts: Casablanca (0), Rabat (1), Tanger (2)
            distances = [
                [  0,  40, 120],  # Depuis Casablanca
                [ 40,   0,  50],  # Depuis Rabat
                [120,  50,   0]   # Depuis Tanger
            ]
            instance.set_matrice_distances(distances)
        """
        if isinstance(matrice, list):
            self.matrice_distances = np.array(matrice, dtype=float)
        else:
            self.matrice_distances = matrice
    
    def afficher_matrice_distances(self):
        """Affiche la matrice de distances de façon lisible"""
        if self.matrice_distances is None:
            print("❌ Matrice de distances non définie")
            return
        
        print("\n📏 MATRICE DES DISTANCES (km):")
        print("="*60)
        
        # En-tête
        header = "       "
        for depot in self.depots:
            header += f"{depot.nom[:8]:>10}"
        print(header)
        print("-"*60)
        
        # Lignes
        for i, depot_from in enumerate(self.depots):
            ligne = f"{depot_from.nom[:8]:>6} "
            for j in range(len(self.depots)):
                ligne += f"{self.matrice_distances[i][j]:>10.1f}"
            print(ligne)
        print("="*60 + "\n")
    
    def valider(self):
        """
        Vérifie que l'instance est cohérente
        
        Vérifie:
        - Il y a au moins un dépôt, un véhicule, une demande
        - Les demandes référencent des dépôts existants
        - La matrice de distances est définie
        - La matrice a la bonne taille
        
        Returns:
            list: Liste des erreurs trouvées (vide si tout est OK)
        """
        erreurs = []
        
        if not self.depots:
            erreurs.append("❌ Aucun dépôt défini")
        
        if not self.vehicules:
            erreurs.append("❌ Aucun véhicule défini")
        
        if not self.demandes:
            erreurs.append("❌ Aucune demande définie")
        
        if self.matrice_distances is None:
            erreurs.append("❌ Matrice de distances non définie")
        else:
            # Vérifier la taille de la matrice
            n = len(self.depots)
            if self.matrice_distances.shape != (n, n):
                erreurs.append(f"❌ Matrice de distances invalide: attendu {n}x{n}, reçu {self.matrice_distances.shape}")
        
        # Vérifier la cohérence des demandes
        depot_ids = {d.id for d in self.depots}
        for demande in self.demandes:
            if demande.origine not in depot_ids:
                erreurs.append(f"❌ Demande {demande.id}: origine {demande.origine} inexistante")
            if demande.destination not in depot_ids:
                erreurs.append(f"❌ Demande {demande.id}: destination {demande.destination} inexistante")
        
        # Vérifier les dépôts de base des véhicules
        for vehicule_id, vehicule in self.vehicules.items():
            if vehicule.depot_base not in depot_ids:
                erreurs.append(f"❌ Véhicule {vehicule_id}: depot_base {vehicule.depot_base} inexistant")
        
        return erreurs
    
    def afficher_resume(self):
        """Affiche un résumé lisible de l'instance"""
        print("\n" + "="*70)
        print(f"  📦 INSTANCE VRP: {self.nom}")
        print("="*70)
        print(f"  🏢 Dépôts      : {len(self.depots)}")
        for depot in self.depots:
            print(f"      - {depot}")
        
        print(f"\n  🚚 Véhicules   : {len(self.vehicules)}")
        for vehicule in self.vehicules.values():
            print(f"      - {vehicule}")
        
        print(f"\n  📋 Demandes    : {len(self.demandes)}")
        for demande in self.demandes:
            print(f"      - {demande}")
        
        print(f"\n  📏 Distances   : {'✅ Définie' if self.matrice_distances is not None else '❌ Non définie'}")
        
        erreurs = self.valider()
        if erreurs:
            print(f"\n  ⚠️  ERREURS DÉTECTÉES:")
            for err in erreurs:
                print(f"      {err}")
        else:
            print(f"\n  ✅ Instance valide et prête à résoudre!")
        
        print("="*70 + "\n")
    
    def __repr__(self):
        return (f"InstanceVRP({self.nom}: "
                f"{len(self.depots)} dépôts, "
                f"{len(self.vehicules)} véhicules, "
                f"{len(self.demandes)} demandes)")

