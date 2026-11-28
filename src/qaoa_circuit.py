from qiskit import QuantumCircuit
from qiskit.circuit import ParameterVector


def qaoa_circuit(G, p):
    """
    Construit un circuit QAOA de profondeur p pour Max-Cut.

    Retourne :
        qc : le circuit quantique
        params : la liste des paramètres dans l'ordre
                 [gamma_0, ..., gamma_(p-1),
                  beta_0, ..., beta_(p-1)]
    """

    n = G.number_of_nodes()

    # Création des paramètres
    gamma = ParameterVector("gamma", p)
    beta = ParameterVector("beta", p)

    # Création du circuit
    qc = QuantumCircuit(n)

    # Préparation en superposition
    for q in range(n):
        qc.h(q)

    # Répétition des couches QAOA
    for k in range(p):

        # Couche de coût
        for i, j in G.edges():
            weight = G[i][j].get("weight", 1.0)
            qc.rzz(2 * gamma[k] * weight, i, j)

        # Couche de mélange
        for q in range(n):
            qc.rx(2 * beta[k], q)

    # Ordre contrôlé des paramètres
    params = list(gamma) + list(beta)

    return qc, params