"""Vérification de l'étape 3 : cut_value et brute_force (src/classical.py).

Lancer depuis le dossier Quantum :
    python src/check_etape3.py

Les valeurs attendues ci-dessous ont été calculées par une méthode
indépendante (numpy), pour contrôler ton code.
"""
from src.graphs import square_graph, test_graphs
from src.classical import cut_value, brute_force

ok = True


def check(cond, msg):
    global ok
    print(("  [OK]     " if cond else "  [ERREUR] ") + msg)
    ok = ok and cond


print("1) cut_value sur le carré")
C4 = square_graph()
for bits, attendu in [([0, 0, 0, 0], 0), ([0, 0, 0, 1], 2), ([0, 0, 1, 1], 2), ([0, 1, 0, 1], 4)]:
    v = cut_value(C4, bits)
    check(v == attendu, f"{''.join(map(str, bits))} -> {v} (attendu {attendu})")

print("\n2) brute_force sur le carré")
c_max, best = brute_force(C4)
check(c_max == 4, f"C_max = {c_max} (attendu 4)")
check(cut_value(C4, best) == c_max, f"la partition renvoyée {''.join(map(str, best))} coupe bien {c_max} arêtes")

print("\n3) brute_force sur les 13 graphes de test")
ATTENDU = {"3reg_n6": 9, "cycle_n6": 6, "er_n6": 7,
           "cycle_n7": 6, "er_n7": 9,
           "3reg_n8": 10, "cycle_n8": 8, "er_n8": 12,
           "cycle_n9": 8, "er_n9": 17,
           "3reg_n10": 12, "cycle_n10": 10, "er_n10": 21}
check(set(test_graphs()) == set(ATTENDU), "les 13 noms de graphes attendus sont présents")
for nom, G in test_graphs().items():
    c_max, best = brute_force(G)
    check(c_max == ATTENDU[nom] and cut_value(G, best) == c_max,
          f"{nom:10} C_max = {c_max:2} (attendu {ATTENDU[nom]})")

print("\n" + ("Étape 3 validée !" if ok else "Il reste des erreurs, corrige-les puis relance."))
