"""Vérification de l'étape 2 : le jeu de graphes de test (src/graphs.py).

Lancer depuis le dossier Quantum :
    python src/check_etape2.py
"""
import networkx as nx

from src.graphs import square_graph, test_graphs

ok = True


def check(cond, msg):
    global ok
    print(("  [OK]     " if cond else "  [ERREUR] ") + msg)
    ok = ok and cond


print("1) Le carré")
C4 = square_graph()
check(isinstance(C4, nx.Graph), "square_graph() renvoie un nx.Graph")
check(C4.number_of_nodes() == 4, f"4 sommets (trouvé {C4.number_of_nodes()})")
check(set(map(frozenset, C4.edges())) == {frozenset(e) for e in [(0, 1), (1, 2), (2, 3), (3, 0)]},
      "arêtes 0-1, 1-2, 2-3, 3-0")

print("\n2) Le jeu de graphes de test")
graphs = test_graphs()
check(isinstance(graphs, dict), "test_graphs() renvoie un dict {nom: graphe}")
check(len(graphs) == 13, f"13 graphes (cycle + ER pour n = 6..10, 3-régulier pour n = 6, 8, 10) (trouvé {len(graphs)})")
check(not any(k.startswith("3reg") and G.number_of_nodes() % 2 for k, G in graphs.items()),
      "aucun 3-régulier avec n impair (impossible)")

for name, G in graphs.items():
    n, m = G.number_of_nodes(), G.number_of_edges()
    print(f"\n  {name:22} n={n:2}  arêtes={m:2}")
    check(sorted(G.nodes()) == list(range(n)), "sommets numérotés 0..n-1 (1 qubit par sommet)")
    check(6 <= n <= 10, "n est entre 6 et 10")
    check(nx.is_connected(G), "graphe connexe")
    check(nx.number_of_selfloops(G) == 0, "pas de boucle i-i")

print("\n3) Reproductibilité (même graine -> mêmes graphes)")
again = test_graphs()
check(all(set(graphs[k].edges()) == set(again[k].edges()) for k in graphs),
      "deux appels donnent exactement les mêmes arêtes")

print("\n" + ("Étape 2 validée !" if ok else "Il reste des erreurs, corrige-les puis relance."))
