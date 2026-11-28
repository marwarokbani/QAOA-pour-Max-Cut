
import numpy as np

from src.graphs import prism_graph
from src.classical import brute_force
from src.qaoa_energy import energie
from src.qaoa_optimize import optimiser_qaoa

# Construire le graphe prisme
G = prism_graph()

# Calculer la solution optimale classique
C_max, solution = brute_force(G)

# Profondeur QAOA
p = 1

# Lancer l'optimisation
angles, energie_min, resultat = optimiser_qaoa(G, p)

# Convertir l'énergie en coupe moyenne
C_moyenne = (G.number_of_edges() - energie_min) / 2

# Calculer le ratio d'approximation
ratio = C_moyenne / C_max

print("===== RÉSULTATS QAOA =====")
print("Profondeur p :", p)
print("Angles optimisés :", angles)
print("Énergie minimale :", energie_min)
print("Coupe moyenne :", C_moyenne)
print("Coupe maximale classique :", C_max)
print("Ratio d'approximation :", ratio)
print("Optimisation réussie :", resultat["success"], "| évaluations :", resultat["nfev"])
