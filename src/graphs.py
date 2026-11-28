# =============================================================================
# graphs.py : l'"usine à graphes" du projet
# =============================================================================
#
# 1) POURQUOI CE FICHIER ?
#   Le projet consiste à résoudre Max-Cut avec QAOA. Max-Cut prend UN GRAPHE en
#   entrée : avant de faire du quantique, il faut donc des graphes sur lesquels
#   tester. Ce fichier les fabrique tous, au même endroit. Les étapes suivantes
#   (force brute, glouton, QAOA) viendront simplement les chercher ici.
#
#   Lien avec le quantique : plus tard, chaque SOMMET deviendra un QUBIT.
#     graphe à 6 sommets  ->  circuit à 6 qubits
#     mesure d'un qubit   ->  0 ou 1  =  le groupe (la couleur) du sommet
#
# 2) POURQUOI DES GRAPHES DE 6 À 10 SOMMETS ?
#   - Pas MOINS de 6 : avec 4 ou 5 sommets, le problème est trop facile, on
#     n'apprendrait rien (le carré ne sert que de test).
#   - Pas PLUS de 10 : pour JUGER QAOA, il faut connaître la VRAIE meilleure
#     coupe. On l'obtient par force brute, en essayant toutes les partitions :
#     il y en a 2^n.
#         n = 6  ->     64 partitions
#         n = 8  ->    256 partitions
#         n = 10 ->  1 024 partitions   (instantané)
#         n = 30 ->  plus d'un milliard (impossible en pratique)
#     De plus, on SIMULE le circuit quantique sur un PC classique, et la
#     simulation manipule 2^n nombres complexes. Avec 10 qubits, c'est rapide.
#
# 3) QUELLES TAILLES ? n = 6, 7, 8, 9, 10 (tout l'intervalle du sujet)
#   - Le sujet demande "de 6 à 10 sommets" : on prend donc TOUTES les tailles,
#     ce qui permettra de voir l'effet de la TAILLE sur QAOA.
#   - EXCEPTION : le graphe 3-régulier n'existe que pour n PAIR. Chaque sommet
#     a 3 voisins, donc il y a n*3/2 arêtes, ce qui doit être un nombre entier :
#     n = 7 donne 21/2 = 10,5 arêtes, impossible. Pour n = 7 et 9, on n'a donc
#     que le cycle et l'Erdős–Rényi : 3 + 2 + 3 + 2 + 3 = 13 graphes en tout.
#   - Les cycles IMPAIRS (n = 7, 9) sont instructifs : on ne peut PAS couper
#     toutes leurs arêtes (C_max = n - 1), contrairement aux cycles pairs.
#
# 4) POURQUOI CES 3 TYPES DE GRAPHES ? (on les "mixe" exprès)
#   Si on ne testait qu'un seul type, on ne saurait pas si nos conclusions
#   viennent de QAOA ou de la forme particulière de ce graphe. On prend donc
#   3 familles très différentes :
#
#   type          structure          densité (arêtes)       intérêt
#   -----------   ----------------   --------------------   -----------------
#   cycle         très régulière     faible  (n arêtes)     réponse connue
#                                                           à la main
#   3-régulier    régulière          moyenne (1,5*n)        cas étudié par la
#                                                           théorie (Farhi)
#   Erdős–Rényi   aucune (hasard)    forte   (~n*(n-1)/4)   ressemble à un
#                                                           "vrai" problème
#
#   Plus il y a d'arêtes, plus le problème est difficile et plus le circuit
#   QAOA est grand (1 porte quantique RZZ par arête et par couche).
#
# 5) DEUX RÈGLES SUIVIES PARTOUT
#   - Reproductibilité : le hasard est FIXÉ par une graine (seed). Relancer
#     le code redonne EXACTEMENT les mêmes graphes, donc les mêmes résultats
#     (indispensable pour un rapport scientifique).
#   - Graphes connexes (en un seul morceau) : un graphe en 2 morceaux séparés,
#     ce sont en réalité 2 petits problèmes indépendants. Cela fausserait les
#     comparaisons.
# =============================================================================


# NetworkX : la boîte à outils Python pour créer et manipuler des graphes.
# "as nx" est un surnom : on écrit nx.Graph au lieu de networkx.Graph.
import networkx as nx


def square_graph():
    """Le carré : notre graphe de CONTRÔLE.

        0 --- 1
        |     |
        3 --- 2

    POURQUOI ? On connaît déjà sa réponse sans ordinateur : en alternant les
    couleurs (0101 ou 1010), on coupe les 4 arêtes, donc C_max = 4.
    À chaque nouvelle étape du projet (force brute, hamiltonien, QAOA), on
    vérifiera d'abord qu'on retrouve 4 sur le carré. Si ce n'est pas le cas,
    il y a un bug, et on le saura avant de lancer les vraies expériences.
    """
    # Chaque couple (a, b) est une arête qui relie le sommet a au sommet b.
    G = nx.Graph([(0, 1), (1, 2), (2, 3), (3, 0)])
    return G


def prism_graph():
    """
    Graphe prisme : deux triangles reliés par trois arêtes.

    Sommets : 0, 1, 2, 3, 4, 5
    Arêtes : 9
    """

    G = nx.Graph()

    G.add_edges_from([
        (0, 1), (1, 2), (2, 0),
        (3, 4), (4, 5), (5, 3),
        (0, 3), (1, 4), (2, 5)
    ])

    return G

def cycle(n):
    """Un cycle (anneau) de n sommets : 0-1-2-...-(n-1)-0.

    Exemple, cycle(6) :      0 - 1
                           /       \\
                          5         2
                           \\       /
                             4 - 3

    POURQUOI ? C'est le graphe le plus SIMPLE et le moins dense (n arêtes,
    2 voisins par sommet). Sa réponse se trouve à la main : si n est pair, on
    alterne les couleurs 0,1,0,1... et TOUTES les arêtes sont coupées, donc
    C_max = n. C'est un 2e contrôle facile pour la force brute.
    C'est aussi un cas étudié dans l'article fondateur de QAOA (Farhi et al.).
    """
    # NetworkX sait déjà fabriquer un cycle : il suffit de lui donner n.
    return nx.cycle_graph(n)


def regular3(n):
    """Un graphe 3-régulier aléatoire : CHAQUE sommet a exactement 3 voisins.

    POURQUOI ? C'est LE graphe de référence de QAOA. L'article fondateur
    (Farhi et al., 2014) PROUVE que QAOA avec p = 1 obtient au moins 69,24 %
    de la meilleure coupe sur ce type de graphe. On pourra donc comparer nos
    résultats à la théorie.

    Densité moyenne : 3 voisins par sommet, donc n*3/2 arêtes
    (9 arêtes pour n = 6, 12 pour n = 8, 15 pour n = 10).
    Attention : n doit être PAIR (voir l'explication en haut du fichier).
    """
    # Les 3 arguments : (voisins par sommet, nombre de sommets, graine).
    # Les arêtes sont tirées au hasard, mais seed=1 fixe ce hasard : on
    # obtient toujours le même graphe.
    return nx.random_regular_graph(3, n, seed=1)


def erdos_renyi(n):
    """Graphe aléatoire d'Erdős–Rényi : chaque arête existe avec une probabilité de 0,5.

    Pour chaque paire de sommets, on "lance une pièce" : pile, on trace
    l'arête ; face, on ne la trace pas.

    POURQUOI ? C'est un graphe SANS structure particulière, irrégulier (les
    sommets n'ont pas tous le même nombre de voisins) et DENSE : environ la
    moitié des arêtes possibles existe. Il ressemble davantage à un "vrai"
    problème quelconque, et c'est le cas le plus difficile de nos 3 familles.
    """
    seed = 1
    G = nx.erdos_renyi_graph(n, 0.5, seed=seed)

    # PIÈGE : le hasard peut donner un graphe en plusieurs morceaux séparés.
    # "while" = TANT QUE. Tant que le graphe n'est pas connexe (un seul
    # morceau), on essaie la graine suivante (2, 3, 4...) et on retire.
    # Ça reste reproductible : on retombe toujours sur la même graine.
    # (Pour n = 6, 8 et 10, la graine 1 marche déjà, donc la boucle ne tourne
    # pas, mais c'est une sécurité si on change n un jour.)
    while not nx.is_connected(G):
        seed = seed + 1
        G = nx.erdos_renyi_graph(n, 0.5, seed=seed)
    return G


def test_graphs():
    """Les 13 graphes de test, pour n = 6, 7, 8, 9, 10.

    - cycle et Erdős–Rényi : pour toutes les tailles (5 + 5 = 10 graphes)
    - 3-régulier           : seulement pour n pair    (3 graphes)
    """
    graphes = {}                                  # dictionnaire vide au départ
    for n in (6, 7, 8, 9, 10):                    # toutes les tailles du sujet
        # n % 2 = le reste de la division de n par 2 (0 si n est pair).
        # Le 3-régulier n'existe que pour n pair, donc on teste d'abord.
        if n % 2 == 0:
            graphes[f"3reg_n{n}"] = regular3(n)
        graphes[f"cycle_n{n}"] = cycle(n)
        graphes[f"er_n{n}"] = erdos_renyi(n)
    return graphes

# =============================================================================
# "if __name__ == '__main__'" signifie : exécute ce bloc SEULEMENT si on lance
# ce fichier directement (python src/graphs.py).
# Quand un autre fichier fera "from graphs import test_graphs", ce bloc sera
# ignoré : on récupère les graphes sans afficher tout ce texte.
# =============================================================================
if __name__ == "__main__":
    # Affiche un petit résumé de chaque graphe : nom, sommets, arêtes.
    # {nom:10} réserve 10 caractères pour aligner les colonnes.
    for nom, G in test_graphs().items():
        print(f"{nom:10}  sommets={G.number_of_nodes():2}  arêtes={G.number_of_edges():2}")
