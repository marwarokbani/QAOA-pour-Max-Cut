
import numpy as np
from scipy.optimize import minimize
from qiskit_algorithms.optimizers import SPSA

from src.qaoa_energy import make_energie


OPTIMISEURS = ["COBYLA", "Nelder-Mead", "L-BFGS-B", "SPSA"]


def depart_aleatoire(p, rng):
    """Angles de départ : gamma dans [0, pi], beta dans [0, pi/2]."""
    gammas = rng.uniform(0, np.pi, p)
    betas = rng.uniform(0, np.pi / 2, p)
    return np.concatenate([gammas, betas])


def optimiser_qaoa(G, p, x0=None, method="COBYLA", rng=None, maxiter=1000):
    """
    Optimise les paramètres gamma et beta du circuit QAOA.

    method  : "COBYLA", "Nelder-Mead", "L-BFGS-B" (SciPy) ou "SPSA" (qiskit-algorithms)
    rng     : générateur aléatoire (np.random.default_rng(graine)) -> reproductible
    maxiter : nombre maximal d'itérations

    Retourne :
        meilleurs_angles : paramètres optimisés
        meilleure_energie : énergie minimale trouvée
        resultat : dictionnaire (nfev = nb d'évaluations, historique de F, chemin des angles)
    """
    if rng is None:
        rng = np.random.default_rng(0)
    if x0 is None:
        x0 = depart_aleatoire(p, rng)

    F = make_energie(G, p)

    # On enregistre CHAQUE appel à F : courbes de convergence et chemin sur le paysage
    historique, chemin = [], []

    def F_suivie(x):
        valeur = F(x)
        historique.append(valeur)
        chemin.append(np.array(x, dtype=float))
        return valeur

    if method == "SPSA":
        # SPSA : 2 évaluations par itération pour estimer le gradient.
        # Graine fixée pour que les perturbations aléatoires soient reproductibles.
        import qiskit_algorithms.utils as qa_utils
        qa_utils.algorithm_globals.random_seed = int(rng.integers(1_000_000))
        res = SPSA(maxiter=maxiter // 4).minimize(F_suivie, x0)
        x_opt, f_opt = res.x, res.fun
        succes = True
    else:
        options = {"maxiter": maxiter}
        if method == "COBYLA":
            options["rhobeg"] = 0.5
        res = minimize(F_suivie, x0, method=method, options=options)
        x_opt, f_opt, succes = res.x, res.fun, bool(res.success)

    # La meilleure valeur VUE pendant la recherche (SPSA ne finit pas toujours au minimum)
    k = int(np.argmin(historique))
    if historique[k] < f_opt:
        x_opt, f_opt = chemin[k], historique[k]

    resultat = {
        "nfev": len(historique),
        "historique": historique,
        "chemin": np.array(chemin),
        "x0": np.array(x0),
        "success": succes,
    }
    return np.array(x_opt), float(f_opt), resultat
