# export_web.py : rassemble les résultats pour la présentation web (presentation/)
# Lancer APRÈS experiments.py et compare_all.py :  python -m src.export_web
import json
import os

from src.graphs import test_graphs, square_graph, prism_graph

graphes = {"carré": square_graph(), "prisme": prism_graph(), **test_graphs()}
sortie = {
    "graphs": {nom: {"n": G.number_of_nodes(), "edges": [list(e) for e in G.edges()]}
               for nom, G in graphes.items()},
}
for cle, fichier in [("comparaison", "results/comparaison.json"), ("optimiseurs", "results/optimiseurs.json")]:
    with open(fichier, encoding="utf-8") as f:
        sortie[cle] = json.load(f)

os.makedirs("presentation/src/data", exist_ok=True)
with open("presentation/src/data/results.json", "w", encoding="utf-8") as f:
    json.dump(sortie, f, ensure_ascii=False)
print("Écrit : presentation/src/data/results.json")
