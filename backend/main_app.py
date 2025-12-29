"""
Interface Graphique Moderne VRP Multi-Dépôts avec Navigation par Étapes
Étapes: 1. Véhicules → 2. Demandes → 3. Méthode → 4. Résolution → 5. Export
Couleurs: Palette Cash Plus (turquoise/bleu)
"""

import tkinter as tk
from tkinter import ttk, messagebox, filedialog
import sys
import os

# Configuration des chemins
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(current_dir, 'classes'))
sys.path.insert(0, os.path.join(current_dir, 'models'))

from depot import Depot
from vehicule import Vehicule
from demande import Demande
from instance_vrp import InstanceVRP
from ag_vrp import AlgorithmeGenetiqueVRP
from tabou import AlgorithmeTabou
from utilitaires_ag import AnalyseurSolution, generer_rapport_html

# Villes du Maroc
VILLES_MAROC = [
    "Casablanca", "Rabat", "Fès", "Marrakech", "Tanger",
    "Agadir", "Meknès", "Oujda", "Kenitra", "Tétouan",
    "Safi", "El Jadida", "Nador", "Khouribga", "Beni Mellal",
    "Khemisset", "Mohammedia", "Taza"
]

# Matrice de distances (km)
DISTANCES_MAROC = [
    [0, 90, 300, 240, 340, 510, 240, 580, 50, 390, 200, 100, 630, 120, 210, 80, 25, 360],
    [90, 0, 210, 330, 250, 600, 150, 490, 40, 300, 290, 190, 540, 180, 270, 110, 115, 270],
    [300, 210, 0, 480, 290, 770, 60, 350, 250, 180, 460, 410, 410, 360, 240, 270, 325, 120],
    [240, 330, 480, 0, 570, 250, 420, 810, 280, 620, 160, 140, 860, 130, 90, 200, 265, 540],
    [340, 250, 290, 570, 0, 820, 340, 420, 290, 70, 600, 450, 350, 490, 610, 380, 365, 230],
    [510, 600, 770, 250, 820, 0, 710, 1060, 550, 890, 280, 410, 1110, 380, 160, 470, 535, 830],
    [240, 150, 60, 420, 340, 710, 0, 440, 190, 290, 400, 350, 490, 300, 300, 200, 265, 180],
    [580, 490, 350, 810, 420, 1060, 440, 0, 530, 350, 840, 690, 60, 740, 850, 640, 605, 290],
    [50, 40, 250, 280, 290, 550, 190, 530, 0, 340, 240, 140, 580, 140, 250, 70, 75, 310],
    [390, 300, 180, 620, 70, 890, 290, 350, 340, 0, 650, 500, 280, 540, 660, 430, 415, 160],
    [200, 290, 460, 160, 600, 280, 400, 840, 240, 650, 0, 100, 890, 80, 70, 160, 225, 520],
    [100, 190, 410, 140, 450, 410, 350, 690, 140, 500, 100, 0, 740, 20, 130, 60, 125, 470],
    [630, 540, 410, 860, 350, 1110, 490, 60, 580, 280, 890, 740, 0, 790, 900, 690, 655, 230],
    [120, 180, 360, 130, 490, 380, 300, 740, 140, 540, 80, 20, 790, 0, 100, 80, 145, 420],
    [210, 270, 240, 90, 610, 160, 300, 850, 250, 660, 70, 130, 900, 100, 0, 170, 235, 530],
    [80, 110, 270, 200, 380, 470, 200, 640, 70, 430, 160, 60, 690, 80, 170, 0, 105, 330],
    [25, 115, 325, 265, 365, 535, 265, 605, 75, 415, 225, 125, 655, 145, 235, 105, 0, 385],
    [360, 270, 120, 540, 230, 830, 180, 290, 310, 160, 520, 470, 230, 420, 530, 330, 385, 0]
]


class ModernVRPApp:
    """Application VRP avec navigation par étapes - Style Cash Plus"""
    
    # Palette Cash Plus (turquoise/bleu)
    COLORS = {
        'bg_main': '#F7F9FB',           # Fond gris très clair
        'bg_card': '#FFFFFF',           # Blanc pur
        'primary': '#00A9A5',           # Turquoise Cash Plus
        'primary_hover': '#008E8A',     # Turquoise foncé
        'success': '#92E3A9',           # Vert menthe
        'success_hover': '#6BCF7F',     # Vert hover
        'info': '#4ECDC4',              # Turquoise clair
        'info_hover': '#3DBDB5',        # Turquoise info hover
        'warning': '#FFE66D',           # Jaune doux
        'warning_hover': '#FFD93D',     # Jaune hover
        'accent': '#00C9C3',            # Turquoise accent
        'text_dark': '#2D3748',         # Texte foncé
        'text_light': '#718096',        # Texte gris
        'border': '#E2E8F0',            # Bordure gris clair
        'step_active': '#00A9A5',       # Étape active (turquoise)
        'step_done': '#92E3A9',         # Étape terminée (vert)
        'step_pending': '#E2E8F0',      # Étape en attente
        'header_bg': '#00A9A5'          # Header turquoise
    }

    def __init__(self, root):
        self.root = root
        self.root.title("🚚 VRP Multi-Dépôts - Système Intelligent de Routage")
        self.root.geometry("1200x800")
        self.root.configure(bg=self.COLORS['bg_main'])
        
        # Données
        self.instance = InstanceVRP("Réseau Maroc")
        self.vehicules_liste = []
        self.demandes_liste = []
        self.solution = None
        self.methode_selectionnee = None
        self.ag_indicator_label = None
        
        # Étape courante
        self.etape_actuelle = 1
        
        # Initialiser les dépôts
        self._initialiser_depots()
        
        # Créer l'interface
        self._creer_interface()
    
    def _initialiser_depots(self):
        """Initialise tous les dépôts du Maroc"""
        self.depots_dict = {}
        for i, ville in enumerate(VILLES_MAROC):
            depot = Depot(i, ville)
            self.instance.ajouter_depot(depot)
            self.depots_dict[ville] = i
        self.instance.set_matrice_distances(DISTANCES_MAROC)
    
    def _creer_interface(self):
        """Crée l'interface principale"""
        
        # HEADER Cash Plus
        header = tk.Frame(self.root, bg=self.COLORS['header_bg'], height=100)
        header.pack(fill=tk.X)
        header.pack_propagate(False)
        
        titre_frame = tk.Frame(header, bg=self.COLORS['header_bg'])
        titre_frame.pack(expand=True)
        
        tk.Label(
            titre_frame,
            text="🚚 VRP Multi-Dépôts",
            font=("Segoe UI", 28, "bold"),
            bg=self.COLORS['header_bg'],
            fg="white"
        ).pack()
        
        tk.Label(
            titre_frame,
            text="Système Intelligent de Routage et d'Optimisation",
            font=("Segoe UI", 12),
            bg=self.COLORS['header_bg'],
            fg="white"
        ).pack()
        
        # INDICATEUR D'ÉTAPES
        self.steps_frame = tk.Frame(self.root, bg=self.COLORS['bg_main'], height=80)
        self.steps_frame.pack(fill=tk.X, pady=20)
        self.steps_frame.pack_propagate(False)
        self._creer_indicateur_etapes()
        
        # CONTENEUR PRINCIPAL
        self.main_container = tk.Frame(self.root, bg=self.COLORS['bg_main'])
        self.main_container.pack(fill=tk.BOTH, expand=True, padx=30, pady=10)
        
        # FRAMES POUR CHAQUE ÉTAPE
        self.frames_etapes = {}
        for i in range(1, 6):
            frame = tk.Frame(self.main_container, bg=self.COLORS['bg_main'])
            self.frames_etapes[i] = frame
        
        # Créer le contenu de chaque étape
        self._creer_etape_vehicules()
        self._creer_etape_demandes()
        self._creer_etape_methode()
        self._creer_etape_resolution()
        self._creer_etape_export()
        
        # FOOTER
        self._creer_footer()
        
        # Afficher la première étape
        self._afficher_etape(1)
    
    def _creer_indicateur_etapes(self):
        """Crée l'indicateur visuel des étapes"""
        steps_container = tk.Frame(self.steps_frame, bg=self.COLORS['bg_main'])
        steps_container.pack(expand=True)
        
        etapes = [
            ("1", "🚛 Véhicules"),
            ("2", "📦 Demandes"),
            ("3", "⚙️ Méthode"),
            ("4", "🔍 Résolution"),
            ("5", "💾 Export")
        ]
        
        self.step_labels = []
        
        for i, (num, texte) in enumerate(etapes):
            step_frame = tk.Frame(steps_container, bg=self.COLORS['bg_main'])
            step_frame.pack(side=tk.LEFT, padx=15)
            
            circle = tk.Label(
                step_frame,
                text=num,
                font=("Segoe UI", 14, "bold"),
                bg=self.COLORS['step_pending'],
                fg="white",
                width=3,
                height=1,
                relief=tk.FLAT
            )
            circle.pack()
            
            label = tk.Label(
                step_frame,
                text=texte,
                font=("Segoe UI", 10),
                bg=self.COLORS['bg_main'],
                fg=self.COLORS['text_light']
            )
            label.pack()
            
            self.step_labels.append((circle, label))
            
            if i < len(etapes) - 1:
                tk.Label(
                    steps_container,
                    text="→",
                    font=("Segoe UI", 18),
                    bg=self.COLORS['bg_main'],
                    fg=self.COLORS['step_pending']
                ).pack(side=tk.LEFT, padx=5)
    
    def _mettre_a_jour_indicateur(self):
        """Met à jour l'indicateur d'étapes"""
        for i, (circle, label) in enumerate(self.step_labels, 1):
            if i < self.etape_actuelle:
                circle.config(bg=self.COLORS['step_done'])
                label.config(fg=self.COLORS['text_dark'])
            elif i == self.etape_actuelle:
                circle.config(bg=self.COLORS['step_active'])
                label.config(fg=self.COLORS['text_dark'], font=("Segoe UI", 10, "bold"))
            else:
                circle.config(bg=self.COLORS['step_pending'])
                label.config(fg=self.COLORS['text_light'], font=("Segoe UI", 10))
    
    def _creer_etape_vehicules(self):
        """ÉTAPE 1: Gestion des véhicules"""
        frame = self.frames_etapes[1]
        
        card = self._creer_card(frame, "🚛 Configuration de la Flotte")
        card.pack(fill=tk.BOTH, expand=True)
        
        # Formulaire
        form = tk.Frame(card, bg=self.COLORS['bg_card'])
        form.pack(fill=tk.X, padx=20, pady=10)
        
        row1 = tk.Frame(form, bg=self.COLORS['bg_card'])
        row1.pack(fill=tk.X, pady=5)
        self._creer_champ(row1, "ID:", "veh_id", str(len(self.vehicules_liste) + 1), width=10)
        self._creer_champ(row1, "Nom:", "veh_nom", "", width=25)
        
        row2 = tk.Frame(form, bg=self.COLORS['bg_card'])
        row2.pack(fill=tk.X, pady=5)
        self._creer_champ(row2, "Capacité poids (kg):", "veh_poids", "150", width=15)
        self._creer_champ(row2, "Capacité volume (m³):", "veh_volume", "20", width=15)
        
        row3 = tk.Frame(form, bg=self.COLORS['bg_card'])
        row3.pack(fill=tk.X, pady=5)
        self._creer_champ(row3, "Coût/km (€):", "veh_cout", "2.0", width=15)
        
        tk.Label(row3, text="Dépôt de base:", bg=self.COLORS['bg_card'], 
                fg=self.COLORS['text_dark'], font=("Segoe UI", 10)).pack(side=tk.LEFT, padx=5)
        self.veh_depot = ttk.Combobox(row3, values=VILLES_MAROC, width=20, font=("Segoe UI", 10))
        self.veh_depot.pack(side=tk.LEFT, padx=5)
        self.veh_depot.set("Casablanca")
        
        # Boutons
        btn_frame = tk.Frame(card, bg=self.COLORS['bg_card'])
        btn_frame.pack(pady=15)
        
        action_row = tk.Frame(btn_frame, bg=self.COLORS['bg_card'])
        action_row.pack(pady=5)
        
        self._creer_bouton(action_row, "➕ Ajouter Véhicule", self._ajouter_vehicule, 
                          self.COLORS['success'], self.COLORS['success_hover']).pack(side=tk.LEFT, padx=5)
        self._creer_bouton(action_row, "🗑️ Supprimer Dernier", self._supprimer_vehicule, 
                          self.COLORS['warning'], self.COLORS['warning_hover']).pack(side=tk.LEFT, padx=5)
        
        next_row = tk.Frame(btn_frame, bg=self.COLORS['bg_card'])
        next_row.pack(pady=10)
        self._creer_bouton(next_row, "Suivant: Demandes →", lambda: self._aller_a_etape(2), 
                          self.COLORS['primary'], self.COLORS['primary_hover'], font_size=12).pack()
        
        # Liste
        liste_frame = tk.Frame(card, bg=self.COLORS['bg_card'])
        liste_frame.pack(fill=tk.BOTH, expand=True, padx=20, pady=10)
        
        tk.Label(liste_frame, text="📋 Véhicules enregistrés:", bg=self.COLORS['bg_card'],
                fg=self.COLORS['text_dark'], font=("Segoe UI", 11, "bold")).pack(anchor=tk.W, pady=5)
        
        list_container = tk.Frame(liste_frame, bg=self.COLORS['bg_card'], relief=tk.SUNKEN, bd=1)
        list_container.pack(fill=tk.BOTH, expand=True)
        
        scrollbar = tk.Scrollbar(list_container)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        
        self.veh_listbox = tk.Listbox(
            list_container,
            font=("Consolas", 10),
            yscrollcommand=scrollbar.set,
            bg="#FAFAFA",
            fg=self.COLORS['text_dark'],
            selectbackground=self.COLORS['primary'],
            relief=tk.FLAT
        )
        self.veh_listbox.pack(fill=tk.BOTH, expand=True)
        scrollbar.config(command=self.veh_listbox.yview)
    
    def _creer_etape_demandes(self):
        """ÉTAPE 2: Gestion des demandes"""
        frame = self.frames_etapes[2]
        
        card = self._creer_card(frame, "📦 Configuration des Demandes")
        card.pack(fill=tk.BOTH, expand=True)
        
        # Formulaire
        form = tk.Frame(card, bg=self.COLORS['bg_card'])
        form.pack(fill=tk.X, padx=20, pady=10)
        
        row1 = tk.Frame(form, bg=self.COLORS['bg_card'])
        row1.pack(fill=tk.X, pady=5)
        self._creer_champ(row1, "ID:", "dem_id", str(len(self.demandes_liste) + 1), width=10)
        
        tk.Label(row1, text="Origine:", bg=self.COLORS['bg_card'], 
                fg=self.COLORS['text_dark'], font=("Segoe UI", 10)).pack(side=tk.LEFT, padx=5)
        self.dem_origine = ttk.Combobox(row1, values=VILLES_MAROC, width=18, font=("Segoe UI", 10))
        self.dem_origine.pack(side=tk.LEFT, padx=5)
        self.dem_origine.set("Casablanca")
        
        tk.Label(row1, text="Destination:", bg=self.COLORS['bg_card'], 
                fg=self.COLORS['text_dark'], font=("Segoe UI", 10)).pack(side=tk.LEFT, padx=5)
        self.dem_destination = ttk.Combobox(row1, values=VILLES_MAROC, width=18, font=("Segoe UI", 10))
        self.dem_destination.pack(side=tk.LEFT, padx=5)
        self.dem_destination.set("Rabat")
        
        row2 = tk.Frame(form, bg=self.COLORS['bg_card'])
        row2.pack(fill=tk.X, pady=5)
        self._creer_champ(row2, "Poids (kg):", "dem_poids", "50", width=15)
        self._creer_champ(row2, "Volume (m³):", "dem_volume", "5", width=15)
        
        tk.Label(row2, text="Priorité:", bg=self.COLORS['bg_card'], 
                fg=self.COLORS['text_dark'], font=("Segoe UI", 10)).pack(side=tk.LEFT, padx=5)
        self.dem_priorite = ttk.Combobox(row2, values=[1, 2, 3], width=12, font=("Segoe UI", 10))
        self.dem_priorite.pack(side=tk.LEFT, padx=5)
        self.dem_priorite.set(1)
        
        # Boutons
        btn_frame = tk.Frame(card, bg=self.COLORS['bg_card'])
        btn_frame.pack(pady=15)
        
        action_row = tk.Frame(btn_frame, bg=self.COLORS['bg_card'])
        action_row.pack(pady=5)
        
        self._creer_bouton(action_row, "➕ Ajouter Demande", self._ajouter_demande, 
                          self.COLORS['success'], self.COLORS['success_hover']).pack(side=tk.LEFT, padx=5)
        self._creer_bouton(action_row, "🗑️ Supprimer Dernière", self._supprimer_demande, 
                          self.COLORS['warning'], self.COLORS['warning_hover']).pack(side=tk.LEFT, padx=5)
        
        nav_row = tk.Frame(btn_frame, bg=self.COLORS['bg_card'])
        nav_row.pack(pady=10)
        
        self._creer_bouton(nav_row, "← Retour", lambda: self._aller_a_etape(1), 
                          "#E2E8F0", "#D1D8E0").pack(side=tk.LEFT, padx=5)
        self._creer_bouton(nav_row, "Suivant: Méthode →", lambda: self._aller_a_etape(3), 
                          self.COLORS['info'], self.COLORS['info_hover'], font_size=12).pack(side=tk.LEFT, padx=5)
        
        # Liste
        liste_frame = tk.Frame(card, bg=self.COLORS['bg_card'])
        liste_frame.pack(fill=tk.BOTH, expand=True, padx=20, pady=10)
        
        tk.Label(liste_frame, text="📋 Demandes enregistrées:", bg=self.COLORS['bg_card'],
                fg=self.COLORS['text_dark'], font=("Segoe UI", 11, "bold")).pack(anchor=tk.W, pady=5)
        
        list_container = tk.Frame(liste_frame, bg=self.COLORS['bg_card'], relief=tk.SUNKEN, bd=1)
        list_container.pack(fill=tk.BOTH, expand=True)
        
        scrollbar = tk.Scrollbar(list_container)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        
        self.dem_listbox = tk.Listbox(
            list_container,
            font=("Consolas", 10),
            yscrollcommand=scrollbar.set,
            bg="#FAFAFA",
            fg=self.COLORS['text_dark'],
            selectbackground=self.COLORS['primary'],
            relief=tk.FLAT
        )
        self.dem_listbox.pack(fill=tk.BOTH, expand=True)
        scrollbar.config(command=self.dem_listbox.yview)
    
    def _creer_etape_methode(self):
        """ÉTAPE 3: Choix de la méthode"""
        frame = self.frames_etapes[3]
        
        card = self._creer_card(frame, "⚙️ Choix de la Méthode de Résolution")
        card.pack(fill=tk.BOTH, expand=True)
        
        canvas = tk.Canvas(card, bg=self.COLORS['bg_card'], highlightthickness=0)
        scrollbar = tk.Scrollbar(card, orient="vertical", command=canvas.yview)
        scrollable_frame = tk.Frame(canvas, bg=self.COLORS['bg_card'])
        
        scrollable_frame.bind(
            "<Configure>",
            lambda e: canvas.configure(scrollregion=canvas.bbox("all"))
        )
        
        canvas.create_window((0, 0), window=scrollable_frame, anchor="nw")
        canvas.configure(yscrollcommand=scrollbar.set)
        
        canvas.pack(side="left", fill="both", expand=True)
        scrollbar.pack(side="right", fill="y")
        
        info_frame = tk.Frame(scrollable_frame, bg=self.COLORS['bg_card'])
        info_frame.pack(fill=tk.X, padx=30, pady=20)
        
        tk.Label(
            info_frame,
            text="Sélectionnez l'algorithme d'optimisation:",
            font=("Segoe UI", 12),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_dark']
        ).pack(pady=10)
        
        # Méthodes
        methodes_container = tk.Frame(scrollable_frame, bg=self.COLORS['bg_card'])
        methodes_container.pack(expand=True, pady=20)
        
        ag_frame = self._creer_methode_card(
            methodes_container,
            "🧬 Algorithme Génétique",
            "Inspiré de l'évolution naturelle\n" +
            "• Excellent pour grandes instances\n" +
            "• Exploration large\n" +
            "• Converge vers optimum",
            "ag"
        )
        ag_frame.pack(side=tk.LEFT, padx=20)
        
        tabou_frame = self._creer_methode_card(
            methodes_container,
            "🔍 Recherche Tabou",
            "Recherche locale intelligente\n" +
            "• Évite les cycles\n" +
            "• Exploration efficace\n" +
            "• Convergence rapide",
            "tabou"
        )
        tabou_frame.pack(side=tk.LEFT, padx=20)
        
        # Configuration AG
        config_ag_frame = tk.Frame(scrollable_frame, bg=self.COLORS['bg_card'])
        config_ag_frame.pack(fill=tk.X, padx=30, pady=20)
        
        tk.Label(
            config_ag_frame,
            text="⚙️ Paramètres de l'Algorithme Génétique:",
            font=("Segoe UI", 11, "bold"),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_dark']
        ).pack(anchor=tk.W, pady=10)
        
        params_ag_frame = tk.Frame(config_ag_frame, bg=self.COLORS['bg_card'])
        params_ag_frame.pack(fill=tk.X)
        
        self._creer_champ(params_ag_frame, "Taille population:", "ag_pop", "100", width=15)
        self._creer_champ(params_ag_frame, "Nombre générations:", "ag_gen", "300", width=15)
        
        # Configuration Tabou
        config_tabou_frame = tk.Frame(scrollable_frame, bg=self.COLORS['bg_card'])
        config_tabou_frame.pack(fill=tk.X, padx=30, pady=20)
        
        tk.Label(
            config_tabou_frame,
            text="⚙️ Paramètres de la Recherche Tabou:",
            font=("Segoe UI", 11, "bold"),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_dark']
        ).pack(anchor=tk.W, pady=10)
        
        params_tabou_frame = tk.Frame(config_tabou_frame, bg=self.COLORS['bg_card'])
        params_tabou_frame.pack(fill=tk.X)
        
        self._creer_champ(params_tabou_frame, "Nombre itérations:", "tabou_iter", "500", width=15)
        self._creer_champ(params_tabou_frame, "Taille liste tabou:", "tabou_taille", "20", width=15)
        self._creer_champ(params_tabou_frame, "Nombre voisins:", "tabou_voisins", "50", width=15)
        
        tk.Label(scrollable_frame, text="", bg=self.COLORS['bg_card'], height=2).pack()
        
        nav_frame = tk.Frame(scrollable_frame, bg=self.COLORS['bg_card'])
        nav_frame.pack(pady=30)
        
        self._creer_bouton(nav_frame, "← Retour", lambda: self._aller_a_etape(2), 
                          "#F5F5F5", "#E0E0E0", font_size=12).pack(side=tk.LEFT, padx=20)
        
        btn_suivant = self._creer_bouton(nav_frame, "Suivant: Résolution →", 
                                         lambda: self._aller_a_etape(4), 
                                         self.COLORS['primary'], self.COLORS['primary_hover'], font_size=14)
        btn_suivant.config(padx=40, pady=15)
        btn_suivant.pack(side=tk.LEFT, padx=20)
    
    def _creer_methode_card(self, parent, titre, description, methode_id, disabled=False):
        """Crée une carte pour une méthode"""
        frame = tk.Frame(
            parent,
            bg=self.COLORS['bg_card'],
            relief=tk.RAISED,
            bd=2,
            width=300,
            height=250
        )
        frame.pack_propagate(False)
        
        tk.Label(
            frame,
            text=titre,
            font=("Segoe UI", 14, "bold"),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_dark']
        ).pack(pady=15)
        
        tk.Label(
            frame,
            text=description,
            font=("Segoe UI", 10),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_light'],
            justify=tk.LEFT
        ).pack(pady=10, padx=20)
        
        if not disabled:
            btn = self._creer_bouton(
                frame,
                "✓ Sélectionner",
                lambda: self._selectionner_methode(methode_id),
                self.COLORS['primary'],
                self.COLORS['primary_hover']
            )
        else:
            btn = tk.Button(
                frame,
                text="⏳ Bientôt disponible",
                font=("Segoe UI", 10, "bold"),
                bg="#CCCCCC",
                fg="#666666",
                relief=tk.FLAT,
                cursor="arrow",
                state=tk.DISABLED
            )
        btn.pack(pady=15)
        
        if methode_id == 'ag':
            self.ag_indicator_label = tk.Label(
                frame,
                text="",
                font=("Segoe UI", 9),
                bg=self.COLORS['bg_card'],
                fg=self.COLORS['success']
            )
            self.ag_indicator_label.pack()
        elif methode_id == 'tabou':
            self.tabou_indicator_label = tk.Label(
                frame,
                text="",
                font=("Segoe UI", 9),
                bg=self.COLORS['bg_card'],
                fg=self.COLORS['success']
            )
            self.tabou_indicator_label.pack()
        
        return frame
    
    def _creer_etape_resolution(self):
        """ÉTAPE 4: Résolution"""
        frame = self.frames_etapes[4]
        
        card = self._creer_card(frame, "🔍 Résolution en Cours")
        card.pack(fill=tk.BOTH, expand=True)
        
        main_container = tk.Frame(card, bg=self.COLORS['bg_card'])
        main_container.pack(fill=tk.BOTH, expand=True, padx=20, pady=10)
        
        # Bouton lancer
        btn_container = tk.Frame(main_container, bg=self.COLORS['bg_card'])
        btn_container.pack(pady=15)
        
        self.btn_resoudre = tk.Button(
            btn_container,
            text="🚀 LANCER LA RÉSOLUTION",
            command=self._resoudre,
            font=("Segoe UI", 16, "bold"),
            bg=self.COLORS['success'],
            fg="white",
            relief=tk.FLAT,
            cursor="hand2",
            padx=50,
            pady=20,
            activebackground=self.COLORS['success_hover']
        )
        self.btn_resoudre.pack()
        
        def on_enter(e):
            self.btn_resoudre['bg'] = self.COLORS['success_hover']
        
        def on_leave(e):
            self.btn_resoudre['bg'] = self.COLORS['success']
        
        self.btn_resoudre.bind("<Enter>", on_enter)
        self.btn_resoudre.bind("<Leave>", on_leave)
        
        tk.Label(
            main_container,
            text="Cliquez pour lancer l'optimisation.\nLe calcul peut prendre quelques instants...",
            font=("Segoe UI", 10),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_light'],
            justify=tk.CENTER
        ).pack(pady=5)
        
        # Navigation
        nav_container = tk.Frame(main_container, bg=self.COLORS['bg_card'], relief=tk.RAISED, bd=1)
        nav_container.pack(fill=tk.X, pady=15)
        
        nav_frame = tk.Frame(nav_container, bg=self.COLORS['bg_card'])
        nav_frame.pack(pady=10)
        
        self._creer_bouton(nav_frame, "← Retour", lambda: self._aller_a_etape(3), 
                          "#E2E8F0", "#CBD5E0", font_size=11).pack(side=tk.LEFT, padx=10)
        
        self.btn_vers_export = tk.Button(
            nav_frame,
            text="💾 ALLER VERS EXPORT →",
            command=lambda: self._aller_a_etape(5),
            font=("Segoe UI", 13, "bold"),
            bg="#CCCCCC",
            fg="white",
            relief=tk.FLAT,
            cursor="arrow",
            padx=40,
            pady=15,
            state=tk.DISABLED
        )
        self.btn_vers_export.pack(side=tk.LEFT, padx=10)
        
        self.export_status_label = tk.Label(
            nav_container,
            text="⏳ Lancez d'abord la résolution",
            font=("Segoe UI", 9, "italic"),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_light']
        )
        self.export_status_label.pack(pady=5)
        
        separator = tk.Frame(main_container, bg=self.COLORS['border'], height=2)
        separator.pack(fill=tk.X, pady=10)
        
        # Résultats
        tk.Label(
            main_container,
            text="📊 Résultats de l'Optimisation",
            font=("Segoe UI", 12, "bold"),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_dark']
        ).pack(anchor=tk.W, pady=5)
        
        text_container = tk.Frame(main_container, bg=self.COLORS['bg_card'], relief=tk.SUNKEN, bd=1, height=250)
        text_container.pack(fill=tk.BOTH, expand=True)
        text_container.pack_propagate(False)
        
        scrollbar = tk.Scrollbar(text_container)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        
        self.resultats_text = tk.Text(
            text_container,
            font=("Consolas", 9),
            wrap=tk.WORD,
            yscrollcommand=scrollbar.set,
            bg="#FAFAFA",
            fg=self.COLORS['text_dark'],
            relief=tk.FLAT
        )
        self.resultats_text.pack(fill=tk.BOTH, expand=True, padx=2, pady=2)
        scrollbar.config(command=self.resultats_text.yview)
        
        self.resultats_text.insert(tk.END, 
            "👆 Cliquez sur 'LANCER LA RÉSOLUTION'.\n\n" +
            "Les résultats s'afficheront ici.")
    
    def _creer_etape_export(self):
        """ÉTAPE 5: Export - VERSION COMPACTE"""
        frame = self.frames_etapes[5]
        
        card = self._creer_card(frame, "💾 Export du Rapport")
        card.pack(fill=tk.BOTH, expand=True)
        
        # CONTENEUR CENTRÉ
        info_frame = tk.Frame(card, bg=self.COLORS['bg_card'])
        info_frame.pack(expand=True)
        
        # MESSAGE DE SUCCÈS
        tk.Label(
            info_frame,
            text="✅ Problème résolu avec succès !",
            font=("Segoe UI", 18, "bold"),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['success']
        ).pack(pady=20)
        
        # ICÔNE + DESCRIPTION
        desc_frame = tk.Frame(info_frame, bg=self.COLORS['bg_card'])
        desc_frame.pack(pady=15)
        
        tk.Label(
            desc_frame,
            text="📄",
            font=("Segoe UI", 60),
            bg=self.COLORS['bg_card']
        ).pack()
        
        tk.Label(
            desc_frame,
            text="Générer un rapport HTML professionnel",
            font=("Segoe UI", 13),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_dark']
        ).pack(pady=8)
        
        tk.Label(
            desc_frame,
            text="Statistiques complètes • Routes détaillées • Design moderne",
            font=("Segoe UI", 10),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_light']
        ).pack(pady=3)
        
        # BOUTON PRINCIPAL D'EXPORT HTML - GROS ET VISIBLE
        btn_export = tk.Button(
            info_frame,
            text="🌐 GÉNÉRER RAPPORT HTML",
            command=self._exporter_html,
            font=("Segoe UI", 15, "bold"),
            bg=self.COLORS['success'],
            fg="white",
            relief=tk.FLAT,
            cursor="hand2",
            padx=50,
            pady=20,
            activebackground=self.COLORS['success_hover']
        )
        btn_export.pack(pady=25)
        
        def on_enter(e):
            btn_export['bg'] = self.COLORS['success_hover']
        
        def on_leave(e):
            btn_export['bg'] = self.COLORS['success']
        
        btn_export.bind("<Enter>", on_enter)
        btn_export.bind("<Leave>", on_leave)
        
        # INFO COMPACTE
        info_label = tk.Label(
            info_frame,
            text="💡 Le rapport peut être ouvert dans n'importe quel navigateur\net converti en PDF pour partage",
            font=("Segoe UI", 9),
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_light'],
            justify=tk.CENTER
        )
        info_label.pack(pady=10)
        
        # BOUTON RETOUR EN BAS
        nav_frame = tk.Frame(info_frame, bg=self.COLORS['bg_card'])
        nav_frame.pack(pady=15)
        
        self._creer_bouton(nav_frame, "← Retour: Résolution", lambda: self._aller_a_etape(4), 
                          "#E2E8F0", "#CBD5E0", font_size=10).pack()
    
    def _creer_footer(self):
        """Footer avec navigation"""
        footer = tk.Frame(self.root, bg=self.COLORS['bg_card'], height=80, relief=tk.RAISED, bd=1)
        footer.pack(fill=tk.X, side=tk.BOTTOM)
        footer.pack_propagate(False)
        
        btn_container = tk.Frame(footer, bg=self.COLORS['bg_card'])
        btn_container.pack(expand=True)
        
        self.btn_precedent = self._creer_bouton(
            btn_container,
            "← Précédent",
            self._etape_precedente,
            self.COLORS['text_light'],
            self.COLORS['text_dark']
        )
        self.btn_precedent.pack(side=tk.LEFT, padx=20)
        
        self.btn_suivant = self._creer_bouton(
            btn_container,
            "Suivant →",
            self._etape_suivante,
            self.COLORS['primary'],
            self.COLORS['primary_hover']
        )
        self.btn_suivant.pack(side=tk.RIGHT, padx=20)
    
    # ========== MÉTHODES UTILITAIRES ==========
    
    def _creer_card(self, parent, titre):
        """Crée une carte"""
        card = tk.Frame(parent, bg=self.COLORS['bg_card'], relief=tk.RAISED, bd=2)
        
        header = tk.Frame(card, bg=self.COLORS['primary'], height=50)
        header.pack(fill=tk.X)
        header.pack_propagate(False)
        
        tk.Label(
            header,
            text=titre,
            font=("Segoe UI", 14, "bold"),
            bg=self.COLORS['primary'],
            fg="white"
        ).pack(expand=True)
        
        return card
    
    def _creer_champ(self, parent, label_text, attr_name, default_value, width=20):
        """Crée un champ de saisie"""
        tk.Label(
            parent,
            text=label_text,
            bg=self.COLORS['bg_card'],
            fg=self.COLORS['text_dark'],
            font=("Segoe UI", 10)
        ).pack(side=tk.LEFT, padx=5)
        
        entry = tk.Entry(parent, width=width, font=("Segoe UI", 10))
        entry.pack(side=tk.LEFT, padx=5)
        entry.insert(0, default_value)
        
        setattr(self, attr_name, entry)
        return entry
    
    def _creer_bouton(self, parent, text, command, bg, hover_bg, font_size=10):
        """Crée un bouton moderne"""
        btn = tk.Button(
            parent,
            text=text,
            command=command,
            font=("Segoe UI", font_size, "bold"),
            bg=bg,
            fg="white",
            relief=tk.FLAT,
            cursor="hand2",
            padx=20,
            pady=10,
            activebackground=hover_bg
        )
        
        def on_enter(e):
            btn['bg'] = hover_bg
        
        def on_leave(e):
            btn['bg'] = bg
        
        btn.bind("<Enter>", on_enter)
        btn.bind("<Leave>", on_leave)
        
        return btn
    
    def _afficher_etape(self, numero):
        """Affiche une étape"""
        for frame in self.frames_etapes.values():
            frame.pack_forget()
        
        self.frames_etapes[numero].pack(fill=tk.BOTH, expand=True)
        self.etape_actuelle = numero
        self._mettre_a_jour_indicateur()
        
        self.btn_precedent.config(state=tk.NORMAL if numero > 1 else tk.DISABLED)
        
        if numero == 4:
            self.btn_suivant.config(text="Terminer →", 
                                   state=tk.NORMAL if self.solution else tk.DISABLED)
        elif numero == 5:
            self.btn_suivant.config(state=tk.DISABLED)
        else:
            self.btn_suivant.config(text="Suivant →", state=tk.NORMAL)
    
    def _aller_a_etape(self, numero_etape):
        """Navigation vers une étape"""
        if numero_etape >= 2 and not self.vehicules_liste:
            messagebox.showwarning("⚠️", "Ajoutez au moins un véhicule.")
            return
        
        if numero_etape >= 3 and not self.demandes_liste:
            messagebox.showwarning("⚠️", "Ajoutez au moins une demande.")
            return
        
        if numero_etape >= 4 and not self.methode_selectionnee:
            messagebox.showwarning("⚠️", "Sélectionnez une méthode.")
            return
        
        if numero_etape >= 5 and not self.solution:
            messagebox.showwarning("⚠️", "Lancez d'abord la résolution.")
            return
        
        self._afficher_etape(numero_etape)
    
    def _etape_precedente(self):
        """Étape précédente"""
        if self.etape_actuelle > 1:
            self._afficher_etape(self.etape_actuelle - 1)
    
    def _etape_suivante(self):
        """Étape suivante"""
        if self.etape_actuelle == 1 and not self.vehicules_liste:
            messagebox.showwarning("⚠️", "Ajoutez au moins un véhicule.")
            return
        
        if self.etape_actuelle == 2 and not self.demandes_liste:
            messagebox.showwarning("⚠️", "Ajoutez au moins une demande.")
            return
        
        if self.etape_actuelle == 3 and not self.methode_selectionnee:
            messagebox.showwarning("⚠️", "Sélectionnez une méthode.")
            return
        
        if self.etape_actuelle == 4 and not self.solution:
            messagebox.showwarning("⚠️", "Lancez d'abord la résolution.")
            return
        
        if self.etape_actuelle < 5:
            self._afficher_etape(self.etape_actuelle + 1)
    
    # ========== MÉTHODES MÉTIER ==========
    
    def _ajouter_vehicule(self):
        """Ajoute un véhicule"""
        try:
            veh_id = int(self.veh_id.get())
            nom = self.veh_nom.get() or f"Véhicule_{veh_id}"
            poids = float(self.veh_poids.get())
            volume = float(self.veh_volume.get())
            cout = float(self.veh_cout.get())
            depot_nom = self.veh_depot.get()
            depot_id = self.depots_dict[depot_nom]
            
            vehicule = Vehicule(veh_id, poids, volume, cout, depot_id, nom)
            self.instance.ajouter_vehicule(vehicule)
            self.vehicules_liste.append(vehicule)
            
            self.veh_listbox.insert(tk.END, 
                f"V{veh_id}: {nom} | {poids}kg/{volume}m³ | {cout}€/km | Base: {depot_nom}")
            
            self.veh_id.delete(0, tk.END)
            self.veh_id.insert(0, str(veh_id + 1))
            self.veh_nom.delete(0, tk.END)
            
        except Exception as e:
            messagebox.showerror("❌", f"Erreur: {str(e)}")
    
    def _supprimer_vehicule(self):
        """Supprime le dernier véhicule"""
        if self.vehicules_liste:
            veh = self.vehicules_liste.pop()
            del self.instance.vehicules[veh.id]
            self.veh_listbox.delete(tk.END)
    
    def _ajouter_demande(self):
        """Ajoute une demande"""
        try:
            dem_id = int(self.dem_id.get())
            origine_nom = self.dem_origine.get()
            dest_nom = self.dem_destination.get()
            
            if origine_nom == dest_nom:
                messagebox.showwarning("⚠️", "Origine et destination différentes !")
                return
            
            origine_id = self.depots_dict[origine_nom]
            dest_id = self.depots_dict[dest_nom]
            poids = float(self.dem_poids.get())
            volume = float(self.dem_volume.get())
            priorite = int(self.dem_priorite.get())
            
            demande = Demande(dem_id, origine_id, dest_id, poids, volume, priorite)
            self.instance.ajouter_demande(demande)
            self.demandes_liste.append(demande)
            
            self.dem_listbox.insert(tk.END, 
                f"D{dem_id}: {origine_nom}→{dest_nom} | {poids}kg/{volume}m³ | P{priorite}")
            
            self.dem_id.delete(0, tk.END)
            self.dem_id.insert(0, str(dem_id + 1))
            
        except Exception as e:
            messagebox.showerror("❌", f"Erreur: {str(e)}")
    
    def _supprimer_demande(self):
        """Supprime la dernière demande"""
        if self.demandes_liste:
            self.demandes_liste.pop()
            self.instance.demandes.pop()
            self.dem_listbox.delete(tk.END)
    
    def _selectionner_methode(self, methode_id):
        """Sélectionne une méthode"""
        self.methode_selectionnee = methode_id
        
        if hasattr(self, 'ag_indicator_label') and self.ag_indicator_label:
            self.ag_indicator_label.config(text="✅ Sélectionnée" if methode_id == 'ag' else "")
        
        if hasattr(self, 'tabou_indicator_label') and self.tabou_indicator_label:
            self.tabou_indicator_label.config(text="✅ Sélectionnée" if methode_id == 'tabou' else "")
        
        nom_methode = "Algorithme Génétique" if methode_id == 'ag' else "Recherche Tabou"
        messagebox.showinfo("✅", 
            f"{nom_methode} sélectionné !\n\n" +
            "Cliquez sur 'Suivant: Résolution →'")
    
    def _resoudre(self):
        """Lance la résolution"""
        try:
            self.resultats_text.delete(1.0, tk.END)
            self.resultats_text.insert(tk.END, "🚀 Résolution en cours...\n\n")
            self.root.update()
            
            if self.methode_selectionnee == 'ag':
                config = {
                    'taille_population': int(self.ag_pop.get()),
                    'nb_generations': int(self.ag_gen.get()),
                    'taux_croisement': 0.8,
                    'taux_mutation': 0.2,
                }
                ag = AlgorithmeGenetiqueVRP(self.instance, config)
                self.solution = ag.executer(verbose=False)
            elif self.methode_selectionnee == 'tabou':
                nb_iter = int(self.tabou_iter.get())
                taille_tabou = int(self.tabou_taille.get())
                nb_voisins = int(self.tabou_voisins.get())
                tabou = AlgorithmeTabou(self.instance, nb_iter, taille_tabou, nb_voisins, verbose=False)
                self.solution = tabou.resoudre()
            
            self._afficher_resultats()
            
            if hasattr(self, 'btn_vers_export'):
                self.btn_vers_export.config(
                    state=tk.NORMAL,
                    bg=self.COLORS['success'],
                    cursor="hand2"
                )
                
                def on_enter_export(e):
                    self.btn_vers_export['bg'] = self.COLORS['success_hover']
                
                def on_leave_export(e):
                    self.btn_vers_export['bg'] = self.COLORS['success']
                
                self.btn_vers_export.bind("<Enter>", on_enter_export)
                self.btn_vers_export.bind("<Leave>", on_leave_export)
            
            if hasattr(self, 'export_status_label'):
                self.export_status_label.config(
                    text="✅ Export disponible !",
                    fg=self.COLORS['success'],
                    font=("Segoe UI", 9, "bold")
                )
            
            messagebox.showinfo("✅", 
                "Résolution terminée !\n\n" +
                "📊 Consultez les résultats\n\n" +
                "💾 Le bouton vert est maintenant actif !")
            
        except Exception as e:
            messagebox.showerror("❌", f"Erreur: {str(e)}")
    
    def _afficher_resultats(self):
        """Affiche les résultats"""
        self.resultats_text.delete(1.0, tk.END)
        
        output = "="*70 + "\n"
        output += "  🏆 SOLUTION OPTIMALE\n"
        output += "="*70 + "\n\n"
        
        output += f"💰 COÛT TOTAL: {self.solution.fitness:.2f} €\n"
        output += f"📏 DISTANCE: {self.solution.distance_totale:.1f} km\n"
        output += f"✅ VALIDE: {'OUI' if self.solution.est_valide else 'NON'}\n\n"
        
        nb_veh = sum(1 for r in self.solution.routes.values() if len(r) > 2)
        output += f"🚚 VÉHICULES: {nb_veh}/{len(self.vehicules_liste)}\n\n"
        
        output += "="*70 + "\n"
        output += "  🗺️ ROUTES DÉTAILLÉES\n"
        output += "="*70 + "\n\n"
        
        for veh_id, route in self.solution.routes.items():
            if len(route) > 2:
                vehicule = self.instance.vehicules[veh_id]
                noms_route = [self.instance.depots[i].nom for i in route]
                
                dist = sum(self.instance.matrice_distances[route[i]][route[i+1]] 
                          for i in range(len(route)-1))
                cout = dist * vehicule.cout_km
                
                output += f"🚛 {vehicule.nom} (ID: {veh_id})\n"
                output += f"   {' → '.join(noms_route)}\n"
                output += f"   Distance: {dist:.1f} km\n"
                output += f"   Coût: {cout:.2f} €\n\n"
        
        output += "="*70 + "\n"
        
        self.resultats_text.insert(tk.END, output)
    
    def _exporter_html(self):
        """Génère rapport HTML"""
        if not self.solution:
            messagebox.showwarning("⚠️", "Résolvez d'abord le problème !")
            return
        
        try:
            fichier = filedialog.asksaveasfilename(
                defaultextension=".html",
                filetypes=[("HTML files", "*.html")],
                initialfile="rapport_vrp.html"
            )
            
            if fichier:
                analyseur = AnalyseurSolution(self.solution, self.instance)
                generer_rapport_html(analyseur, fichier)
                
                reponse = messagebox.askyesno(
                    "✅ Rapport généré !",
                    f"Rapport sauvegardé:\n{fichier}\n\n" +
                    "Ouvrir maintenant ?"
                )
                
                if reponse:
                    import webbrowser
                    webbrowser.open(fichier)
        
        except Exception as e:
            messagebox.showerror("❌", f"Erreur: {str(e)}")


def main():
    """Point d'entrée"""
    root = tk.Tk()
    app = ModernVRPApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()