"""
Classe Depot - Représente un dépôt dans le réseau de distribution

RÔLE: Un dépôt est un point géographique où:
- Les colis peuvent être ramassés (origine)
- Les colis peuvent être livrés (destination)  
- Les colis peuvent transiter (transbordement)

VERSION SIMPLIFIÉE: Pas besoin de coordonnées (x, y)
Les distances sont définies directement dans une matrice
"""


class Depot:
    def __init__(self, id, nom=None):
        """
        Crée un dépôt
        
        Args:
            id (int): Identifiant unique du dépôt (0, 1, 2, ...)
            nom (str): Nom du dépôt (ex: "Casablanca", "Rabat", "Tanger")
        
        Exemple:
            depot1 = Depot(0, "Casablanca")
            depot2 = Depot(1, "Rabat")
        """
        self.id = id
        self.nom = nom or f"Depot_{id}"
    
    def __repr__(self):
        return f"Depot(id={self.id}, nom={self.nom})"
    
    def __eq__(self, other):
        return isinstance(other, Depot) and self.id == other.id
    
    def __hash__(self):
        return hash(self.id)
