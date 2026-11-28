
import numpy as np
from qiskit.quantum_info import Statevector

from src.qaoa_circuit import qaoa_circuit
from src.hamiltonian import maxcut_hamiltonian
from src.classical import cut_value


def energie(G, p, x):
    """
    Calcule l'énergie moyenne du circuit QAOA.

    x contient les paramètres dans cet ordre :
    [gamma_0, ..., gamma_(p-1), beta_0, ..., beta_(p-1)]
    """

    # Construire le circuit et récupérer l'ordre des paramètres
    qc, params = qaoa_circuit(G, p)

    # Vérifier le nombre de paramètres
    if len(x) != 2 * p:
        raise ValueError("Il faut fournir exactement 2*p paramètres.")

    # Associer les valeurs aux paramètres
    valeurs = dict(zip(params, x))

    # Remplacer les paramètres par leurs valeurs
    circuit = qc.assign_parameters(valeurs)

    # Calculer l'état quantique final
    etat = Statevector.from_instruction(circuit)

    # Construire l'Hamiltonien
    H = maxcut_hamiltonian(G)

    # Calculer l'énergie moyenne
    energie_moyenne = etat.expectation_value(H).real

    return float(energie_moyenne)


# =============================================================================
# Version RAPIDE pour les expériences (étapes 8 à 12)
# -----------------------------------------------------------------------------
# energie() reconstruit le circuit et H à CHAQUE appel. Pour des milliers
# d'évaluations, on construit tout UNE SEULE FOIS, puis on renvoie une
# fonction "x -> F(x)" (une fermeture) qui se souvient du circuit et de H.
# =============================================================================

def make_energie(G, p):
    """Renvoie la fonction F(x) = <psi(x)|H_C|psi(x)> pour le graphe G."""
    qc, params = qaoa_circuit(G, p)
    H = maxcut_hamiltonian(G)

    def F(x):
        circuit = qc.assign_parameters(dict(zip(params, x)))
        return float(Statevector(circuit).expectation_value(H).real)

    return F


def etat_qaoa(G, p, x):
    """Renvoie l'état final |psi(gamma, beta)> (un Statevector)."""
    qc, params = qaoa_circuit(G, p)
    return Statevector(qc.assign_parameters(dict(zip(params, x))))


def analyse(G, p, x, c_max):
    """Toutes les métriques du protocole pour des angles x donnés.

    Renvoie un dictionnaire :
      F            : énergie moyenne <H_C>
      coupe_moy    : <C> = (|E| - F) / 2
      ratio        : <C> / C_max
      p_opt        : probabilité de mesurer une coupe optimale
      chaine       : la partition la plus probable (sommet 0 en premier)
      coupe_chaine : la coupe de cette partition
    """
    etat = etat_qaoa(G, p, x)
    m = G.number_of_edges()
    H = maxcut_hamiltonian(G)
    F = float(etat.expectation_value(H).real)

    proba = etat.probabilities_dict()
    p_opt = 0.0
    meilleure, p_max = None, -1.0
    for s, pr in proba.items():
        bits = [int(b) for b in s[::-1]]      # PIÈGE : qubit 0 à droite -> on inverse
        if cut_value(G, bits) == c_max:
            p_opt += pr
        if pr > p_max:
            meilleure, p_max = bits, pr

    coupe_moy = (m - F) / 2
    return {
        "F": F,
        "coupe_moy": coupe_moy,
        "ratio": coupe_moy / c_max,
        "p_opt": p_opt,
        "chaine": "".join(map(str, meilleure)),
        "coupe_chaine": cut_value(G, meilleure),
    }
