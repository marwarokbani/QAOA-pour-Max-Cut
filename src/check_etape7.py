
import networkx as nx
import numpy as np

from src.qaoa_energy import energie

# Graphe carré
G = nx.Graph()
G.add_edges_from([
    (0, 1),
    (1, 2),
    (2, 3),
    (3, 0)
])

# Test 1 : tous les angles sont nuls
p = 1
x = np.zeros(2 * p)

F = energie(G, p, x)

print("Test 1 : angles nuls")
print("Énergie obtenue :", F)

assert abs(F) < 1e-9

print("Test 1 réussi !")
