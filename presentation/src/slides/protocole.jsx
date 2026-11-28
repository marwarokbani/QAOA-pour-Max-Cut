import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { In, R, Head, Counter } from '../components/ui.jsx'

/* ============================== 10. QUATRE OPTIMISEURS ============================== */
const OPTS = [
  ['COBYLA', 'sans gradient', '#A996FF', 'Modèles linéaires de F dans une région de confiance qui rétrécit.', 'rapide, robuste, peu d’évaluations', 's’arrête au premier optimum local'],
  ['Nelder-Mead', 'sans gradient', '#34D3B4', 'Un simplexe (triangle en 2D) qui se réfléchit, s’étire, se contracte.', 'très simple, aucune dérivée', 'lent quand la dimension monte'],
  ['L-BFGS-B', 'gradient', '#FF7A6B', 'Quasi-Newton : gradient par différences finies + courbure approchée.', 'très précis si F est exacte', 'fragile si F est bruitée'],
  ['SPSA', 'stochastique', '#FFB547', 'Gradient estimé avec 2 évaluations en perturbant tous les angles.', 'conçu pour le bruit des mesures', 'beaucoup d’évaluations'],
]
export function Optimiseurs({ step }) {
  return (
    <>
      <Head eyebrow="03 · Le protocole · tâche T2" title="Quatre optimiseurs, trois familles" />
      <div className="row fill" style={{ gap: 24, marginTop: 34 }}>
        {OPTS.map(([n, fam, c, idea, plus, minus], i) => (
          <motion.div key={n} className="card grow col" style={{ gap: 16, borderTop: `4px solid ${c}` }}
            initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.6 }}
            whileHover={{ y: -10, boxShadow: `0 24px 60px -20px ${c}` }}>
            <h3 className="h3" style={{ fontSize: 38, color: c }}>{n}</h3>
            <span className="chip" style={{ alignSelf: 'flex-start', background: c + '22', color: c }}>{fam}</span>
            <p className="txt" style={{ color: '#D9DDEC' }}>{idea}</p>
            <div style={{ flex: 1 }} />
            <p className="txt"><b style={{ color: '#34D3B4' }}>Atout :</b> {plus}</p>
            <p className="txt"><b style={{ color: '#FF7A6B' }}>Limite :</b> {minus}</p>
          </motion.div>
        ))}
      </div>
      <R s={1} step={step}>
        <div className="card a" style={{ marginTop: 26, padding: '22px 32px' }}>
          <p className="lead" style={{ color: '#fff' }}>Deux critères : <b className="hl">la qualité</b> (ratio) et <b className="hl">le coût</b> (nombre d’évaluations de F : sur un vrai processeur, chacune coûte des milliers de mesures).</p>
        </div>
      </R>
    </>
  )
}

/* ============================== 11. PROTOCOLE ============================== */
export function Protocole() {
  const tiles = [
    [13, 'graphes de test', 'cycles, 3-réguliers, Erdős–Rényi · n = 6 à 10 · graines fixées'],
    [3, 'profondeurs', 'p = 1, 2, 3 → 2, 4 puis 6 angles à optimiser'],
    [10, 'départs aléatoires', 'γ ∈ [0, π], β ∈ [0, π/2] · les mêmes pour les 4 optimiseurs'],
    [4, 'mesures', 'ratio ⟨C⟩/C_max · P(optimum) · chaîne la plus probable · évaluations'],
  ]
  return (
    <>
      <Head eyebrow="03 · Le protocole" title="Un protocole fixé et reproductible" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 26, marginTop: 36 }}>
        {tiles.map(([v, k, d], i) => (
          <In key={k} i={i}>
            <div className="card row center" style={{ gap: 34, padding: '34px 40px', minHeight: 210 }}>
              <div className="big grad" style={{ width: 170, textAlign: 'center' }}><Counter value={v} duration={1.4} /></div>
              <div className="col" style={{ gap: 8 }}><h3 className="h3">{k}</h3><p className="txt">{d}</p></div>
            </div>
          </In>
        ))}
      </div>
      <In i={5}>
        <div className="row" style={{ gap: 14, marginTop: 30 }}>
          <span className="chip">Simulation exacte (Statevector), sans bruit</span>
          <span className="chip a">Comparaison des optimiseurs : 3reg_n6 et er_n8 · 240 optimisations</span>
          <span className="chip t">Comparaison finale : 13 graphes · COBYLA · 5 départs + démarrage à chaud</span>
        </div>
      </In>
    </>
  )
}

/* ============================== 12. LE CODE ============================== */
const FILES = [
  ['graphs.py', 'graphes de test', 'check_etape2', 'Étape 2 validée !'],
  ['classical.py', 'coupe, force brute, glouton', 'check_etape4', 'Étape 4 validée !'],
  ['hamiltonian.py', 'H_C = Σ ZᵢZⱼ', 'check_etape5', 'Test de l’étape 5 réussi !'],
  ['qaoa_circuit.py', 'circuit à p couches', 'check_etape6', 'Tous les tests de l’étape 6 sont réussis !'],
  ['qaoa_energy.py', 'F(γ, β) + analyse', 'check_etape7', 'Test 1 réussi ! (angles nuls → F = 0)'],
  ['qaoa_optimize.py', '4 optimiseurs', 'check_optimization', 'Ratio d’approximation : 0.8485 (prisme)'],
  ['check_qiskit_algorithms.py', 'contrôle croisé', 'check_qiskit_algorithms', 'Étape 10 validée !'],
  ['experiments.py', 'p × optimiseurs', 'experiments', 'Écrit : results/optimiseurs.csv'],
  ['landscape.py', 'paysage p = 1', 'landscape', 'Écrit : figures/paysage_p1_*.png'],
  ['compare_all.py', 'exact / glouton / QAOA', 'compare_all', 'Écrit : results/comparaison.csv'],
]
export function Code() {
  const [k, setK] = useState(0)
  useEffect(() => { const id = setInterval(() => setK((v) => (v < FILES.length ? v + 1 : v)), 420); return () => clearInterval(id) }, [])
  return (
    <>
      <Head eyebrow="03 · Le code" title="Un module par étape, un test par module" />
      <div className="row fill" style={{ gap: 36, marginTop: 30 }}>
        <div className="col" style={{ width: 760, gap: 10 }}>
          {FILES.map(([f, d], i) => (
            <motion.div key={f} className="row center" style={{ gap: 18, padding: '12px 20px', borderRadius: 14, background: i < k ? 'rgba(52,211,180,.08)' : 'rgba(255,255,255,.03)', border: '1px solid rgba(255,255,255,.07)' }}
              initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
              <span style={{ width: 26, color: i < k ? '#34D3B4' : '#6B7392', fontSize: 22 }}>{i < k ? '✔' : '○'}</span>
              <span className="mono" style={{ fontSize: 22, width: 360, color: i >= 3 && i <= 5 ? '#A996FF' : '#EEF0F8' }}>src/{f}</span>
              <span className="small">{d}</span>
            </motion.div>
          ))}
        </div>
        <div className="card grow col" style={{ background: '#070A14', fontFamily: 'var(--mono)', fontSize: 20, gap: 8, padding: '26px 30px' }}>
          <div className="row" style={{ gap: 8, marginBottom: 10 }}>{['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <i key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}</div>
          {FILES.slice(0, k).map(([, , cmd, out], i) => (
            <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div style={{ color: '#6B7392' }}>$ python -m src.{cmd}</div>
              <div style={{ color: '#34D3B4' }}>{out}</div>
            </motion.div>
          ))}
          {k < FILES.length && <span style={{ color: '#FFB547' }}>▍</span>}
        </div>
      </div>
    </>
  )
}
