# figures_explications.py : figures pédagogiques pour le document d'explication.
# Lancer depuis la racine : python -m src.figures_explications
# (à lancer APRÈS experiments.py et compare_all.py)
import json

import numpy as np
import networkx as nx
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

from src.graphs import test_graphs, square_graph, prism_graph
from src.classical import brute_force, greedy, cut_value
from src.qaoa_energy import etat_qaoa, analyse
from src.qaoa_optimize import optimiser_qaoa

VIOLET, ORANGE, GRIS, ENCRE = "#6A4CE0", "#F2A33A", "#C9C4B8", "#1E2433"
plt.rcParams.update({"font.size": 12, "axes.spines.top": False, "axes.spines.right": False})


def dessine(ax, G, bits, titre, pos=None):
    """Graphe : groupe 0 = blanc, groupe 1 = violet, arêtes coupées en orange épais."""
    pos = pos or nx.circular_layout(G)
    coupees = [(i, j) for i, j in G.edges() if bits[i] != bits[j]]
    autres = [(i, j) for i, j in G.edges() if bits[i] == bits[j]]
    nx.draw_networkx_edges(G, pos, edgelist=autres, ax=ax, edge_color=GRIS, width=2, style="dashed")
    nx.draw_networkx_edges(G, pos, edgelist=coupees, ax=ax, edge_color=ORANGE, width=4.5)
    nx.draw_networkx_nodes(G, pos, ax=ax, node_color=[VIOLET if b else "white" for b in bits],
                           edgecolors=ENCRE, linewidths=2, node_size=620)
    nx.draw_networkx_labels(G, pos, ax=ax, font_color="black", font_weight="bold",
                            labels={i: str(i) for i in G.nodes()})
    for i in G.nodes():
        if bits[i]:
            ax.text(*pos[i], str(i), ha="center", va="center", color="white", fontweight="bold", fontsize=12)
    ax.set_title(titre, fontsize=12)
    ax.axis("off")


def fig_graphes():
    g = test_graphs()
    carre, prisme = square_graph(), prism_graph()
    pos_carre = {0: (0, 1), 1: (1, 1), 2: (1, 0), 3: (0, 0)}
    pos_prisme = {0: (0.5, 1), 1: (1, 0), 2: (0, 0), 3: (0.5, 0.62), 4: (0.68, 0.25), 5: (0.32, 0.25)}
    fig, axes = plt.subplots(1, 5, figsize=(16, 3.8))
    for ax, (nom, G, pos) in zip(axes, [("carré", carre, pos_carre), ("prisme", prisme, pos_prisme),
                                        ("cycle_n8", g["cycle_n8"], None), ("3reg_n8", g["3reg_n8"], None),
                                        ("er_n8", g["er_n8"], None)]):
        c, b = brute_force(G)
        dessine(ax, G, b, f"{nom} : coupe max = {c} / {G.number_of_edges()}", pos)
    fig.suptitle("Exemples de graphes, coupés au mieux (orange = arête coupée, blanc / violet = les 2 groupes)", fontsize=13)
    fig.tight_layout()
    fig.savefig("figures/expl_graphes.png", dpi=160)
    plt.close(fig)


def fig_glouton():
    G = test_graphs()["er_n10"]
    c, b = brute_force(G)
    bg = greedy(G)
    pos = nx.circular_layout(G)
    fig, axes = plt.subplots(1, 2, figsize=(11, 5))
    dessine(axes[0], G, bg, f"Glouton : {cut_value(G, bg)} arêtes coupées", pos)
    dessine(axes[1], G, b, f"Force brute (optimum) : {c} arêtes coupées", pos)
    fig.suptitle("er_n10 : le glouton se trompe de 3 arêtes", fontsize=14)
    fig.tight_layout()
    fig.savefig("figures/expl_glouton_er_n10.png", dpi=160)
    plt.close(fig)


def fig_circuit():
    fig, ax = plt.subplots(figsize=(13, 4.2))
    ys = [3, 2, 1, 0]
    for q, y in enumerate(ys):
        ax.plot([0.3, 11.6], [y, y], color=ENCRE, lw=1.5, zorder=0)
        ax.text(0, y, f"q{q}", ha="right", va="center", fontsize=14, family="monospace")
    zones = [(0.7, 2.0, "① Superposition\n(H)", "#EEEEEE"), (2.3, 7.3, "② Coût : RZZ(2γ) par arête", "#EAE4FF"),
             (7.6, 9.4, "③ Mélange\nRX(2β)", "#E0F5EF"), (9.7, 11.4, "④ Mesure", "#FFF1DB")]
    for x0, x1, t, c in zones:
        ax.add_patch(FancyBboxPatch((x0, -0.55), x1 - x0, 4.1, boxstyle="round,pad=0.02", fc=c, ec="none", zorder=-1))
        ax.text((x0 + x1) / 2, -0.95, t, ha="center", va="top", fontsize=12)

    def boite(x, y, t, w=0.8, c="white"):
        ax.add_patch(FancyBboxPatch((x - w / 2, y - 0.3), w, 0.6, boxstyle="round,pad=0.02", fc=c, ec=ENCRE, lw=1.5))
        ax.text(x, y, t, ha="center", va="center", fontsize=11, family="monospace")

    for y in ys:
        boite(1.35, y, "H", 0.6)
        boite(8.5, y, "RX(2β)", 1.2, "#D3F2E8")
        boite(10.55, y, "mesure", 1.2, "#FFE7C2")
    for x, (a, b) in zip([3.0, 4.3, 5.6, 6.6], [(0, 1), (1, 2), (2, 3), (0, 3)]):
        ya, yb = ys[a], ys[b]
        ax.plot([x, x], [ya, yb], color=VIOLET, lw=2.5)
        ax.plot([x, x], [ya, yb], "o", color=VIOLET, ms=9)
        boite(x, (ya + yb) / 2 if b - a == 1 else 1.5, "ZZ(2γ)", 1.05, "#DCD2FF")
    ax.annotate("", xy=(9.4, 3.75), xytext=(2.3, 3.75), arrowprops=dict(arrowstyle="<->", color=VIOLET, lw=2))
    ax.text(5.85, 3.95, "une « couche » : on la répète p fois (p = 1, 2 ou 3)", ha="center", color=VIOLET, fontsize=12)
    ax.set_xlim(-0.6, 11.8)
    ax.set_ylim(-1.9, 4.3)
    ax.axis("off")
    fig.tight_layout()
    fig.savefig("figures/expl_circuit_carre.png", dpi=160)
    plt.close(fig)


def fig_probas():
    G = square_graph()
    c_max, _ = brute_force(G)
    etiquettes = [format(k, "04b")[::-1] for k in range(16)]

    def probas(p, x):
        d = etat_qaoa(G, p, x).probabilities_dict()
        return [d.get(format(k, "04b"), 0.0) for k in range(16)]

    rng = np.random.default_rng(0)
    res = {}
    for p in (1, 3):
        best = None
        for _ in range(8):
            x, f, _ = optimiser_qaoa(G, p, rng=rng)
            if best is None or f < best[1]:
                best = (x, f)
        res[p] = best[0]
    series = [("Départ : γ = β = 0 (rien de réglé)", probas(1, [0, 0])),
              ("QAOA p = 1, angles optimisés", probas(1, res[1])),
              ("QAOA p = 3, angles optimisés", probas(3, res[3]))]
    fig, axes = plt.subplots(1, 3, figsize=(16, 4.3), sharey=True)
    for ax, (t, pr) in zip(axes, series):
        bonnes = [cut_value(G, [int(b) for b in e]) == c_max for e in etiquettes]
        ax.bar(range(16), pr, color=[VIOLET if b else GRIS for b in bonnes])
        ax.axhline(1 / 16, color=ORANGE, ls="--", lw=1.5)
        ax.set_xticks(range(16), etiquettes, rotation=90, family="monospace", fontsize=9)
        p_opt = sum(p for p, b in zip(pr, bonnes) if b)
        ax.set_title(f"{t}\nP(bonne réponse) = {100 * p_opt:.0f} %", fontsize=11)
    axes[0].set_ylabel("probabilité de mesurer\ncette partition")
    fig.suptitle("Carré : QAOA déplace la probabilité vers les 2 meilleures coupes (barres violettes 0101 et 1010)", fontsize=13)
    fig.tight_layout()
    fig.savefig("figures/expl_probas_carre.png", dpi=160)
    plt.close(fig)


def fig_resultats():
    C = json.load(open("results/comparaison.json", encoding="utf-8"))
    O = json.load(open("results/optimiseurs.json", encoding="utf-8"))
    noms = list(C)

    # Effet de p : une ligne par graphe
    fig, ax = plt.subplots(figsize=(9, 5))
    couleurs = {"cycle": "#2A9D8F", "3reg": VIOLET, "er": ORANGE}
    for k in noms:
        r = [C[k]["qaoa"][p]["ratio"] for p in "123"]
        ax.plot([1, 2, 3], r, "-o", color=couleurs[k.split("_")[0]], alpha=0.8, lw=2)
        ax.text(3.05, r[2], k, fontsize=8, va="center")
    moy = [np.mean([C[k]["qaoa"][p]["ratio"] for k in noms]) for p in "123"]
    ax.plot([1, 2, 3], moy, "-s", color="black", lw=4, ms=10, label="moyenne des 13 graphes")
    for p, m in zip([1, 2, 3], moy):
        ax.text(p, m - 0.03, f"{m:.3f}", ha="center", fontweight="bold")
    ax.set_xticks([1, 2, 3], ["p = 1", "p = 2", "p = 3"])
    ax.set_ylabel("ratio d'approximation r = ⟨C⟩ / C_max")
    ax.set_xlim(0.8, 3.5)
    ax.set_title("Plus on ajoute de couches (p), meilleure est la coupe moyenne\n(vert = cycles, violet = 3-réguliers, orange = Erdős–Rényi)")
    ax.legend(loc="lower right")
    ax.grid(alpha=0.3)
    fig.tight_layout()
    fig.savefig("figures/expl_effet_p.png", dpi=160)
    plt.close(fig)

    # Dispersion des 10 départs (COBYLA, 3reg_n6)
    fig, ax = plt.subplots(figsize=(9, 3.6))
    for i, p in enumerate("123"):
        r = O["3reg_n6"]["p"][p]["COBYLA"]["ratios"]
        ax.scatter(r, [i] * len(r), s=120, alpha=0.6, color=[GRIS, VIOLET, ORANGE][i], edgecolors=ENCRE)
    ax.set_yticks([0, 1, 2], ["p = 1", "p = 2", "p = 3"])
    ax.set_xlabel("ratio obtenu par chacun des 10 départs (COBYLA, graphe 3reg_n6)")
    ax.set_xlim(0.5, 1.0)
    ax.set_title("p = 1 : les 10 départs donnent le même résultat. p = 2 et 3 : ils s'étalent (minima locaux)")
    ax.grid(alpha=0.3, axis="x")
    fig.tight_layout()
    fig.savefig("figures/expl_dispersion.png", dpi=160)
    plt.close(fig)

    # Optimiseurs à p = 3 : qualité et coût
    meth = ["COBYLA", "Nelder-Mead", "L-BFGS-B", "SPSA"]
    cols = [VIOLET, "#2A9D8F", "#E76F51", ORANGE]
    fig, axes = plt.subplots(1, 2, figsize=(13, 4.4))
    for gi, g in enumerate(["3reg_n6", "er_n8"]):
        d = O[g]["p"]["3"]
        x = np.arange(4) + gi * 5
        axes[0].bar(x, [d[m]["ratio_max"] for m in meth], color=cols)
        axes[1].bar(x, [d[m]["nfev_moyen"] for m in meth], color=cols)
        for xi, m in zip(x, meth):
            axes[0].text(xi, d[m]["ratio_max"] + 0.005, f"{d[m]['ratio_max']:.3f}", ha="center", fontsize=9)
            axes[1].text(xi, d[m]["nfev_moyen"] + 10, f"{d[m]['nfev_moyen']:.0f}", ha="center", fontsize=9)
    for ax, t in zip(axes, ["Qualité : meilleur ratio (plus haut = mieux)", "Coût : évaluations de F (plus bas = mieux)"]):
        ax.set_xticks([1.5, 6.5], ["3reg_n6", "er_n8"])
        ax.set_title(t)
    axes[0].set_ylim(0.85, 1.0)
    axes[0].legend(handles=[plt.Rectangle((0, 0), 1, 1, color=c) for c in cols], labels=meth, fontsize=9, loc="lower right")
    fig.suptitle("Les 4 optimiseurs à p = 3 (10 départs chacun)", fontsize=13)
    fig.tight_layout()
    fig.savefig("figures/expl_optimiseurs_p3.png", dpi=160)
    plt.close(fig)

    # Probabilité de la bonne réponse selon la taille
    fig, ax = plt.subplots(figsize=(8, 4.2))
    for k in noms:
        ax.scatter(C[k]["n"], C[k]["qaoa"]["3"]["p_opt"], s=110, color=couleurs[k.split("_")[0]], edgecolors=ENCRE)
        ax.text(C[k]["n"] + 0.08, C[k]["qaoa"]["3"]["p_opt"], k, fontsize=8, va="center")
    ax.set_xlabel("nombre de sommets n")
    ax.set_ylabel("P(mesurer une coupe optimale), p = 3")
    ax.set_ylim(0, 1.05)
    ax.set_title("Plus le graphe est grand, plus la bonne réponse est « diluée »")
    ax.grid(alpha=0.3)
    fig.tight_layout()
    fig.savefig("figures/expl_popt_taille.png", dpi=160)
    plt.close(fig)


if __name__ == "__main__":
    fig_graphes()
    fig_glouton()
    fig_circuit()
    fig_probas()
    fig_resultats()
    print("Écrit : figures/expl_*.png")
