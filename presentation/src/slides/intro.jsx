import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { GraphView, In, R, Head, Seg, Counter, Slider } from '../components/ui.jsx'
import { GRAPHS } from '../lib/data.js'
import { bitsOf, cutOf, greedySteps, fmt } from '../lib/quantum.js'

/* ============================== 1. TITRE ============================== */
export function Titre() {
  const G = GRAPHS['prisme']
  const [bits, setBits] = useState([0, 0, 0, 0, 0, 0])
  const n = useRef(0)
  useEffect(() => {
    const seq = [[0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0], [1, 0, 1, 0, 0, 0], [0, 1, 1, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 1, 1, 0]]
    const id = setInterval(() => { n.current = (n.current + 1) % (seq.length + 3); setBits(seq[Math.min(n.current, seq.length - 1)]) }, 1100)
    return () => clearInterval(id)
  }, [])
  const c = cutOf(G, bits)
  return (
    <div className="row fill center" style={{ gap: 40 }}>
      <div className="col grow" style={{ gap: 28 }}>
        <In i={0}><div className="eyebrow">Soutenance · projet d’informatique quantique</div></In>
        <In i={1}><h1 className="h1"><span className="grad">QAOA</span><br />pour Max-Cut</h1></In>
        <In i={2}><p className="lead" style={{ fontSize: 36, maxWidth: 900 }}>Profondeur p, choix de l’optimiseur et paysage d’optimisation</p></In>
        <In i={3}><div className="row" style={{ gap: 12 }}>{['Python 3', 'Qiskit 2.6', 'qiskit-algorithms', 'SciPy', 'NetworkX'].map((t) => <span key={t} className="chip">{t}</span>)}</div></In>
        <In i={4}><p className="txt" style={{ marginTop: 30 }}>[Nom Prénom] · Encadrant : [Encadrant] · [date de soutenance]</p></In>
      </div>
      <In i={2} style={{ position: 'relative' }}>
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 80, repeat: Infinity, ease: 'linear' }}
          style={{ position: 'absolute', inset: -40, borderRadius: '50%', border: '1px dashed rgba(169,150,255,.25)' }} />
        <GraphView G={G} bits={bits} w={640} h={600} r={34} />
        <div style={{ textAlign: 'center', marginTop: 10 }} className="txt">
          coupe = <b className="hl" style={{ fontSize: 40 }}>{c}</b> / 9 arêtes {c === 7 && <span className="chip a" style={{ marginLeft: 10 }}>maximum ✓</span>}
        </div>
      </In>
    </div>
  )
}

/* ============================== 2. PLAN ============================== */
const PARTS = [
  ['Le problème', 'Max-Cut et l’explosion combinatoire', []],
  ['La méthode', 'Hamiltonien, circuit, boucle hybride', ['T1']],
  ['Le protocole', 'Optimiseurs, graphes, code', ['T2']],
  ['Les résultats', 'Profondeur, optimiseurs, paysage, comparaison', ['T2', 'T3', 'T4']],
  ['Le bilan', 'Limites, conclusion, questions', []],
]
export function Plan() {
  return (
    <>
      <Head eyebrow="Plan" title="Cinq étapes, quatre tâches" />
      <div className="row fill center" style={{ gap: 24, marginTop: 30 }}>
        {PARTS.map(([t, d, tags], i) => (
          <motion.div key={t} className="card grow" style={{ height: 460, display: 'flex', flexDirection: 'column', gap: 18 }}
            initial={{ opacity: 0, y: 60, rotateX: 30 }} animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ delay: 0.2 + i * 0.12, duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
            whileHover={{ y: -12, borderColor: 'rgba(169,150,255,.6)' }}>
            <div className="big grad" style={{ fontSize: 96 }}>0{i + 1}</div>
            <h3 className="h3">{t}</h3>
            <p className="txt">{d}</p>
            <div style={{ flex: 1 }} />
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>{tags.map((x) => <span key={x} className="chip a">{x}</span>)}</div>
          </motion.div>
        ))}
      </div>
      <In i={6}><p className="small" style={{ marginTop: 26 }}>T1 hamiltonien · T2 profondeur p et optimiseurs · T3 exact et glouton · T4 paysage p = 1</p></In>
    </>
  )
}

/* ============================== 3. MAX-CUT JOUABLE ============================== */
export function MaxCut() {
  const [name, setName] = useState('carré')
  const G = GRAPHS[name]
  const [bits, setBits] = useState(() => new Array(G.n).fill(0))
  const [best, setBest] = useState(null)
  const [mode, setMode] = useState(null)
  const [hi, setHi] = useState(-1)
  const timer = useRef(null)
  const stop = () => { clearInterval(timer.current); setMode(null); setHi(-1) }
  useEffect(() => { stop(); setBits(new Array(G.n).fill(0)); setBest(null) }, [name])
  useEffect(() => () => clearInterval(timer.current), [])

  const toggle = (i) => { if (mode) return; setBits((b) => b.map((v, k) => (k === i ? 1 - v : v))) }
  const brute = () => {
    stop(); setMode('brute')
    let k = 0, b = { c: -1, k: 0 }
    const perTick = Math.max(1, Math.ceil(G.N / 120))
    timer.current = setInterval(() => {
      for (let t = 0; t < perTick && k < G.N; t++, k++) if (G.C[k] > b.c) b = { c: G.C[k], k }
      setBits(bitsOf(Math.min(k, G.N - 1), G.n)); setBest({ ...b, tested: k })
      if (k >= G.N) { clearInterval(timer.current); setMode(null); setBits(bitsOf(b.k, G.n)) }
    }, 25)
  }
  const greedy = () => {
    stop(); setMode('glouton'); setBest(null)
    const steps = greedySteps(G)
    let s = 0
    setBits(new Array(G.n).fill(null))
    timer.current = setInterval(() => {
      setBits(steps[s]); setHi(s); s++
      if (s >= steps.length) { clearInterval(timer.current); setTimeout(() => { setMode(null); setHi(-1) }, 600) }
    }, 650)
  }
  const c = bits.includes(null) ? cutOf(G, bits.map((v) => v ?? -1)) : cutOf(G, bits)
  return (
    <>
      <Head eyebrow="01 · Le problème" title="Max-Cut : couper un graphe en deux" />
      <div className="row fill" style={{ gap: 60, marginTop: 20 }}>
        <div className="col" style={{ width: 720, alignItems: 'center' }}>
          <Seg options={['carré', 'prisme', 'er_n8', '3reg_n10']} value={name} onChange={setName} />
          <GraphView G={G} bits={bits.map((v) => (v === null ? null : v))} onToggle={toggle} w={680} h={600} r={G.n > 8 ? 26 : 32} highlight={hi} />
          <p className="small">Cliquez sur un sommet pour changer son groupe.</p>
        </div>
        <div className="col grow" style={{ gap: 26, justifyContent: 'center' }}>
          <p className="lead">Deux groupes de sommets. Une arête est <b className="hl">coupée</b> si ses extrémités sont dans des groupes différents. On cherche la partition qui coupe <b style={{ color: '#fff' }}>le plus d’arêtes</b>.</p>
          <div className="row" style={{ gap: 40 }}>
            <div className="stat"><span className="k">coupe actuelle</span><span className="v hl" style={{ fontSize: 96 }}>{c}</span></div>
            <div className="stat"><span className="k">arêtes</span><span className="v" style={{ fontSize: 96 }}>{G.m}</span></div>
            {best && <div className="stat"><span className="k">meilleure vue</span><span className="v vi" style={{ fontSize: 96 }}>{best.c}</span></div>}
          </div>
          {best && <p className="txt">Force brute : <b className="mono">{best.tested}</b> / {G.N} partitions testées</p>}
          {mode === 'glouton' && <p className="txt">Glouton : chaque sommet va du côté qui coupe le plus d’arêtes déjà placées.</p>}
          <div className="row" style={{ gap: 14 }}>
            <button className="btn amber" onClick={brute} disabled={!!mode}>{`▶ Force brute (2${String(G.n).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')})`}</button>
            <button className="btn" onClick={greedy} disabled={!!mode}>▶ Glouton</button>
            <button className="btn" onClick={() => { stop(); setBits(new Array(G.n).fill(0)); setBest(null) }}>↺</button>
          </div>
          <div className="card" style={{ padding: '22px 28px' }}>
            <p className="txt">C(z) = nombre d’arêtes coupées par la partition z ∈ {'{'}0, 1{'}'}<sup>n</sup> · <b className="vi">C_max</b> = la vraie réponse</p>
          </div>
        </div>
      </div>
    </>
  )
}

/* ============================== 4. EXPLOSION 2^n ============================== */
function human(n) {
  const sec = Math.pow(2, n) / 1e9
  if (sec < 1e-3) return 'instantané'
  if (sec < 60) return `${fmt(sec, sec < 1 ? 3 : 1)} s`
  if (sec < 3600 * 24) return `${fmt(sec / 3600, 1)} h`
  const years = sec / 3.156e7
  if (years < 1e4) return `${fmt(years, 0)} ans`
  const exp = Math.floor(Math.log10(years))
  return `${fmt(years / Math.pow(10, exp), 1)} × 10^${exp} ans`
}
function bigNum(n) {
  if (n <= 40) return (2 ** n).toLocaleString('fr-FR')
  const e = n * Math.log10(2), x = Math.floor(e)
  return `${fmt(Math.pow(10, e - x), 2)} × 10^${x}`
}
export function Explosion({ step }) {
  const [n, setN] = useState(10)
  const pct = (n - 4) / 96
  return (
    <>
      <Head eyebrow="01 · Le problème" title="Pourquoi c’est difficile : 2ⁿ partitions" />
      <div className="col fill" style={{ justifyContent: 'center', gap: 40 }}>
        <div className="row center" style={{ gap: 60 }}>
          <div className="col" style={{ width: 520 }}>
            <Slider label="nombre de sommets n" value={n} min={4} max={100} step={1} onChange={setN} display={(v) => v} />
            <div className="row" style={{ gap: 10 }}>
              {[[6, 'petit'], [10, 'ce projet'], [50, ''], [100, '']].map(([v, l]) => (
                <button key={v} className={'btn' + (n === v ? ' on' : '')} onClick={() => setN(v)}>n = {v}{l && <span className="small"> · {l}</span>}</button>
              ))}
            </div>
          </div>
          <div className="col grow">
            <span className="small" style={{ letterSpacing: 3, textTransform: 'uppercase' }}>partitions à tester</span>
            <motion.div key={n > 40} className="big grad" style={{ fontSize: n > 40 ? 120 : 140 }} initial={{ scale: 0.9 }} animate={{ scale: 1 }}>{bigNum(n)}</motion.div>
            <span className="lead">à un milliard par seconde : <b className="hl">{human(n)}</b></span>
          </div>
        </div>
        <div style={{ height: 22, borderRadius: 12, background: 'rgba(255,255,255,.06)', overflow: 'hidden' }}>
          <motion.div animate={{ width: `${Math.max(2, pct * 100)}%` }} style={{ height: '100%', background: 'linear-gradient(90deg, #34D3B4, #7C5CFF, #FF7A6B)' }} />
        </div>
        <R s={1} step={step}>
          <div className="card v" style={{ padding: '30px 36px' }}>
            <p className="lead" style={{ color: '#fff' }}><b>Max-Cut est NP-difficile</b> : aucun algorithme exact rapide n’est connu.</p>
            <p className="txt" style={{ marginTop: 8 }}>On utilise des heuristiques : le glouton, Goemans–Williamson (au moins 87,8 % de l’optimum, garanti)… et QAOA, une approche quantique variationnelle.</p>
          </div>
        </R>
      </div>
    </>
  )
}
