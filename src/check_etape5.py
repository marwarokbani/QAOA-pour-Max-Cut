
import networkx as nx

from src.hamiltonian import maxcut_hamiltonian
from src.classical import brute_force, cut_value

# Graphe carré
G = nx.Graph()
G.add_edges_from([
    (0, 1),
    (1, 2),
    (2, 3),
    (3, 0)
])

# Solution exacte classique
solution = brute_force(G)
c_max = cut_value(G, solution)

# Hamiltonien
H = maxcut_hamiltonian(G)

# Valeur propre minimale
energie_min = min(
    H.to_matrix().diagonal().real
)

print("Solution exacte :", solution)
print("Coupe maximale :", c_max)
print("Énergie minimale :", energie_min)
print("Valeur attendue :", G.number_of_edges() - 2*c_max)
