
import networkx as nx

from src.hamiltonian import maxcut_hamiltonian
from src.classical import brute_force

# 1. Création du graphe carré
G = nx.Graph()
G.add_edges_from([
    (0, 1),
    (1, 2),
    (2, 3),
    (3, 0)
])

# 2. Calcul de la meilleure coupe
c_max, best_bits = brute_force(G)

# 3. Construction de l'hamiltonien
H = maxcut_hamiltonian(G)

# 4. Calcul de l'énergie minimale
energie_min = min(H.to_matrix().diagonal().real)

# 5. Affichage des résultats
print("Solution optimale :", best_bits)
print("Coupe maximale :", c_max)
print("Énergie minimale :", energie_min)

# 6. Vérification
energie_attendue = G.number_of_edges() - 2 * c_max

print("Énergie attendue :", energie_attendue)

assert abs(energie_min - energie_attendue) < 1e-9

print("Test de l'étape 5 réussi !")
