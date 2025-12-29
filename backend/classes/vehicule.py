"""
Classe Vehicule - Représente un camion de transport

RÔLE: Un véhicule peut:
- Transporter plusieurs demandes en même temps
- Visiter plusieurs dépôts dans une tournée
- A des limites de capacité (poids ET volume)
"""


class Vehicule:
    def __init__(self, id, capacite_poids, capacite_volume, cout_km, depot_base=0, nom=None):
        """
        Crée un véhicule
        
        Args:
            id (int): Identifiant unique du véhicule (1, 2, 3, ...)
            capacite_poids (float): Capacité maximale en poids (kg)
            capacite_volume (float): Capacité maximale en volume (m³)
            cout_km (float): Coût par kilomètre parcouru (€/km)
            depot_base (int): ID du dépôt de départ/retour (généralement 0)
            nom (str): Nom optionnel du véhicule
        
        Exemple:
            camion = Vehicule(1, 150, 20, 2.0, depot_base=0, nom="Camion A")
        """
        self.id = id
        self.capacite_poids = capacite_poids
        self.capacite_volume = capacite_volume
        self.cout_km = cout_km
        self.depot_base = depot_base
        self.nom = nom or f"Vehicule_{id}"
    
    def peut_charger(self, poids, volume):
        """
        Vérifie si le véhicule peut transporter une charge donnée
        
        Args:
            poids (float): Poids à charger (kg)
            volume (float): Volume à charger (m³)
        
        Returns:
            bool: True si la charge respecte les deux capacités
        """
        return poids <= self.capacite_poids and volume <= self.capacite_volume
    
    def __repr__(self):
        return (f"Vehicule(id={self.id}, nom={self.nom}, "
                f"Q={self.capacite_poids}kg, V={self.capacite_volume}m³, "
                f"cout={self.cout_km}€/km)")
    
    def __eq__(self, other):
        return isinstance(other, Vehicule) and self.id == other.id
    
    def __hash__(self):
        return hash(self.id)