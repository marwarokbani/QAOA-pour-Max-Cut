
from src.graphs import prism_graph
from src.classical import brute_force
from src.qaoa_energy import energie

import numpy as np

# Construire le graphe prisme
G = prism_graph()

# Vérification de sa structure
print("Nombre de sommets :", G.number_of_nodes())
print("Nombre d'arêtes :", G.number_of_edges())

# Calculer la coupe maximale exacte
C_max, meilleure_solution = brute_force(G)

print("Coupe maximale classique :", C_max)
print("Meilleure solution :", meilleure_solution)

# Paramètres QAOA
p = 1
x = np.zeros(2 * p)

# Calculer l'énergie
F = energie(G, p, x)

# Convertir l'énergie en valeur de coupe moyenne
C_moyenne = (G.number_of_edges() - F) / 2

print("Énergie moyenne :", F)
print("Coupe moyenne :", C_moyenne)
