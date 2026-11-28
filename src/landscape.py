# landscape.py : ÉTAPE 11 (tâche T4) - paysage de coût pour p = 1
# -----------------------------------------------------------------------------
# À p = 1 il n'y a que 2 angles : on peut DESSINER F(gamma, beta) en entier.
#   - domaine : gamma dans [0, pi], beta dans [0, pi/2] (F se répète au-delà)
#   - grille 60 x 60 = 3600 évaluations
#   - on affiche le ratio r = (|E| - F) / (2 C_max)
#   - on superpose le CHEMIN suivi par COBYLA
# Lancer : python -m src.landscape
# Sorties : figures/paysage_p1_<graphe>.png, results/paysages.json
# -----------------------------------------------------------------------------
import json

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from src.graphs import test_graphs, prism_graph
from src.classical import brute_force
from src.qaoa_energy import make_energie
from src.qaoa_optimize import optimiser_qaoa

TAILLE = 60


def paysage(G):
    """Grille du ratio r(gamma, beta). Ligne i = beta_i, colonne j = gamma_j."""
    F = make_energie(G, 1)
    m = G.number_of_edges()
    c_max, _ = brute_force(G)
    gammas = np.linspace(0, np.pi, TAILLE)
    betas = np.linspace(0, np.pi / 2, TAILLE)
    R = np.zeros((TAILLE, TAILLE))
    for i, b in enumerate(betas):
        for j, g in enumerate(gammas):
            R[i, j] = (m - F([g, b])) / (2 * c_max)
    return gammas, betas, R, c_max


def main():
    graphes = {"prisme": prism_graph(), **{k: v for k, v in test_graphs().items()
                                           if k in ("cycle_n6", "3reg_n6", "er_n8")}}
    sortie = {}
    for nom, G in graphes.items():
        gammas, betas, R, c_max = paysage(G)

        # Chemin de COBYLA depuis un départ fixé
        x0 = np.array([0.6, 1.2])
        x, f, res = optimiser_qaoa(G, 1, x0=x0, method="COBYLA")
        chemin = res["chemin"]

        i, j = np.unravel_index(np.argmax(R), R.shape)
        print(f"{nom:9} ratio min = {R.min():.3f}  max = {R.max():.3f} "
              f"en (gamma, beta) = ({gammas[j]:.3f}, {betas[i]:.3f})  | COBYLA : {res['nfev']} évaluations")

        fig, ax = plt.subplots(figsize=(8, 4.6))
        im = ax.imshow(R, origin="lower", extent=[0, np.pi, 0, np.pi / 2], aspect="auto", cmap="magma")
        ax.contour(gammas, betas, R, levels=10, colors="white", linewidths=0.5, alpha=0.6)
        ax.plot(chemin[:, 0], chemin[:, 1], "-o", color="cyan", ms=3, lw=1.5, label="chemin COBYLA")
        ax.plot(*chemin[0], "wo", ms=9, mec="k", label="départ")
        ax.plot(*x, "*", color="yellow", ms=16, mec="k", label=f"arrivée (r = {(G.number_of_edges() - f) / 2 / c_max:.3f})")
        ax.set_xticks([0, np.pi / 4, np.pi / 2, 3 * np.pi / 4, np.pi], ["0", "π/4", "π/2", "3π/4", "π"])
        ax.set_yticks([0, np.pi / 4, np.pi / 2], ["0", "π/4", "π/2"])
        ax.set_xlabel("γ")
        ax.set_ylabel("β")
        ax.set_title(f"Paysage de coût p = 1 : {nom} (ratio d'approximation)")
        fig.colorbar(im, ax=ax, label="ratio r")
        ax.legend(loc="upper right", fontsize=8)
        fig.tight_layout()
        fig.savefig(f"figures/paysage_p1_{nom}.png", dpi=150)
        plt.close(fig)

        sortie[nom] = {
            "taille": TAILLE,
            "ratio": np.round(R, 4).tolist(),
            "min": float(R.min()), "max": float(R.max()),
            "chemin": np.round(chemin, 4).tolist(),
        }

    with open("results/paysages.json", "w", encoding="utf-8") as f:
        json.dump(sortie, f)
    print("Écrit : figures/paysage_p1_*.png, results/paysages.json")


if __name__ == "__main__":
    main()
