import { Titre, Plan, MaxCut, Explosion } from './intro.jsx'
import { Pipeline, Hamiltonien, Circuit, Live, Boucle } from './methode.jsx'
import { Optimiseurs, Protocole, Code } from './protocole.jsx'
import { Classique, Validation, Profondeur, OptimRes, Paysage, Final } from './resultats.jsx'
import { Limites, Conclusion, Questions } from './bilan.jsx'

// steps = nombre d'étapes (appuis sur →) avant de passer à la diapositive suivante
// notes = les paroles à dire (touche N pendant la présentation)
export const SLIDES = [
  {
    section: 'Introduction', title: 'QAOA pour Max-Cut', Component: Titre, steps: 0, time: 40,
    notes: `Bonjour à toutes et à tous. Je vais vous présenter mon projet : QAOA pour le problème Max-Cut, et l’analyse de son paysage d’optimisation.

QAOA, c’est le Quantum Approximate Optimization Algorithm, proposé par Farhi, Goldstone et Gutmann en 2014. C’est un algorithme hybride : un petit circuit quantique, réglé par un optimiseur classique.

À droite, le prisme : on cherche à séparer ses sommets en deux groupes, les blancs et les violets, pour couper le plus d’arêtes possible. Les arêtes coupées s’allument en orange, et l’animation finit sur le maximum : 7 arêtes sur 9.

Cette présentation est elle-même un programme : toutes les simulations que vous allez voir sont calculées en direct, avec la même méthode que mon code Python.`,
  },
  {
    section: 'Introduction', title: 'Plan', Component: Plan, steps: 0, time: 30,
    notes: `La présentation suit cinq étapes : le problème, la méthode, le protocole, les résultats, puis le bilan.

Le sujet comporte quatre tâches, marquées T1 à T4 sur les cartes :
– T1 : formuler Max-Cut comme un hamiltonien de coût ;
– T2 : lancer QAOA pour p = 1, 2, 3 et comparer plusieurs optimiseurs ;
– T3 : comparer avec la solution exacte et un algorithme glouton ;
– T4 : tracer le paysage de coût pour p = 1.

Les quatre tâches sont réalisées, avec des résultats chiffrés.`,
  },
  {
    section: 'Le problème', title: 'Max-Cut : couper un graphe en deux', Component: MaxCut, steps: 0, time: 70,
    notes: `Le problème Max-Cut : on répartit les sommets d’un graphe en deux groupes. Une arête est coupée quand ses deux extrémités sont dans des groupes différents. On cherche la partition qui coupe le plus d’arêtes.

[Démonstration] Je clique sur les sommets du carré : chaque clic change le groupe du sommet, et le compteur de coupe se met à jour. En alternant les groupes, on coupe les 4 arêtes.

[Bouton « Force brute »] La force brute essaie toutes les partitions : 2ⁿ. Sur 4 sommets, c’est 16 partitions, et on trouve C_max = 4.

[Choisir er_n8, puis « Glouton »] Le glouton place les sommets un par un, chacun du côté qui coupe le plus d’arêtes avec les sommets déjà placés. Sur er_n8, il obtient 11, alors que la force brute trouve 12. Le glouton est rapide, mais pas toujours optimal.

C_max, la valeur donnée par la force brute, est la vraie réponse : c’est la référence à laquelle je compare QAOA.`,
  },
  {
    section: 'Le problème', title: 'Pourquoi c’est difficile', Component: Explosion, steps: 1, time: 45,
    notes: `Pourquoi ne pas toujours utiliser la force brute ? Parce que le nombre de partitions double à chaque sommet ajouté.

[Déplacer le curseur] Avec 10 sommets, la taille maximale de ce projet, on a 1 024 partitions : c’est instantané. Avec 50 sommets, on dépasse 10¹⁵ : environ deux semaines à un milliard de partitions par seconde. Avec 100 sommets, il faudrait environ 4 × 10¹³ années, des milliers de fois l’âge de l’univers.

[→] Max-Cut est NP-difficile : on ne connaît aucun algorithme exact rapide. On utilise donc des heuristiques : le glouton, l’algorithme de Goemans et Williamson, qui garantit au moins 87,8 % de l’optimum, et QAOA, une approche quantique variationnelle.

Sur 6 à 10 sommets, mon but n’est pas de battre le classique, mais de comprendre comment fonctionne QAOA.`,
  },
  {
    section: 'La méthode', title: 'Le pipeline en 8 étapes', Component: Pipeline, steps: 8, time: 75,
    notes: `Voici le pipeline complet du projet. Les étapes en violet sont quantiques, simulées avec Qiskit.

[→ 1] Graphes de test : 13 graphes de 6 à 10 sommets, en trois familles (cycles, 3-réguliers, Erdős–Rényi), avec des graines fixées.
[→ 2] Références classiques : force brute pour C_max, et glouton.
[→ 3] Hamiltonien : la traduction de Max-Cut en énergie. Tâche T1.
[→ 4] Circuit QAOA à p couches.
[→ 5] Énergie : simulation exacte de l’état et calcul de F.
[→ 6] Optimisation : quatre optimiseurs. Les étapes 4, 5 et 6 forment une boucle.
[→ 7] Expériences : 240 optimisations pour comparer les optimiseurs, puis les 13 graphes.
[→ 8] Paysage de coût à p = 1. Tâche T4.

Ma règle de travail : chaque étape est validée par un script de vérification, d’abord sur le carré, dont je connais la réponse, avant de passer à la suivante.`,
  },
  {
    section: 'La méthode', title: 'L’hamiltonien de coût', Component: Hamiltonien, steps: 5, time: 75,
    notes: `Tâche T1. Un ordinateur quantique ne sait pas compter des arêtes, mais il sait mesurer une énergie. On construit donc un hamiltonien dont l’énergie la plus basse correspond à la plus grande coupe.

[→ 1] Chaque bit z_i devient un signe s_i = 1 − 2 z_i : 0 donne +1, 1 donne −1. Ce sont les deux valeurs propres de Z.
[→ 2] Le produit s_i s_j vaut −1 exactement quand l’arête est coupée.
[→ 3] Donc (1 − Z_i Z_j) / 2 vaut 1 pour une arête coupée et 0 sinon : on obtient la coupe en sommant sur les arêtes.
[→ 4] On garde le terme utile : H_C = somme des Z_i Z_j, un terme par arête (un SparsePauliOp dans Qiskit).
[→ 5] La relation clé : C = (|E| − ⟨H_C⟩) / 2. Minimiser l’énergie, c’est maximiser la coupe. Attention au signe : maximiser l’énergie donnerait les pires coupes.

[Démonstration à droite] Je clique sur les sommets du carré : le tableau montre chaque terme Z_i Z_j, et l’énergie suit exactement la coupe. Le code vérifie cette relation sur les 13 graphes, pour les 2ⁿ partitions.`,
  },
  {
    section: 'La méthode', title: 'Le circuit QAOA', Component: Circuit, steps: 0, time: 60,
    notes: `Voici le circuit, avec un qubit par sommet. L’onde lumineuse qui le parcourt montre l’ordre d’exécution.

Bloc 1 : une porte Hadamard par qubit, qui donne toutes les partitions avec la même probabilité.
Bloc 2, le coût : une porte RZZ(2γ) par arête. Elle donne à chaque partition une phase qui dépend de sa coupe. Le facteur 2 vient de la convention de Qiskit : RZZ(θ) = exp(−iθ ZZ / 2).
Bloc 3, le mélange : une porte RX(2β) par qubit, qui fait interférer les partitions.

[Changer p = 1, 2, 3] Les blocs 2 et 3 se répètent p fois, avec des angles différents. Le circuit compte p·|E| portes RZZ et p·n portes RX, et 2p paramètres.

[Changer pour le prisme] On passe à 6 qubits et 9 arêtes, donc 9 portes RZZ par couche.

Un piège de code : Qiskit trie les paramètres par ordre alphabétique, donc β avant γ. Ma fonction renvoie sa propre liste ordonnée [γ…, β…].`,
  },
  {
    section: 'La méthode', title: 'QAOA en direct', Component: Live, steps: 0, time: 75,
    notes: `Cette diapositive est une vraie simulation quantique, calculée dans le navigateur à chaque mouvement du curseur.

Au départ, γ = β = 0 : toutes les barres sont au niveau uniforme, 1/16. La coupe moyenne vaut 2 sur 4 : c’est le hasard.

[Bouger les curseurs] Quand je modifie γ et β, les probabilités se déplacent. Certains réglages favorisent les bonnes coupes, d’autres les mauvaises.

[« Angles optimaux »] Aux meilleurs angles, les deux coupes maximales, 0101 et 1010, concentrent plus de 53 % de la probabilité. Le ratio d’approximation vaut 0,75.

[Passer au prisme] Sur le prisme, 64 partitions : à l’optimum de p = 1, on obtient le ratio de 0,848.

C’est toute l’idée de QAOA : on ne cherche pas la réponse directement, on règle des angles pour que la bonne réponse ait plus de chances de sortir à la mesure.`,
  },
  {
    section: 'La méthode', title: 'La boucle hybride', Component: Boucle, steps: 0, time: 60,
    notes: `Comment trouver les bons angles ? Avec une boucle entre l’ordinateur classique et le circuit quantique.

① L’optimiseur propose des angles. ② Le circuit est exécuté et renvoie l’énergie F. ③ L’optimiseur en tient compte et propose de nouveaux angles. Le point orange représente une évaluation.

À droite, l’optimisation tourne réellement sur le prisme, avec Nelder-Mead. Chaque point violet est un essai, la courbe orange est le meilleur ratio obtenu jusqu’ici. Elle monte vite, puis se stabilise vers 0,848.

[« Nouveau départ »] Je relance d’un autre point de départ. [p = 2] Avec 4 paramètres, il faut plus d’évaluations, et le résultat dépend davantage du départ.

Point important : sur un vrai ordinateur quantique, chaque évaluation coûte des milliers de mesures. Le nombre d’évaluations est donc un critère de coût essentiel.`,
  },
  {
    section: 'Le protocole', title: 'Quatre optimiseurs', Component: Optimiseurs, steps: 1, time: 55,
    notes: `Pour la tâche T2, j’ai comparé quatre optimiseurs, issus de trois familles.

COBYLA et Nelder-Mead sont sans gradient : ils n’utilisent que les valeurs de F. COBYLA construit des modèles linéaires dans une région de confiance ; Nelder-Mead déplace un simplexe.

L-BFGS-B est une méthode quasi-Newton : il estime le gradient par différences finies. Il est très efficace quand F est calculée exactement, comme ici, mais fragile si F est bruitée.

SPSA est stochastique : il estime le gradient avec deux évaluations seulement. Il est conçu pour les vrais processeurs bruités. Il vient de qiskit-algorithms, les trois autres de SciPy.

[→] Je les compare sur deux critères : la qualité, c’est-à-dire le ratio, et le coût, c’est-à-dire le nombre d’évaluations de F.`,
  },
  {
    section: 'Le protocole', title: 'Le protocole expérimental', Component: Protocole, steps: 0, time: 45,
    notes: `Le protocole est fixé à l’avance et reproductible.

13 graphes de test, de 6 à 10 sommets, dans trois familles : cycles, 3-réguliers, Erdős–Rényi. Le 3-régulier n’existe que pour n pair, d’où 13 graphes.

3 profondeurs : p = 1, 2 et 3, soit 2, 4 puis 6 angles.

10 départs aléatoires, avec γ entre 0 et π et β entre 0 et π/2. Ce sont les mêmes départs pour les quatre optimiseurs, pour que la comparaison soit équitable. Toutes les graines sont fixées.

4 mesures : le ratio ⟨C⟩ / C_max, la probabilité de mesurer une coupe optimale, la chaîne la plus probable, qui est la réponse concrète, et le nombre d’évaluations.

La comparaison des optimiseurs porte sur 3reg_n6 et er_n8, soit 240 optimisations. La comparaison finale utilise COBYLA sur les 13 graphes.`,
  },
  {
    section: 'Le protocole', title: 'L’organisation du code', Component: Code, steps: 0, time: 40,
    notes: `Le code suit exactement le pipeline : un module par étape, et un script de vérification par module.

Dans le terminal, vous voyez la sortie réelle de chaque vérification. Par exemple : avec des angles nuls, l’énergie doit valoir 0 ; sur le prisme, le ratio doit valoir 0,848, la valeur du guide.

Le script check_qiskit_algorithms compare mon implémentation avec la classe QAOA officielle de qiskit-algorithms.

Cette discipline m’a fait trouver tôt trois pièges : l’ordre des bits de Qiskit (le qubit 0 est à droite), l’ordre alphabétique des paramètres, et le facteur 2 dans les portes RZZ et RX.

Tout se lance depuis la racine avec python -m src.nom_du_script, et les résultats sont dans results/ et figures/.`,
  },
  {
    section: 'Les résultats', title: 'Références classiques', Component: Classique, steps: 1, time: 50,
    notes: `Premiers résultats : les références classiques sur les 13 graphes.

La force brute donne C_max. Le glouton trouve l’optimum sur 10 graphes sur 13 : il est déjà très bon sur de petits graphes.

[Survoler les lignes] Je peux afficher chaque graphe et basculer entre la partition gloutonne et la partition optimale. Par exemple, sur er_n10, le glouton coupe 18 arêtes, alors que l’optimum est 21.

[→] Le glouton échoue sur trois graphes : er_n8 (11 au lieu de 12), 3reg_n10 (11 au lieu de 12) et er_n10 (18 au lieu de 21). Ce sont les cas les plus intéressants pour QAOA.`,
  },
  {
    section: 'Les résultats', title: 'Validation du code', Component: Validation, steps: 0, time: 50,
    notes: `Avant d’interpréter les résultats, il faut être sûr du code. J’ai quatre preuves.

1) Sur le prisme, à p = 1, je retrouve exactement la valeur du guide : ratio 0,848, coupe moyenne 5,94.

2) Sur 3reg_n6, j’obtiens 0,6925 : c’est la borne théorique démontrée par Farhi et al., 0,6924, pour un graphe 3-régulier.

3) La classe QAOA officielle de qiskit-algorithms donne 0,8486 sur le prisme et 0,6927 sur 3reg_n6. Mon code donne 0,8485 et 0,6925 : l’écart vient des mesures aléatoires de la version officielle. Et NumPyMinimumEigensolver retrouve exactement l’énergie minimale |E| − 2·C_max.

4) Enfin, une simulation indépendante en numpy pur donne la même énergie à 10⁻⁸ près, pour p = 1, 2 et 3.`,
  },
  {
    section: 'Les résultats', title: 'Effet de la profondeur p', Component: Profondeur, steps: 3, time: 70,
    notes: `Effet de la profondeur p sur les 13 graphes, avec COBYLA, 5 départs et un démarrage à chaud.

[→ 1, 2, 3 : les points apparaissent pour p = 1, puis 2, puis 3]
Le ratio augmente avec p sur tous les graphes, sans exception. En moyenne : 0,802 à p = 1, 0,884 à p = 2, 0,931 à p = 3. Sur cycle_n6 et cycle_n7, on atteint même 1 à p = 3 : l’état ne contient plus que des coupes optimales.

À droite, les 10 départs de COBYLA sur 3reg_n6. À p = 1, ils donnent tous exactement 0,6925 : un seul point. À p = 2, ils s’étalent de 0,59 à 0,89, et à p = 3 de 0,87 à 0,97 : certains départs restent bloqués dans des minima locaux.

C’est pourquoi il faut toujours plusieurs départs, et pourquoi le démarrage à chaud aide : pour p + 1, on part des angles optimaux trouvés à p.`,
  },
  {
    section: 'Les résultats', title: 'Comparaison des optimiseurs', Component: OptimRes, steps: 0, time: 80,
    notes: `Voici la comparaison des optimiseurs, avec 10 départs identiques pour chacun.

[p = 1] À p = 1, les quatre optimiseurs atteignent le même meilleur ratio : 0,6925 sur 3reg_n6 et 0,862 sur er_n8. COBYLA y arrive en une quarantaine d’évaluations, SPSA en a besoin de 551. Les moyennes diffèrent un peu : quelques départs s’arrêtent sur un plateau ou sur un sommet secondaire, comme on le verra sur le paysage.

[p = 3] À p = 3, les différences apparaissent. L-BFGS-B obtient le meilleur ratio, 0,984 sur 3reg_n6 et 0,960 sur er_n8, avec le moins d’évaluations : environ 280 contre 700 à 850 pour COBYLA et Nelder-Mead. C’est logique : notre simulation est exacte, donc le gradient par différences finies est fiable.

SPSA est le moins bon à p ≥ 2 (0,930 sur 3reg_n6), car il est conçu pour des fonctions bruitées et converge lentement.

[Courbes] Les courbes montrent le meilleur ratio en fonction du nombre d’évaluations, en échelle logarithmique.

Conclusion : en simulation exacte, L-BFGS-B est le plus efficace. Sur du vrai matériel bruité, le classement s’inverserait probablement en faveur de COBYLA et SPSA.`,
  },
  {
    section: 'Les résultats', title: 'Le paysage de coût p = 1', Component: Paysage, steps: 3, time: 80,
    notes: `Tâche T4 : le paysage à p = 1. Avec deux angles seulement, on peut dessiner toute la fonction. Chaque pixel est le ratio pour un couple (γ, β), calculé en direct.

[Cliquer sur la carte] À chaque clic, je lance Nelder-Mead depuis ce point : le chemin monte jusqu’à un sommet, marqué d’une étoile.

[→ 1] Il y a plusieurs sommets de même hauteur, 0,848 sur le prisme. Ils vont par paires symétriques : (γ, β) donne la même valeur que (π − γ, π/2 − β). Deux optimisations peuvent donc finir sur des angles différents avec la même qualité.

[→ 2] Le paysage est lisse, mais pas toujours sans piège. D’abord, il y a des plateaux : quand β = 0, il n’y a pas de mélange, le ratio reste celui du hasard et le gradient est nul. Sur 3reg_n6, deux départs de Nelder-Mead et L-BFGS-B se sont arrêtés là, à r = 0,5. Ensuite, sur er_n8 [changer de graphe], il existe des sommets secondaires vers r = 0,72 : 4 départs de COBYLA sur 10 s’y arrêtent, au lieu du sommet principal à 0,862. Le prisme, lui, n’a aucun maximum parasite.

[→ 3] À p = 2 ou 3, on a 4 ou 6 dimensions : on ne peut plus dessiner, et des minima locaux apparaissent.

[Changer de graphe] Sur le cycle ou le 3-régulier, la structure change, mais les mêmes symétries restent.`,
  },
  {
    section: 'Les résultats', title: 'QAOA face au classique', Component: Final, steps: 2, time: 75,
    notes: `Tâche T3 : la comparaison finale sur les 13 graphes.

Le résultat principal : à p = 3, la chaîne la plus probable de QAOA est optimale sur les 13 graphes. En particulier, sur les trois graphes où le glouton échoue, er_n8, 3reg_n10 et er_n10 (lignes orange), QAOA renvoie bien la coupe maximale : 12, 12 et 21.

[→ 1] Attention à la nuance entre deux chiffres. Le ratio mesure la coupe moyenne : sur er_n10, il vaut 0,870. Mais la partition la plus probable, celle qu’on rendrait comme réponse, est optimale. QAOA n’a pas besoin d’un ratio de 1 pour donner la bonne réponse.

[→ 2] La probabilité de mesurer l’optimum baisse quand le graphe grandit : environ 90 % sur 3reg_n6, mais 17 % sur er_n9 et 28 % sur er_n10. L’état se répartit sur plus de partitions. Les cycles sont plus faciles : 100 % sur cycle_n6 et cycle_n7.

Conclusion honnête : à cette taille, QAOA n’apporte pas d’avantage pratique, mais ses réponses sont correctes et sa qualité augmente avec p.`,
  },
  {
    section: 'Le bilan', title: 'Limites', Component: Limites, steps: 4, time: 55,
    notes: `Quatre limites pour situer ces résultats.

[→ 1] La taille : avec au plus 10 sommets, la force brute est instantanée. Pas d’avantage quantique ici. Ces tailles ont été choisies parce qu’on connaît la vraie réponse.

[→ 2] La simulation est exacte. Sur un vrai processeur, F serait estimée à partir de mesures finies, avec du bruit. Le classement des optimiseurs changerait probablement : L-BFGS-B souffrirait du bruit, SPSA serait avantagé.

[→ 3] Les garanties : à p = 1, QAOA garantit 69,24 % sur les graphes 3-réguliers, alors que l’algorithme classique de Goemans et Williamson garantit 87,8 %. Il faut des p plus grands pour être compétitif.

[→ 4] L’optimisation devient plus difficile quand p augmente : plus de paramètres, des minima locaux, et chaque évaluation est un circuit complet.`,
  },
  {
    section: 'Le bilan', title: 'Conclusion', Component: Conclusion, steps: 0, time: 50,
    notes: `Pour conclure : QAOA transforme une coupe de graphe en recherche d’énergie minimale, et sa qualité augmente avec la profondeur p.

Les chiffres clés : le ratio moyen passe de 0,802 à p = 1 à 0,931 à p = 3, et à p = 3 la réponse la plus probable est optimale sur les 13 graphes, y compris là où le glouton échoue.

Sur les optimiseurs : à p = 1 ils se valent, car le paysage est simple ; à p = 3, L-BFGS-B est le plus précis et le moins coûteux en simulation exacte.

Perspectives : simuler des mesures finies et du bruit, monter en p avec le démarrage à chaud, et traiter des graphes pondérés, que mon code gère déjà.

Ce projet m’a appris à relier une formule physique, un circuit quantique et un optimiseur classique, en validant chaque étape.`,
  },
  {
    section: 'Le bilan', title: 'Questions', Component: Questions, steps: 0, time: 20,
    notes: `Merci pour votre attention. Je réponds volontiers à vos questions.

Questions probables :

– Pourquoi RZZ(2γ) ? Qiskit définit RZZ(θ) = exp(−iθ ZZ / 2) : le facteur 2 donne exactement exp(−iγ ZZ). Même chose pour RX(2β).

– Pourquoi γ ∈ [0, π] et β ∈ [0, π/2] ? Pour un graphe non pondéré, F est π-périodique en γ (énergies entières de même parité) et π/2-périodique en β (inverser tous les bits ne change pas la coupe).

– Ratio ou chaîne la plus probable ? Le ratio est la coupe moyenne ; la chaîne la plus probable est la réponse unique qu’on rendrait.

– Pourquoi QAOA si le glouton fait aussi bien ? À cette taille, aucun intérêt pratique. L’intérêt est de comprendre l’algorithme, candidat pour de grands graphes sur du matériel futur.

– Pourquoi L-BFGS-B gagne ? La simulation est exacte, donc le gradient numérique est fiable. Avec du bruit, ce serait différent.

– Comment être sûr du code ? Un test par étape, la valeur du guide sur le prisme, la borne de Farhi, qiskit-algorithms et une contre-vérification en numpy.`,
  },
]
