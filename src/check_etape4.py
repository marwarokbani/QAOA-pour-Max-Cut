"""Vérification de l'étape 4 : l'algorithme glouton greedy (src/classical.py).

Lancer depuis le dossier Quantum :
    python src/check_etape4.py
"""
from src.graphs import square_graph, test_graphs
from src.classical import cut_value, brute_force, greedy

ok = True


def check(cond, msg):
    global ok
    print(("  [OK]     " if cond else "  [ERREUR] ") + msg)
    ok = ok and cond


print("1) Le glouton sur le carré")
C4 = square_graph()
bits = greedy(C4)
check(len(bits) == 4 and set(bits) <= {0, 1}, f"renvoie une partition de 4 bits : {bits}")
check(cut_value(C4, bits) == 4, f"coupe = {cut_value(C4, bits)} (attendu 4)")

print("\n2) Le glouton sur les 13 graphes de test")
# Valeurs attendues (calculées par une méthode indépendante),
# en parcourant les sommets dans l'ordre 0, 1, 2, ...
ATTENDU = {"3reg_n6": 9, "cycle_n6": 6, "er_n6": 7,
           "cycle_n7": 6, "er_n7": 9,
           "3reg_n8": 10, "cycle_n8": 8, "er_n8": 11,
           "cycle_n9": 8, "er_n9": 17,
           "3reg_n10": 11, "cycle_n10": 10, "er_n10": 18}
for nom, G in test_graphs().items():
    bits = greedy(G)
    c = cut_value(G, bits)
    m = G.number_of_edges()
    check(len(bits) == G.number_of_nodes(), f"{nom:10} partition de la bonne longueur")
    check(c == ATTENDU[nom], f"{nom:10} coupe gloutonne = {c:2} (attendu {ATTENDU[nom]})")
    check(2 * c >= m, f"{nom:10} garantie : au moins la moitié des {m} arêtes coupées")

print("\n" + ("Étape 4 validée !" if ok else "Il reste des erreurs, corrige-les puis relance."))
