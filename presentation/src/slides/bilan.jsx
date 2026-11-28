import { motion } from 'framer-motion'
import { In, R, Head, Counter } from '../components/ui.jsx'
import { DATA, TEST } from '../lib/data.js'
import { fmt } from '../lib/quantum.js'

const C = DATA.comparaison

/* ============================== 19. LIMITES ============================== */
export function Limites({ step }) {
  const items = [
    ['Des graphes petits', 'n ≤ 10 : la force brute est instantanée et le glouton déjà optimal sur 10 graphes sur 13. Aucun avantage pratique à cette taille.', ''],
    ['Une simulation sans bruit', 'Statevector calcule F exactement. Un vrai processeur estime F par des mesures finies, avec du bruit matériel.', ''],
    ['Des garanties faibles à petit p', 'p = 1 : ≥ 0,6924 sur les 3-réguliers. Goemans–Williamson (classique) garantit 0,878.', 'v'],
    ['Une optimisation plus dure', 'Quand p monte : plus de paramètres, des minima locaux, plus de circuits. Plusieurs départs obligatoires.', 'a'],
  ]
  return (
    <>
      <Head eyebrow="05 · Bilan · discussion" title="Limites et mise en perspective" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 26, marginTop: 36 }}>
        {items.map(([t, d, c], i) => (
          <R key={t} s={i + 1} step={step}>
            <div className={'card ' + c} style={{ padding: '32px 38px', minHeight: 230 }}>
              <div className="row center" style={{ gap: 18 }}><span className="mid" style={{ fontSize: 48, color: '#A996FF' }}>{i + 1}</span><h3 className="h3">{t}</h3></div>
              <p className="txt" style={{ marginTop: 14 }}>{d}</p>
            </div>
          </R>
        ))}
      </div>
    </>
  )
}

/* ============================== 20. CONCLUSION ============================== */
export function Conclusion() {
  const avg = [1, 2, 3].map((p) => TEST.reduce((a, k) => a + C[k].qaoa[p].ratio, 0) / TEST.length)
  const ok = TEST.filter((k) => C[k].qaoa[3].coupe_chaine === C[k].c_max).length
  const nums = [
    [avg[0], 3, 'ratio moyen à p = 1'],
    [avg[2], 3, 'ratio moyen à p = 3'],
    [ok, 0, 'graphes sur 13 où la chaîne la plus probable (p = 3) est optimale'],
  ]
  return (
    <div className="col fill" style={{ justifyContent: 'center', gap: 50 }}>
      <In i={0}><div className="eyebrow">Conclusion</div></In>
      <In i={1}><h2 className="h2" style={{ fontSize: 76, maxWidth: 1600 }}>QAOA transforme une coupe de graphe en <span className="grad">recherche d’énergie minimale</span>, et sa qualité augmente avec p.</h2></In>
      <div className="row" style={{ gap: 26 }}>
        {nums.map(([v, d, t], i) => (
          <In key={t} i={2 + i} className="grow"><div className={'card ' + (i === 2 ? 'v glow' : '')} style={{ padding: '30px 36px' }}>
            <div className="big" style={{ fontSize: 100 }}><Counter value={v} decimals={d} duration={1.6} /></div>
            <p className="txt" style={{ marginTop: 8 }}>{t}</p></div></In>
        ))}
      </div>
      <In i={6}><div className="row" style={{ gap: 14 }}>
        <span className="chip t">Perspective : mesures finies et bruit</span>
        <span className="chip">p plus grand avec démarrage à chaud</span>
        <span className="chip a">graphes pondérés (déjà gérés par le code)</span>
      </div></In>
    </div>
  )
}

/* ============================== 21. QUESTIONS ============================== */
export function Questions() {
  return (
    <div className="col fill" style={{ justifyContent: 'center', gap: 50 }}>
      <motion.h1 className="h1" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }}>Merci de votre attention.</motion.h1>
      <In i={2}><p className="lead" style={{ fontSize: 44 }}><span className="grad" style={{ fontWeight: 700 }}>Questions ?</span></p></In>
      <In i={4}>
        <div className="col" style={{ gap: 8 }}>
          <div className="eyebrow">Références</div>
          <p className="small">E. Farhi, J. Goldstone, S. Gutmann, « A Quantum Approximate Optimization Algorithm », arXiv:1411.4028 (2014).</p>
          <p className="small">M. Cerezo et al., « Variational Quantum Algorithms », arXiv:2012.09265 (2020).</p>
          <p className="small">PennyLane, tutoriels « Intro to QAOA » et « QAOA for MaxCut ».</p>
          <p className="small">Code : Python 3, Qiskit 2.6, qiskit-algorithms 0.4, SciPy 1.18, NetworkX 3.7, Matplotlib.</p>
        </div>
      </In>
    </div>
  )
}
