"""
Classe Demande - Représente un colis à transporter

RÔLE: Une demande est une requête de transport:
- Doit partir du dépôt d'origine
- Doit arriver au dépôt de destination
- Peut transiter par d'autres dépôts (transbordement)
"""


class Demande:
    def __init__(self, id, origine, destination, poids, volume, priorite=1):
        """
        Crée une demande de transport
        
        Args:
            id (int): Identifiant unique de la demande (1, 2, 3, ...)
            origine (int): ID du dépôt d'origine (où ramasser)
            destination (int): ID du dépôt de destination (où livrer)
            poids (float): Poids du colis (kg)
            volume (float): Volume du colis (m³)
            priorite (int): Priorité (1=normale, 2=haute, 3=urgente)
        
        Exemple:
            colis = Demande(1, origine=0, destination=2, poids=60, volume=5)
            # Colis de 60kg de Casablanca (0) vers Tanger (2)
        """
        self.id = id
        self.origine = origine
        self.destination = destination
        self.poids = poids
        self.volume = volume
        self.priorite = priorite
    
    def __repr__(self):
        return (f"Demande(id={self.id}, {self.poids}kg/{self.volume}m³, "
                f"{self.origine}→{self.destination}, P={self.priorite})")
    
    def __eq__(self, other):
        return isinstance(other, Demande) and self.id == other.id
    
    def __hash__(self):
        return hash(self.id)