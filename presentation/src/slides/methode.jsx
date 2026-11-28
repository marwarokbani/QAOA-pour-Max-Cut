import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { GraphView, In, R, Head, Seg, Slider, Tex, ProbBars, useRaf } from '../components/ui.jsx'
import { GRAPHS, bestP1 } from '../lib/data.js'
import { cutOf, evaluate, nelderMead, label, fmt, PI } from '../lib/quantum.js'

/* ============================== 5. PIPELINE ============================== */
const STEPS = [
  ['Graphes de test', 'graphs.py', '13 graphes : cycles, 3-réguliers, Erdős–Rényi, de 6 à 10 sommets, graines fixées.', 'check_etape2', false],
  ['Réf. classiques', 'classical.py', 'Force brute sur les 2ⁿ partitions → C_max. Glouton en une passe.', 'check_etape3 · 4', false],
  ['Hamiltonien H_C', 'hamiltonian.py', 'H_C = Σ ZᵢZⱼ, un terme par arête (SparsePauliOp). Tâche T1.', 'check_etape5', true],
  ['Circuit QAOA', 'qaoa_circuit.py', 'H, puis p fois [RZZ(2γ) par arête, RX(2β) par qubit] : 2p paramètres.', 'check_etape6', true],
  ['Énergie F(γ, β)', 'qaoa_energy.py', 'État exact (Statevector), F = ⟨ψ|H_C|ψ⟩, ratio, P(optimum), chaîne la plus probable.', 'check_etape7 · prisme', true],
  ['Optimisation', 'qaoa_optimize.py', 'COBYLA, Nelder-Mead, L-BFGS-B (SciPy) et SPSA (qiskit-algorithms). Tâche T2.', 'check_qiskit_algorithms', false],
  ['Expériences', 'experiments.py · compare_all.py', '4 optimiseurs × p = 1, 2, 3 × 10 départs ; puis les 13 graphes. Tâche T3.', 'results/*.csv', false],
  ['Paysage p = 1', 'landscape.py', 'Grille 60 × 60 de F(γ, β) et chemin de COBYLA. Tâche T4.', 'figures/paysage_*.png', false],
]
const PX = [0, 430, 860, 1290], PY = [0, 300]
export function Pipeline({ step }) {
  const pos = STEPS.map((_, i) => [PX[i % 4], PY[Math.floor(i / 4)]])
  const cur = Math.max(0, step - 1)
  const d = STEPS[cur]
  return (
    <>
      <Head eyebrow="02 · La méthode" title="Le pipeline du projet en 8 étapes" />
      <div style={{ position: 'relative', width: 1680, height: 520, marginTop: 34 }}>
        <svg width="1680" height="520" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="flow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1680" y2="0"><stop offset="0" stopColor="#7C5CFF" /><stop offset="1" stopColor="#FFB547" /></linearGradient>
            <marker id="fh" orient="auto" markerWidth="8" markerHeight="8" refX="4" refY="4"><path d="M0 0 L8 4 L0 8 Z" fill="#FFB547" /></marker>
          </defs>
          {[0, 1, 2].map((i) => <line key={'a' + i} x1={PX[i] + 384} y1={95} x2={PX[i + 1] - 10} y2={95} stroke="url(#flow)" strokeWidth="4" strokeDasharray="8 8" markerEnd="url(#fh)" style={{ animation: 'dash 1s linear infinite' }} />)}
          {[0, 1, 2].map((i) => <line key={'b' + i} x1={PX[i] + 384} y1={395} x2={PX[i + 1] - 10} y2={395} stroke="url(#flow)" strokeWidth="4" strokeDasharray="8 8" markerEnd="url(#fh)" style={{ animation: 'dash 1s linear infinite' }} />)}
          <path d="M1480 194 C1480 250, 190 240, 190 290" fill="none" stroke="url(#flow)" strokeWidth="4" strokeDasharray="8 8" markerEnd="url(#fh)" style={{ animation: 'dash 1s linear infinite' }} />
          <path d="M620 300 C 700 240, 1040 240, 1100 196" fill="none" stroke="#FFB547" strokeWidth="3" strokeDasharray="3 7" opacity=".8" markerEnd="url(#fh)" />
          <text x="870" y="232" fill="#FFB547" fontSize="18" textAnchor="middle">boucle : nouveaux angles</text>
        </svg>
        <style>{'@keyframes dash { to { stroke-dashoffset: -20; } }'}</style>
        {STEPS.map(([t, f, , , q], i) => {
          const on = step === 0 || i <= cur
          const active = step > 0 && i === cur
          return (
            <motion.div key={i} className={'card' + (q ? ' v' : '')}
              style={{ position: 'absolute', left: pos[i][0], top: pos[i][1], width: 380, height: 190, padding: '24px 26px' }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: on ? 1 : 0.25, scale: active ? 1.06 : 1, boxShadow: active ? '0 0 0 2px #FFB547, 0 20px 60px -10px rgba(255,181,71,.45)' : '0 0 0 0 rgba(0,0,0,0)' }}
              transition={{ duration: 0.4, delay: step === 0 ? 0.1 * i : 0 }}>
              <div className="row between center"><span className="mono" style={{ color: q ? '#A996FF' : '#9AA3BF', fontSize: 20 }}>0{i + 1} · {q ? 'quantique' : 'classique'}</span></div>
              <h3 className="h3" style={{ fontSize: 30, marginTop: 10 }}>{t}</h3>
              <div className="mono small" style={{ marginTop: 6 }}>{f}</div>
            </motion.div>
          )
        })}
      </div>
      <div style={{ height: 150, marginTop: 30 }}>
        <AnimatePresence mode="wait">
          {step > 0 ? (
            <motion.div key={cur} className="card a row center" style={{ gap: 30, padding: '24px 32px' }}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="big" style={{ fontSize: 72, color: '#FFB547' }}>0{cur + 1}</div>
              <div className="col grow" style={{ gap: 6 }}><p className="lead" style={{ color: '#fff' }}>{d[2]}</p><p className="small">vérifié par <span className="mono vi">{d[3]}</span></p></div>
            </motion.div>
          ) : (
            <motion.p key="h" className="txt" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>En violet : les étapes quantiques, simulées avec Qiskit. Chaque étape est validée par un script de vérification avant de passer à la suivante. <span className="hl">→ pour parcourir les étapes.</span></motion.p>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}

/* ============================== 6. HAMILTONIEN ============================== */
export function Hamiltonien({ step }) {
  const G = GRAPHS['carré']
  const [bits, setBits] = useState([0, 0, 1, 1])
  const s = bits.map((b) => 1 - 2 * b)
  const terms = G.edges.map(([i, j]) => s[i] * s[j])
  const H = terms.reduce((a, b) => a + b, 0)
  const lines = [
    ['1', 'z_i \\in \\{0,1\\} \\;\\longmapsto\\; s_i = 1 - 2z_i \\in \\{+1,-1\\}', 'chaque bit devient un signe : la valeur propre de Z_i'],
    ['2', 's_i s_j = -1 \\iff (i,j)\\ \\text{coupée}', 'même groupe : +1 · groupes différents : −1'],
    ['3', 'C(z) = \\sum_{(i,j)\\in E} \\frac{1 - Z_i Z_j}{2}', 'on additionne l’indicateur « arête coupée »'],
    ['4', 'H_C = \\sum_{(i,j)\\in E} Z_i Z_j', 'on garde le seul terme qui dépend de z'],
  ]
  return (
    <>
      <Head eyebrow="02 · Formulation · tâche T1" title="De la coupe à un hamiltonien de coût" />
      <div className="row fill" style={{ gap: 50, marginTop: 26 }}>
        <div className="col grow" style={{ gap: 14 }}>
          {lines.map(([n, tex, txt], k) => (
            <R key={n} s={k + 1} step={step} x={-30} y={0}>
              <div className="card row center" style={{ gap: 26, padding: '18px 26px' }}>
                <div className="mid" style={{ fontSize: 40, color: '#A996FF', width: 40 }}>{n}</div>
                <div className="col" style={{ gap: 4 }}><div style={{ fontSize: 34 }}><Tex>{tex}</Tex></div><span className="small">{txt}</span></div>
              </div>
            </R>
          ))}
          <R s={5} step={step}>
            <div className="card a glow row center between" style={{ padding: '22px 30px' }}>
              <span style={{ fontSize: 40 }}><Tex>{'C = \\dfrac{|E| - \\langle H_C \\rangle}{2}'}</Tex></span>
              <span className="lead" style={{ color: '#fff', maxWidth: 520 }}><b>Minimiser l’énergie</b> ⟺ <b className="hl">maximiser la coupe</b></span>
            </div>
          </R>
        </div>
        <div className="col" style={{ width: 560, alignItems: 'center', gap: 10 }}>
          <span className="small">Carré · cliquez sur les sommets</span>
          <GraphView G={G} bits={bits} onToggle={(i) => setBits((b) => b.map((v, k) => (k === i ? 1 - v : v)))} w={420} h={360} r={30} />
          <table className="t" style={{ width: 520 }}>
            <thead><tr><th>arête</th><th className="c">sᵢ · sⱼ</th><th className="c">ZᵢZⱼ</th><th className="c">coupée ?</th></tr></thead>
            <tbody>
              {G.edges.map(([i, j], k) => (
                <tr key={k}><td className="mono">({i}, {j})</td><td className="c mono">{s[i] > 0 ? '+1' : '−1'} · {s[j] > 0 ? '+1' : '−1'}</td>
                  <td className="c mono" style={{ color: terms[k] < 0 ? '#FFB547' : '#9AA3BF', fontWeight: 700 }}>{terms[k] > 0 ? '+1' : '−1'}</td>
                  <td className="c">{terms[k] < 0 ? <span className="hl">oui</span> : <span className="small">non</span>}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="row" style={{ gap: 40, marginTop: 6 }}>
            <div className="stat"><span className="k">⟨H_C⟩</span><span className="v">{H > 0 ? '+' + H : H === 0 ? '0' : '−' + -H}</span></div>
            <div className="stat"><span className="k">C = (4 − H)/2</span><span className="v hl">{(4 - H) / 2}</span></div>
          </div>
        </div>
      </div>
    </>
  )
}

/* ============================== 7. CIRCUIT ============================== */
function packEdges(edges) {
  const cols = []
  for (const [i, j] of edges) {
    const lo = Math.min(i, j), hi = Math.max(i, j)
    let c = cols.find((col) => col.every(([a, b]) => hi < Math.min(a, b) || lo > Math.max(a, b)))
    if (!c) { c = []; cols.push(c) }
    c.push([i, j])
  }
  return cols
}
export function Circuit() {
  const [name, setName] = useState('carré')
  const [p, setP] = useState(1)
  const G = GRAPHS[name]
  const cols = packEdges(G.edges)
  const dy = G.n > 4 ? 66 : 86, y0 = 70
  const items = []
  let x = 120
  const blocks = []
  items.push({ t: 'H', x })
  blocks.push({ x0: 80, x1: 170, label: '① superposition', c: '#9AA3BF' })
  x += 120
  for (let l = 0; l < p; l++) {
    const xs = x - 30
    cols.forEach((col) => { items.push({ t: 'ZZ', x, col, l }); x += 110 })
    const xm = x - 30
    items.push({ t: 'RX', x: x + 10, l }); x += 150
    blocks.push({ x0: xs, x1: xm, label: `② coût γ${'₁₂₃'[l]}`, c: '#A996FF' })
    blocks.push({ x0: xm + 4, x1: x - 50, label: `③ mélange β${'₁₂₃'[l]}`, c: '#34D3B4' })
  }
  items.push({ t: 'M', x }); x += 90
  const W = x, Hh = y0 + dy * (G.n - 1) + 90
  const dur = 5
  return (
    <>
      <Head eyebrow="02 · Le circuit QAOA" title="Trois blocs, répétés p fois" />
      <div className="row center" style={{ gap: 24, marginTop: 18 }}>
        <Seg options={['carré', 'prisme']} value={name} onChange={setName} />
        <Seg options={[[1, 'p = 1'], [2, 'p = 2'], [3, 'p = 3']]} value={p} onChange={setP} />
        <div style={{ flex: 1 }} />
        <span className="chip">{G.n} qubits</span><span className="chip">{p * G.m} RZZ</span><span className="chip t">{p * G.n} RX</span><span className="chip a">{2 * p} paramètres</span>
      </div>
      <div className="card fill" style={{ marginTop: 20, padding: 20, display: 'grid', placeItems: 'center' }}>
        <svg width="1640" height={Math.min(560, Hh * Math.min(1, 1640 / W))} viewBox={`0 0 ${W} ${Hh}`} preserveAspectRatio="xMidYMid meet">
          {blocks.map((b, k) => (
            <g key={k}>
              <rect x={b.x0} y={18} width={b.x1 - b.x0} height={Hh - 40} rx="14" fill={b.c} opacity=".09" />
              <text x={(b.x0 + b.x1) / 2} y={Hh - 4} textAnchor="middle" fontSize="20" fill={b.c} fontWeight="600">{b.label}</text>
            </g>
          ))}
          {Array.from({ length: G.n }, (_, q) => (
            <g key={q}><line x1="60" x2={W - 30} y1={y0 + q * dy} y2={y0 + q * dy} stroke="rgba(255,255,255,.35)" strokeWidth="2" />
              <text x="14" y={y0 + q * dy + 8} fontSize="24" fill="#9AA3BF" fontFamily="JetBrains Mono">q{q}</text></g>
          ))}
          {items.map((it, k) => {
            const st = { '--d': `${(it.x / W) * dur}s`, '--dur': `${dur}s` }
            if (it.t === 'H' || it.t === 'RX' || it.t === 'M') return Array.from({ length: G.n }, (_, q) => {
              const y = y0 + q * dy, w = it.t === 'RX' ? 96 : 52
              return (
                <g key={k + '-' + q} className="gate-anim" style={st}>
                  <rect x={it.x - w / 2} y={y - 24} width={w} height="48" rx="9" fill={it.t === 'RX' ? '#0F3B36' : '#1B2141'} stroke={it.t === 'RX' ? '#34D3B4' : '#9AA3BF'} strokeWidth="2.5" />
                  {it.t === 'M'
                    ? <path d={`M${it.x - 16} ${y + 10} A16 16 0 0 1 ${it.x + 16} ${y + 10} M${it.x} ${y + 10} L${it.x + 11} ${y - 12}`} stroke="#EEF0F8" strokeWidth="2.5" fill="none" />
                    : <text x={it.x} y={y + 8} textAnchor="middle" fontSize="22" fill="#EEF0F8" fontFamily="JetBrains Mono">{it.t === 'H' ? 'H' : `RX(2β${'₁₂₃'[it.l]})`}</text>}
                </g>
              )
            })
            return it.col.map(([i, j], e) => {
              const lo = Math.min(i, j), hi = Math.max(i, j), ym = y0 + ((lo + hi) / 2) * dy
              return (
                <g key={k + 'z' + e} className="gate-anim" style={st}>
                  <line x1={it.x} x2={it.x} y1={y0 + lo * dy} y2={y0 + hi * dy} stroke="#A996FF" strokeWidth="3" />
                  <circle cx={it.x} cy={y0 + lo * dy} r="8" fill="#A996FF" /><circle cx={it.x} cy={y0 + hi * dy} r="8" fill="#A996FF" />
                  <rect x={it.x - 40} y={ym - 18} width="80" height="36" rx="8" fill="#2A1F66" stroke="#A996FF" strokeWidth="2" />
                  <text x={it.x} y={ym + 7} textAnchor="middle" fontSize="18" fill="#EEF0F8" fontFamily="JetBrains Mono">ZZ(2γ{'₁₂₃'[it.l]})</text>
                </g>
              )
            })
          })}
        </svg>
      </div>
      <div className="row" style={{ gap: 20, marginTop: 18 }}>
        <div className="card grow" style={{ padding: '18px 24px' }}><b>① H sur chaque qubit</b><p className="small">toutes les partitions équiprobables (1/2ⁿ)</p></div>
        <div className="card v grow" style={{ padding: '18px 24px' }}><b>② RZZ(2γ) par arête</b><p className="small">une phase selon la coupe : e^(−iγH_C)</p></div>
        <div className="card grow" style={{ padding: '18px 24px', borderColor: 'rgba(52,211,180,.4)' }}><b>③ RX(2β) par qubit</b><p className="small">interférences : phases → probabilités</p></div>
      </div>
    </>
  )
}

/* ============================== 8. QAOA EN DIRECT ============================== */
export function Live() {
  const [name, setName] = useState('carré')
  const G = GRAPHS[name]
  const [x, setX] = useState([0, 0])
  const anim = useRef(null)
  const best = useMemo(() => bestP1(G), [G])
  useEffect(() => { setX([0, 0]) }, [name])
  const r = evaluate(G, x, true)
  const goTo = (target) => {
    cancelAnimationFrame(anim.current)
    const from = x.slice(), t0 = performance.now(), D = 1600
    const f = (t) => {
      const u = Math.min(1, (t - t0) / D), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2
      setX([from[0] + e * (target[0] - from[0]), from[1] + e * (target[1] - from[1])])
      if (u < 1) anim.current = requestAnimationFrame(f)
    }
    anim.current = requestAnimationFrame(f)
  }
  useEffect(() => () => cancelAnimationFrame(anim.current), [])
  return (
    <>
      <Head eyebrow="02 · QAOA en direct · simulation exacte dans le navigateur" title="Les angles concentrent la probabilité" />
      <div className="row fill" style={{ gap: 46, marginTop: 24 }}>
        <div className="col" style={{ width: 480, gap: 26 }}>
          <Seg options={['carré', 'prisme']} value={name} onChange={setName} />
          <Slider label="γ (couche de coût)" value={x[0]} min={0} max={PI} onChange={(v) => setX([v, x[1]])} display={(v) => fmt(v, 2)} />
          <Slider label="β (couche de mélange)" value={x[1]} min={0} max={PI / 2} onChange={(v) => setX([x[0], v])} display={(v) => fmt(v, 2)} />
          <div className="row" style={{ gap: 12 }}>
            <button className="btn amber" onClick={() => goTo(best.x)}>✦ Angles optimaux</button>
            <button className="btn" onClick={() => goTo([0, 0])}>↺ (0, 0)</button>
          </div>
          <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22 }}>
            <div className="stat"><span className="k">coupe moyenne</span><span className="v">{fmt(r.mc, 2)}</span></div>
            <div className="stat"><span className="k">ratio r</span><span className="v vi">{fmt(r.ratio, 3)}</span></div>
            <div className="stat"><span className="k">P(optimum)</span><span className="v hl">{fmt(r.pOpt * 100, 1)} %</span></div>
            <div className="stat"><span className="k">plus probable</span><span className="v mono" style={{ fontSize: 34 }}>{label(r.best, G.n)}</span></div>
          </div>
        </div>
        <div className="col grow" style={{ justifyContent: 'flex-end', gap: 16 }}>
          <ProbBars G={G} probs={r.probs} h={520} yMax={name === 'carré' ? 0.3 : 0.12} />
          <p className="small">Probabilité de chaque partition (sommet 0 à gauche). <span className="vi">En violet : les coupes maximales.</span> Tirets : niveau uniforme du départ.</p>
        </div>
      </div>
    </>
  )
}

/* ============================== 9. BOUCLE HYBRIDE ============================== */
export function Boucle() {
  const [p, setP] = useState(1)
  const G = GRAPHS['prisme']
  const [seed, setSeed] = useState(3)
  const [k, setK] = useState(0)
  const [playing, setPlaying] = useState(false)
  const evals = useMemo(() => {
    let s = seed * 9301 + 49297
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
    const x0 = [...Array(p)].map(() => rnd() * PI).concat([...Array(p)].map(() => rnd() * PI / 2))
    return nelderMead((x) => evaluate(G, x).F, x0, { maxEval: 60 * p + 60 }).map((e) => ({ ...e, r: (G.m - e.f) / 2 / G.cmax }))
  }, [p, seed])
  useEffect(() => { setK(0); setPlaying(true) }, [evals])
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setK((v) => { if (v >= evals.length - 1) { setPlaying(false); return v } return v + 1 }), 70)
    return () => clearInterval(id)
  }, [playing, evals])
  const cur = evals[k]
  let bestR = 0
  const pts = evals.slice(0, k + 1).map((e, i) => { bestR = Math.max(bestR, e.r); return [i, e.r, bestR] })
  const W = 900, H = 440, X = (i) => 60 + (i / (evals.length - 1)) * (W - 80), Y = (r) => 20 + (1 - (r - 0.3) / 0.7) * (H - 60)
  return (
    <>
      <Head eyebrow="02 · La boucle hybride" title="L’optimiseur classique règle le circuit" />
      <div className="row fill" style={{ gap: 40, marginTop: 20 }}>
        <div className="col" style={{ width: 640, gap: 18 }}>
          <svg width="640" height="520" viewBox="0 0 640 520">
            <defs><marker id="ah" orient="auto" markerWidth="6" markerHeight="6" refX="3" refY="3"><path d="M0 0 L6 3 L0 6 Z" fill="#9AA3BF" /></marker></defs>
            <path id="loopTop" d="M180 120 C 320 20, 460 20, 500 150" fill="none" stroke="#9AA3BF" strokeWidth="3" markerEnd="url(#ah)" />
            <path id="loopBot" d="M460 380 C 330 500, 200 480, 150 380" fill="none" stroke="#9AA3BF" strokeWidth="3" markerEnd="url(#ah)" />
            <rect x="20" y="150" width="270" height="210" rx="22" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.2)" />
            <rect x="350" y="150" width="270" height="210" rx="22" fill="rgba(124,92,255,.18)" stroke="#A996FF" />
            <text x="155" y="200" textAnchor="middle" fill="#FFB547" fontSize="18" letterSpacing="2">CLASSIQUE</text>
            <text x="155" y="245" textAnchor="middle" fill="#EEF0F8" fontSize="30" fontWeight="700">Optimiseur</text>
            <text x="155" y="285" textAnchor="middle" fill="#9AA3BF" fontSize="20">Nelder-Mead</text>
            <text x="485" y="200" textAnchor="middle" fill="#A996FF" fontSize="18" letterSpacing="2">QUANTIQUE (SIMULÉ)</text>
            <text x="485" y="245" textAnchor="middle" fill="#EEF0F8" fontSize="30" fontWeight="700">Circuit QAOA</text>
            <text x="485" y="285" textAnchor="middle" fill="#9AA3BF" fontSize="20">p = {p} · 6 qubits</text>
            <text x="340" y="44" textAnchor="middle" fill="#EEF0F8" fontSize="22">① angles γ, β</text>
            <text x="310" y="505" textAnchor="middle" fill="#EEF0F8" fontSize="22">② énergie F(γ, β)</text>
            <motion.circle key={k} r="11" fill="#FFB547" initial={{ offsetDistance: '0%' }} animate={{ offsetDistance: '100%' }} transition={{ duration: 0.07 * 0.95, ease: 'linear' }}
              style={{ offsetPath: `path("M180 120 C 320 20, 460 20, 500 150 L 500 360 L 460 380 C 330 500, 200 480, 150 380 L 150 150")`, filter: 'drop-shadow(0 0 8px #FFB547)' }} />
          </svg>
          <div className="row" style={{ gap: 12 }}>
            <Seg options={[[1, 'p = 1'], [2, 'p = 2']]} value={p} onChange={setP} />
            <button className="btn amber" onClick={() => setSeed((s) => s + 1)}>▶ Nouveau départ</button>
            <button className="btn" onClick={() => setPlaying((v) => !v)}>{playing ? '❚❚' : '▶'}</button>
          </div>
        </div>
        <div className="col grow" style={{ gap: 14 }}>
          <div className="row" style={{ gap: 40 }}>
            <div className="stat"><span className="k">évaluation</span><span className="v mono">#{k + 1}</span></div>
            <div className="stat"><span className="k" style={{ textTransform: 'none', letterSpacing: 1 }}>énergie F(γ, β)</span><span className="v">{fmt(cur.f, 3)}</span></div>
            <div className="stat"><span className="k">meilleur ratio</span><span className="v hl">{fmt(bestR, 3)}</span></div>
          </div>
          <p className="mono small">angles = [{cur.x.map((v) => fmt(v, 2)).join(' ; ')}]</p>
          <svg width={W} height={H}>
            {[0.4, 0.6, 0.8, 1].map((t) => <g key={t}><line x1="60" x2={W - 20} y1={Y(t)} y2={Y(t)} stroke="rgba(255,255,255,.08)" /><text x="50" y={Y(t) + 6} fill="#6B7392" fontSize="18" textAnchor="end">{String(t).replace('.', ',')}</text></g>)}
            {pts.map(([i, r]) => <circle key={i} cx={X(i)} cy={Y(r)} r="4" fill="rgba(169,150,255,.55)" />)}
            <path d={pts.map(([i, , b], j) => `${j ? 'L' : 'M'}${X(i)} ${Y(b)}`).join(' ')} fill="none" stroke="#FFB547" strokeWidth="4" />
            <text x={W - 20} y={H - 6} textAnchor="end" fill="#9AA3BF" fontSize="18">nombre d’évaluations →</text>
          </svg>
          <p className="small">Points violets : ratio de chaque essai. Courbe orange : meilleur ratio obtenu jusqu’ici. Chaque évaluation = un circuit exécuté.</p>
        </div>
      </div>
    </>
  )
}
