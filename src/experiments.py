# experiments.py : ÉTAPES 8 et 9 (tâche T2)
# -----------------------------------------------------------------------------
# Pour p = 1, 2, 3 et pour 4 optimiseurs, on lance 10 optimisations depuis des
# départs aléatoires (les MÊMES départs pour tous les optimiseurs : comparaison
# équitable). On enregistre : ratio, P(optimum), coupe de la chaîne la plus
# probable, nombre d'évaluations de F, et les courbes de convergence.
#
# Lancer depuis la racine :  python -m src.experiments
# Sorties : results/optimiseurs.csv, results/optimiseurs_details.csv,
#           results/optimiseurs.json, figures/convergence_<graphe>_p<p>.png
# -----------------------------------------------------------------------------
import csv
import json
import time

import numpy as np
import matplotlib
matplotlib.use("Agg")                 # pas de fenêtre : on enregistre les images
import matplotlib.pyplot as plt

from src.graphs import test_graphs
from src.classical import brute_force
from src.qaoa_energy import analyse
from src.qaoa_optimize import optimiser_qaoa, depart_aleatoire, OPTIMISEURS

GRAPHES = ["3reg_n6", "er_n8"]
PROFONDEURS = [1, 2, 3]
N_DEPARTS = 10
COULEURS = {"COBYLA": "#5B3FD9", "Nelder-Mead": "#2A9D8F", "L-BFGS-B": "#E76F51", "SPSA": "#E9A23B"}


def courbe_meilleur(historique, m, c_max):
    """Transforme l'historique de F en 'meilleur ratio obtenu jusqu'ici'."""
    meilleur = np.minimum.accumulate(np.array(historique))
    return (m - meilleur) / 2 / c_max


def main():
    graphes = test_graphs()
    lignes_detail, lignes_resume, sortie_json = [], [], {}

    for nom in GRAPHES:
        G = graphes[nom]
        m = G.number_of_edges()
        c_max, _ = brute_force(G)
        sortie_json[nom] = {"c_max": c_max, "m": m, "p": {}}

        for p in PROFONDEURS:
            # Les 10 départs sont tirés UNE fois, puis partagés par les 4 optimiseurs
            rng = np.random.default_rng(100 * p)
            departs = [depart_aleatoire(p, rng) for _ in range(N_DEPARTS)]
            fig, ax = plt.subplots(figsize=(8, 4.8))
            bloc = {}

            for methode in OPTIMISEURS:
                t0 = time.time()
                essais = []
                for k, x0 in enumerate(departs):
                    x, f, res = optimiser_qaoa(G, p, x0=x0, method=methode,
                                               rng=np.random.default_rng(k))
                    a = analyse(G, p, x, c_max)
                    essais.append({"x": x, "res": res, **a})
                    lignes_detail.append([nom, p, methode, k, round(a["ratio"], 5),
                                          round(a["p_opt"], 5), a["coupe_chaine"], res["nfev"]])

                ratios = [e["ratio"] for e in essais]
                meilleur = max(essais, key=lambda e: e["ratio"])
                resume = {
                    "ratio_moyen": float(np.mean(ratios)),
                    "ratio_min": float(np.min(ratios)),
                    "ratio_max": float(np.max(ratios)),
                    "p_opt_moyen": float(np.mean([e["p_opt"] for e in essais])),
                    "nfev_moyen": float(np.mean([e["res"]["nfev"] for e in essais])),
                    "coupe_chaine_best": meilleur["coupe_chaine"],
                    "ratios": [round(r, 4) for r in ratios],
                }
                lignes_resume.append([nom, p, methode, round(resume["ratio_moyen"], 4),
                                      round(resume["ratio_max"], 4), round(resume["p_opt_moyen"], 4),
                                      round(resume["nfev_moyen"], 1)])

                # Courbe de convergence du MEILLEUR départ
                courbe = courbe_meilleur(meilleur["res"]["historique"], m, c_max)
                ax.plot(np.arange(1, len(courbe) + 1), courbe, label=methode,
                        color=COULEURS[methode], lw=2)
                # Version allégée pour la présentation web (au plus 200 points)
                idx = np.unique(np.linspace(0, len(courbe) - 1, min(200, len(courbe))).astype(int))
                resume["convergence"] = [[int(i) + 1, round(float(courbe[i]), 4)] for i in idx]
                bloc[methode] = resume
                print(f"{nom:8} p={p} {methode:11} ratio moyen={resume['ratio_moyen']:.4f} "
                      f"meilleur={resume['ratio_max']:.4f} évals={resume['nfev_moyen']:.0f} "
                      f"({time.time() - t0:.1f}s)")

            sortie_json[nom]["p"][str(p)] = bloc
            ax.set_xscale("log")
            ax.set_xlabel("nombre d'évaluations de F (échelle log)")
            ax.set_ylabel("meilleur ratio obtenu")
            ax.set_title(f"Convergence des optimiseurs : {nom}, p = {p} (meilleur des {N_DEPARTS} départs)")
            ax.grid(alpha=0.3)
            ax.legend()
            fig.tight_layout()
            fig.savefig(f"figures/convergence_{nom}_p{p}.png", dpi=150)
            plt.close(fig)

    with open("results/optimiseurs_details.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["graphe", "p", "optimiseur", "depart", "ratio", "p_opt", "coupe_chaine", "nfev"])
        w.writerows(lignes_detail)
    with open("results/optimiseurs.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["graphe", "p", "optimiseur", "ratio_moyen", "meilleur_ratio", "p_opt_moyen", "evaluations_moyennes"])
        w.writerows(lignes_resume)
    with open("results/optimiseurs.json", "w", encoding="utf-8") as f:
        json.dump(sortie_json, f)
    print("\nÉcrit : results/optimiseurs.csv, results/optimiseurs_details.csv, figures/convergence_*.png")


if __name__ == "__main__":
    main()
