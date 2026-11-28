import networkx as nx
from src.qaoa_circuit import qaoa_circuit

# Graphe carré
G = nx.Graph()
G.add_edges_from([
    (0, 1),
    (1, 2),
    (2, 3),
    (3, 0)
])

# Tester les profondeurs p = 1, 2 et 3
for p in [1, 2, 3]:

    qc, params = qaoa_circuit(G, p)

    print("\nProfondeur p =", p)
    print("Nombre de qubits :", qc.num_qubits)
    print("Nombre de paramètres :", qc.num_parameters)
    print("Paramètres dans notre ordre :", params)
    print("Nombre de portes :", qc.count_ops())

    assert qc.num_qubits == 4
    assert qc.num_parameters == 2 * p
    assert qc.count_ops().get("rzz", 0) == 4 * p
    assert qc.count_ops().get("rx", 0) == 4 * p

print("\nTous les tests de l'étape 6 sont réussis !")