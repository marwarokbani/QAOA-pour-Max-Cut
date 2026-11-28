# check_all.py : lance TOUS les scripts de vérification, un par un.
# Lancer depuis la racine du projet :  python -m src.check_all
import subprocess
import sys
import time

# La console Windows (cp1252) ne sait pas afficher γ, β, ✓ : on force l'UTF-8
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

CHECKS = [
    ("Étape 2  : graphes de test", "src.check_etape2"),
    ("Étape 3  : coupe et force brute", "src.check_etape3"),
    ("Étape 4  : glouton", "src.check_etape4"),
    ("Étape 5  : hamiltonien", "src.check_etape5"),
    ("Étape 6  : circuit QAOA", "src.check_etape6"),
    ("Étape 7  : énergie F(γ, β)", "src.check_etape7"),
    ("Prisme   : ratio 0,848 du guide", "src.check_optimization"),
    ("Étape 10 : qiskit-algorithms", "src.check_qiskit_algorithms"),
]

ok = 0
for nom, module in CHECKS:
    t0 = time.time()
    r = subprocess.run([sys.executable, "-m", module], capture_output=True, text=True,
                       encoding="utf-8", errors="replace", env={**__import__("os").environ, "PYTHONIOENCODING": "utf-8"})
    succes = r.returncode == 0
    ok += succes
    derniere = [l for l in r.stdout.strip().splitlines() if l.strip()][-1:] or [""]
    print(f"{'[OK]    ' if succes else '[ERREUR]'} {nom:34} ({time.time() - t0:4.1f} s)  {derniere[0][:60]}")
    if not succes:
        print("         " + (r.stderr.strip().splitlines() or ["?"])[-1])

print(f"\n{ok} / {len(CHECKS)} vérifications réussies.")
sys.exit(0 if ok == len(CHECKS) else 1)
