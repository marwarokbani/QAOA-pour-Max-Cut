
from qiskit.quantum_info import SparsePauliOp


def maxcut_hamiltonian(G):
    """
    Construit l'hamiltonien Max-Cut du graphe G.
    Un terme ZZ est ajouté pour chaque arête.
    """
    n = G.number_of_nodes()

    termes = [
        ("ZZ", [i, j], G[i][j].get("weight", 1.0))
        for i, j in G.edges()
    ]

    return SparsePauliOp.from_sparse_list(
        termes,
        num_qubits=n
    )
