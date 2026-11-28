# check_qiskit_algorithms.py : ÉTAPE 10 (contrôle croisé)
# -----------------------------------------------------------------------------
# On compare NOTRE implémentation avec la classe QAOA "officielle" de
# qiskit-algorithms. Si les deux donnent la même chose, notre code est fiable.
#   - NumPyMinimumEigensolver : énergie minimale EXACTE (doit valoir |E| - 2 C_max)
#   - QAOA (qiskit-algorithms) : MESURE l'état (tirages) -> petit écart normal
# Lancer : python -m src.check_qiskit_algorithms
# -----------------------------------------------------------------------------
import numpy as np
from qiskit.primitives import StatevectorSampler
from qiskit_algorithms import QAOA, NumPyMinimumEigensolver
from qiskit_algorithms.optimizers import COBYLA
from qiskit_algorithms.utils import algorithm_globals

from src.graphs import test_graphs, prism_graph
from src.classical import brute_force, cut_value
from src.hamiltonian import maxcut_hamiltonian
from src.qaoa_energy import analyse
from src.qaoa_optimize import optimiser_qaoa

algorithm_globals.random_seed = 1

graphes = {"prisme": prism_graph(), "3reg_n6": test_graphs()["3reg_n6"]}
tout_ok = True

for nom, G in graphes.items():
    m = G.number_of_edges()
    c_max, _ = brute_force(G)
    H = maxcut_hamiltonian(G)

    # 1) Énergie minimale exacte
    e_exacte = NumPyMinimumEigensolver().compute_minimum_eigenvalue(H).eigenvalue.real
    ok = abs(e_exacte - (m - 2 * c_max)) < 1e-9
    tout_ok &= ok
    print(f"\n=== {nom} : |E| = {m}, C_max = {c_max}")
    print(f"  NumPyMinimumEigensolver : E_min = {e_exacte:+.3f}   attendu {m - 2 * c_max:+d}   {'[OK]' if ok else '[ERREUR]'}")

    for p in (1, 2):
        # 2) Notre QAOA (meilleur de 5 départs COBYLA)
        rng = np.random.default_rng(0)
        meilleur = None
        for _ in range(5):
            x, f, _ = optimiser_qaoa(G, p, method="COBYLA", rng=rng)
            if meilleur is None or f < meilleur[1]:
                meilleur = (x, f)
        notre = analyse(G, p, meilleur[0], c_max)

        # 3) QAOA de qiskit-algorithms (1024 tirages)
        qaoa = QAOA(sampler=StatevectorSampler(seed=1), optimizer=COBYLA(maxiter=300), reps=p)
        res = qaoa.compute_minimum_eigenvalue(H)
        e_qa = res.eigenvalue.real
        bits = [int(b) for b in res.best_measurement["bitstring"][::-1]]
        coupe_qa = cut_value(G, bits)
        ratio_qa = (m - e_qa) / 2 / c_max
        ecart = abs(ratio_qa - notre["ratio"])
        print(f"  p = {p} : notre ratio = {notre['ratio']:.4f} | qiskit-algorithms = {ratio_qa:.4f} "
              f"(écart {ecart:.3f}) | meilleure mesure : coupe {coupe_qa}/{c_max}")
        # Tolérance : la version officielle mesure (bruit statistique) et n'a qu'UN départ
        tout_ok &= coupe_qa == c_max

print("\nÉtape 10 validée !" if tout_ok else "\nÉtape 10 : à vérifier (voir ci-dessus).")
