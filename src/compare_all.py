# compare_all.py : ÉTAPE 12 (tâche T3) - exact / glouton / QAOA sur les 13 graphes
# -----------------------------------------------------------------------------
# Pour chaque graphe et p = 1, 2, 3 : COBYLA, 5 départs aléatoires
# + "démarrage à chaud" : pour p+1, on part aussi des angles optimaux de p
#   (on recopie la dernière couche).
# Lancer : python -m src.compare_all
# Sorties : results/classique.csv, results/comparaison.csv, results/comparaison.json,
#           figures/comparaison.png
# -----------------------------------------------------------------------------
import csv
import json
import time

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from src.graphs import test_graphs
from src.classical import brute_force, greedy, cut_value
from src.qaoa_energy import analyse
from src.qaoa_optimize import optimiser_qaoa

N_DEPARTS = 5


def demarrage_a_chaud(x, p):
    """Angles de p -> départ pour p+1 : on recopie la dernière couche."""
    g, b = list(x[:p]), list(x[p:])
    return np.array(g + [g[-1]] + b + [b[-1]])


def main():
    lignes, sortie, classique = [], {}, []
    for nom, G in test_graphs().items():
        t0 = time.time()
        n, m = G.number_of_nodes(), G.number_of_edges()
        c_max, best = brute_force(G)
        c_glouton = cut_value(G, greedy(G))
        classique.append([nom, n, m, c_max, c_glouton, m - 2 * c_max])

        rng = np.random.default_rng(0)
        x_prec, par_p = None, {}
        for p in (1, 2, 3):
            departs = [None] * N_DEPARTS
            if x_prec is not None:
                departs.append(demarrage_a_chaud(x_prec, p - 1))
            meilleur = None
            for x0 in departs:
                x, f, res = optimiser_qaoa(G, p, x0=x0, method="COBYLA", rng=rng)
                if meilleur is None or f < meilleur[1]:
                    meilleur = (x, f)
            x_prec = meilleur[0]
            a = analyse(G, p, x_prec, c_max)
            par_p[str(p)] = {k: (round(v, 4) if isinstance(v, float) else v) for k, v in a.items()}
            par_p[str(p)]["angles"] = np.round(x_prec, 4).tolist()

        sortie[nom] = {"n": n, "m": m, "c_max": c_max, "glouton": c_glouton,
                       "aretes": [list(e) for e in G.edges()], "qaoa": par_p}
        r = [par_p[k]["ratio"] for k in "123"]
        lignes.append([nom, n, m, c_max, c_glouton, *r, par_p["3"]["p_opt"],
                       par_p["3"]["chaine"], par_p["3"]["coupe_chaine"]])
        print(f"{nom:10} C_max={c_max:2} glouton={c_glouton:2} | ratio p1={r[0]:.3f} p2={r[1]:.3f} "
              f"p3={r[2]:.3f} | P(opt) p3={par_p['3']['p_opt']:.3f} | chaîne p3 : coupe "
              f"{par_p['3']['coupe_chaine']}  ({time.time() - t0:.0f}s)")

    with open("results/classique.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["graphe", "n", "aretes", "C_max", "glouton", "E_min"])
        w.writerows(classique)
    with open("results/comparaison.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["graphe", "n", "aretes", "C_max", "glouton", "ratio_p1", "ratio_p2", "ratio_p3",
                    "P_opt_p3", "chaine_p3", "coupe_chaine_p3"])
        w.writerows(lignes)
    with open("results/comparaison.json", "w", encoding="utf-8") as f:
        json.dump(sortie, f)

    # Figure : coupe obtenue / C_max pour chaque méthode
    noms = list(sortie)
    xs = np.arange(len(noms))
    larg = 0.2
    fig, ax = plt.subplots(figsize=(13, 5))
    ax.bar(xs - 1.5 * larg, [sortie[k]["glouton"] / sortie[k]["c_max"] for k in noms], larg,
           label="glouton", color="#9AA0AE")
    for i, (p, c) in enumerate(zip("123", ["#C9BFFF", "#8F78F0", "#5B3FD9"])):
        ax.bar(xs + (i - 0.5) * larg, [sortie[k]["qaoa"][p]["ratio"] for k in noms], larg,
               label=f"QAOA p = {p} (⟨C⟩ / C_max)", color=c)
    ax.axhline(1, color="#E9A23B", lw=2, label="exact (C_max)")
    ax.set_xticks(xs, noms, rotation=30)
    ax.set_ylim(0.5, 1.05)
    ax.set_ylabel("coupe / C_max")
    ax.set_title("Exact, glouton et QAOA sur les 13 graphes de test")
    ax.legend(ncol=5, fontsize=9, loc="lower center")
    fig.tight_layout()
    fig.savefig("figures/comparaison.png", dpi=150)
    print("Écrit : results/classique.csv, results/comparaison.csv, figures/comparaison.png")


if __name__ == "__main__":
    main()
