# classical.py : les méthodes CLASSIQUES (sans quantique) pour Max-Cut.
# Elles servent de RÉFÉRENCE pour juger QAOA plus tard.

# On va chercher le carré dans notre "usine à graphes" (graphs.py).
from src.graphs import square_graph, test_graphs
import itertools


def cut_value(G, bits):
    """Compte le nombre d'arêtes COUPÉES par une partition.

    G    : le graphe
    bits : la partition, une liste de 0 et de 1 (bits[i] = groupe du sommet i)
    """
    coupe = 0                        # le compteur démarre à 0
    for i, j in G.edges():           # pour chaque arête qui relie i et j...
        if bits[i] != bits[j]:       # ... si i et j sont dans des groupes DIFFÉRENTS
            coupe = coupe + 1        # ... alors l'arête est coupée : +1
    return coupe                     # le nombre total d'arêtes coupées



def brute_force(G):
    """Essaie TOUTES les partitions et renvoie la meilleure coupe.

    Renvoie deux choses :
      c_max     : la valeur de la meilleure coupe (la "vraie réponse")
      best_bits : une partition qui atteint cette valeur
    """
    n = G.number_of_nodes()                  # nombre de sommets
    c_max = -1                               # meilleur score vu jusqu'ici (-1 = rien vu encore)
    best_bits = None                         # meilleure partition vue jusqu'ici

    # On passe en revue les 2^n partitions possibles.
    for bits in itertools.product([0, 1], repeat=n):
        c = cut_value(G, bits)               # on note cette partition
        if c > c_max:                        # meilleure que le record actuel ?
            c_max = c                        # oui : nouveau record
            best_bits = bits                 # et on retient la partition
    return c_max, best_bits


def greedy(G):
    """Algorithme glouton : place les sommets un par un, chacun du côté
    qui coupe le plus d'arêtes avec les sommets DÉJÀ placés.
    Rapide (une seule passe), mais ne trouve pas toujours l'optimum.
    """
    n = G.number_of_nodes()
    bits = [None] * n                    # None = "pas encore placé" (au début : personne)

    for v in G.nodes():                  # on place les sommets un par un : 0, 1, 2...
        gain0 = 0                        # arêtes coupées si v va dans le groupe 0
        gain1 = 0                        # arêtes coupées si v va dans le groupe 1
        for u in G.neighbors(v):         # on regarde chaque voisin u de v
            if bits[u] == 1:             # u est dans le groupe 1 ...
                gain0 = gain0 + 1        # ... donc mettre v en 0 couperait l'arête u-v
            elif bits[u] == 0:           # u est dans le groupe 0 ...
                gain1 = gain1 + 1        # ... donc mettre v en 1 couperait l'arête u-v
            # si bits[u] vaut None, u n'est pas encore placé : on l'ignore

        if gain0 >= gain1:               # on choisit le groupe qui coupe le plus
            bits[v] = 0
        else:
            bits[v] = 1
    return bits



# =============================================================================
# Programme principal
# Comparaison entre force brute et glouton
# =============================================================================

if __name__ == "__main__":

    print("Comparaison des méthodes classiques")
    print("-----------------------------------")

    for nom, G in test_graphs().items():

        # Calcul de la solution optimale
        c_max, best = brute_force(G)

        # Calcul de la solution gloutonne
        bits_glouton = greedy(G)
        c_glouton = cut_value(G, bits_glouton)

        # Affichage des résultats
        print(
            f"{nom:10} "
            f"arêtes={G.number_of_edges():2} "
            f"C_max={c_max:2} "
            f"glouton={c_glouton:2}"
        )
