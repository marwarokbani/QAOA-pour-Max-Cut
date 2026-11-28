import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { GraphView, In, R, Head, Seg, Counter, LineChart, Heatmap, ColorBar } from '../components/ui.jsx'
import { DATA, GRAPHS, TEST, OPT_COLORS, landscape } from '../lib/data.js'
import { greedySteps, bitsOf, cutOf, evaluate, nelderMead, bestPath, fmt, PI } from '../lib/quantum.js'

const C = DATA.comparaison
const O = DATA.optimiseurs
const METHODS = ['COBYLA', 'Nelder-Mead', 'L-BFGS-B', 'SPSA']

/* ============================== 13. RÉFÉRENCES CLASSIQUES ============================== */
export function Classique({ step }) {
  const [sel, setSel] = useState('er_n10')
  const [show, setShow] = useState('glouton')
  const G = GRAPHS[sel]
  const greedyBits = useMemo(() => greedySteps(G).at(-1), [G])
  const optBits = useMemo(() => { let k = 0; for (let i = 0; i < G.N; i++) if (G.C[i] === G.cmax) { k = i; break } return bitsOf(k, G.n) }, [G])
  const bits = show === 'glouton' ? greedyBits : optBits
  const ok = TEST.filter((k) => C[k].glouton === C[k].c_max).length
  return (
    <>
      <Head eyebrow="04 · Résultats · références classiques" title={`Le glouton est optimal sur ${ok} graphes sur 13`} />
      <div className="row fill" style={{ gap: 40, marginTop: 22 }}>
        <div className="grow">
          <table className="t">
            <thead><tr><th>graphe</th><th className="c">n</th><th className="c">|E|</th><th className="c">C_max</th><th className="c">glouton</th><th style={{ width: 300 }}>glouton / C_max</th></tr></thead>
            <tbody>
              {TEST.map((k, i) => {
                const d = C[k], r = d.glouton / d.c_max, bad = r < 1
                return (
                  <motion.tr key={k} className={bad ? 'hot' : ''} onMouseEnter={() => setSel(k)} onClick={() => setSel(k)}
                    style={{ cursor: 'pointer', outline: sel === k ? '2px solid #A996FF' : 'none' }}
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}>
                    <td className="mono">{k}</td><td className="c">{d.n}</td><td className="c">{d.m}</td><td className="c"><b>{d.c_max}</b></td>
                    <td className="c" style={{ color: bad ? '#FFB547' : '#34D3B4', fontWeight: 700 }}>{d.glouton}</td>
                    <td><div className="row center" style={{ gap: 12 }}><div style={{ flex: 1, height: 12, borderRadius: 6, background: 'rgba(255,255,255,.06)' }}>
                      <motion.div className="mini-bar" style={{ background: bad ? '#FFB547' : '#34D3B4' }} initial={{ width: 0 }} animate={{ width: `${(r - 0.8) / 0.2 * 100}%` }} transition={{ delay: 0.3 + 0.03 * i, duration: 0.8 }} /></div>
                      <span className="mono" style={{ width: 70 }}>{fmt(r, 3)}</span></div></td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
          <p className="small" style={{ marginTop: 8 }}>Barres : échelle de 0,8 à 1. Survolez une ligne pour voir le graphe.</p>
        </div>
        <div className="col" style={{ width: 560, alignItems: 'center', gap: 12 }}>
          <Seg options={[['glouton', 'partition gloutonne'], ['opt', 'partition optimale']]} value={show} onChange={setShow} />
          <GraphView G={G} bits={bits} w={520} h={480} r={G.n > 8 ? 22 : 26} />
          <div className="txt"><span className="mono vi">{sel}</span> · coupe = <b className="hl" style={{ fontSize: 34 }}>{cutOf(G, bits)}</b> / C_max = {G.cmax}</div>
          <R s={1} step={step}><div className="card a" style={{ padding: '16px 22px' }}><p className="txt" style={{ color: '#fff' }}>3 graphes où le glouton échoue : <b>er_n8, 3reg_n10, er_n10</b>. QAOA fera-t-il mieux ?</p></div></R>
        </div>
      </div>
    </>
  )
}

/* ============================== 14. VALIDATION ============================== */
export function Validation() {
  const cards = [
    ['Prisme · p = 1', 0.848, 3, 'ratio identique au guide : ⟨C⟩ = 5,94 pour C_max = 7', 'v'],
    ['3reg_n6 · p = 1', 0.6925, 4, 'borne de Farhi et al. (2014) : ≥ 0,6924 pour un graphe 3-régulier', ''],
    ['qiskit-algorithms', 0.0001, 4, 'écart avec la classe QAOA officielle à p = 1 (0,8485 / 0,8486)', ''],
    ['numpy pur', 1e-8, 0, 'écart avec une simulation indépendante, p = 1, 2, 3', 'a'],
  ]
  return (
    <>
      <Head eyebrow="04 · Résultats · validation du code" title="Le code retrouve les valeurs de référence" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 26, marginTop: 34 }}>
        {cards.map(([t, v, d, txt, cl], i) => (
          <In key={t} i={i}>
            <div className={'card ' + cl} style={{ padding: '34px 40px', minHeight: 250 }}>
              <span className="chip">{t}</span>
              <div className="big" style={{ marginTop: 18, fontSize: 104 }}>{v === 1e-8 ? <>10<sup style={{ fontSize: 56 }}>−8</sup></> : <Counter value={v} decimals={d} />}</div>
              <p className="txt" style={{ marginTop: 10 }}>{txt}</p>
            </div>
          </In>
        ))}
      </div>
      <In i={5}><p className="small" style={{ marginTop: 24 }}>NumPyMinimumEigensolver : E_min = |E| − 2·C_max exactement (prisme : −5 ; 3reg_n6 : −9). Angles nuls ⇒ F = 0. Portes : p·|E| RZZ et p·n RX.</p></In>
    </>
  )
}

/* ============================== 15. EFFET DE LA PROFONDEUR ============================== */
export function Profondeur({ step }) {
  const ymin = 0.6, ymax = 1.0, H = 520, W = 1060
  const X = (i) => 70 + i * ((W - 100) / (TEST.length - 1))
  const Y = (r) => 10 + (1 - (r - ymin) / (ymax - ymin)) * (H - 40)
  const colors = ['#5AB8FF', '#A996FF', '#FFB547']
  const avg = [1, 2, 3].map((p) => TEST.reduce((a, k) => a + C[k].qaoa[p].ratio, 0) / TEST.length)
  const pShow = Math.max(1, step)
  const disp = O['3reg_n6'].p
  return (
    <>
      <Head eyebrow="04 · Résultats · effet de la profondeur p · tâche T2" title="Plus de couches, une meilleure coupe" />
      <div className="row fill" style={{ gap: 40, marginTop: 20 }}>
        <div className="col" style={{ width: W }}>
          <svg width={W} height={H + 80}>
            {[0.6, 0.7, 0.8, 0.9, 1].map((t) => <g key={t}><line x1="60" x2={W} y1={Y(t)} y2={Y(t)} stroke="rgba(255,255,255,.08)" /><text x="50" y={Y(t) + 6} textAnchor="end" fontSize="18" fill="#6B7392">{fmt(t, 1)}</text></g>)}
            {TEST.map((k, i) => {
              const r = [1, 2, 3].map((p) => C[k].qaoa[p].ratio)
              return (
                <g key={k}>
                  <motion.line x1={X(i)} x2={X(i)} y1={Y(r[0])} animate={{ y2: Y(r[pShow - 1]) }} stroke="rgba(255,255,255,.25)" strokeWidth="3" />
                  {r.map((v, p) => (
                    <motion.circle key={p} cx={X(i)} r={p === 2 ? 11 : 9} fill={colors[p]}
                      initial={{ cy: Y(r[0]), opacity: 0 }} animate={{ cy: Y(v), opacity: p < pShow ? 1 : 0 }} transition={{ duration: 0.7, delay: 0.02 * i }} />
                  ))}
                  <text x={X(i)} y={H + 20} textAnchor="end" fontSize="16" fill="#9AA3BF" transform={`rotate(-40 ${X(i)} ${H + 20})`} fontFamily="JetBrains Mono">{k}</text>
                </g>
              )
            })}
          </svg>
          <div className="row" style={{ gap: 24, marginTop: -6 }}>
            {[1, 2, 3].map((p) => <span key={p} className="txt" style={{ opacity: p <= pShow ? 1 : 0.3 }}><b style={{ color: colors[p - 1] }}>●</b> p = {p} · moyenne <b>{fmt(avg[p - 1], 3)}</b></span>)}
          </div>
        </div>
        <div className="col grow" style={{ gap: 16 }}>
          <div className="card" style={{ padding: '20px 24px' }}>
            <p className="small" style={{ marginBottom: 8 }}>3reg_n6 · COBYLA · ratio des 10 départs</p>
            <svg width="480" height="240">
              {[1, 2, 3].map((p, i) => (
                <g key={p}>
                  <text x="0" y={50 + i * 75} fontSize="20" fill="#9AA3BF">p = {p}</text>
                  <line x1="70" x2="470" y1={44 + i * 75} y2={44 + i * 75} stroke="rgba(255,255,255,.1)" />
                  {disp[p].COBYLA.ratios.map((r, j) => (
                    <motion.circle key={j} cy={44 + i * 75} r="9" fill={colors[i]} fillOpacity=".65"
                      initial={{ cx: 70 }} animate={{ cx: 70 + ((r - 0.5) / 0.5) * 400 }} transition={{ delay: 0.3 + j * 0.05, duration: 0.8 }} />
                  ))}
                </g>
              ))}
              <text x="70" y="235" fontSize="16" fill="#6B7392">0,5</text><text x="470" y="235" fontSize="16" fill="#6B7392" textAnchor="end">1,0</text>
            </svg>
          </div>
          <R s={2} step={step}><div className="card v" style={{ padding: '18px 24px' }}><b>Le meilleur ratio monte</b><p className="small">moyenne sur 13 graphes : {fmt(avg[0], 3)} → {fmt(avg[1], 3)} → {fmt(avg[2], 3)}</p></div></R>
          <R s={3} step={step}><div className="card a" style={{ padding: '18px 24px' }}><b>Mais les départs se dispersent</b><p className="small">dès p = 2 : des minima locaux. D’où plusieurs départs et le démarrage à chaud.</p></div></R>
        </div>
      </div>
    </>
  )
}

/* ============================== 16. RÉSULTATS DES OPTIMISEURS ============================== */
export function OptimRes() {
  const [g, setG] = useState('3reg_n6')
  const [p, setP] = useState(3)
  const d = O[g].p[p]
  const maxN = Math.max(...METHODS.map((m) => d[m].nfev_moyen))
  return (
    <>
      <Head eyebrow="04 · Résultats · comparaison des optimiseurs · tâche T2" title="Qualité et coût de chaque optimiseur" />
      <div className="row center" style={{ gap: 20, marginTop: 18 }}>
        <Seg options={['3reg_n6', 'er_n8']} value={g} onChange={setG} />
        <Seg options={[[1, 'p = 1'], [2, 'p = 2'], [3, 'p = 3']]} value={p} onChange={setP} />
        <span className="small">10 départs identiques pour les 4 optimiseurs</span>
      </div>
      <div className="row fill" style={{ gap: 36, marginTop: 18 }}>
        <div className="card" style={{ padding: '18px 10px 6px' }}>
          <p className="small" style={{ paddingLeft: 20 }}>Convergence du meilleur départ</p>
          <LineChart key={g + p} animKey={g + p} w={900} h={520} xLog yMin={0.5} yMax={1} yTicks={[0.5, 0.6, 0.7, 0.8, 0.9, 1]}
            xLabel="nombre d’évaluations de F (échelle log)" yLabel="meilleur ratio"
            series={METHODS.map((m) => ({ name: m, color: OPT_COLORS[m], points: d[m].convergence }))} />
        </div>
        <div className="col grow" style={{ gap: 14 }}>
          {METHODS.map((m, i) => {
            const v = d[m]
            const best = Math.max(...METHODS.map((x) => d[x].ratio_max))
            return (
              <motion.div key={m + g + p} className="card" style={{ padding: '16px 22px', borderLeft: `5px solid ${OPT_COLORS[m]}` }}
                initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i }}>
                <div className="row between center"><b style={{ fontSize: 26, color: OPT_COLORS[m] }}>{m}</b>
                  {v.ratio_max >= best - 1e-4 && <span className="chip a">meilleur ratio</span>}</div>
                <div className="row" style={{ gap: 26, marginTop: 6 }}>
                  <div className="stat"><span className="k">meilleur</span><span className="v" style={{ fontSize: 34 }}>{fmt(v.ratio_max, 3)}</span></div>
                  <div className="stat"><span className="k">moyen</span><span className="v" style={{ fontSize: 34 }}>{fmt(v.ratio_moyen, 3)}</span></div>
                  <div className="stat grow"><span className="k">évaluations</span>
                    <div className="row center" style={{ gap: 10 }}><div style={{ flex: 1, height: 12, background: 'rgba(255,255,255,.06)', borderRadius: 6 }}>
                      <motion.div style={{ height: 12, borderRadius: 6, background: OPT_COLORS[m] }} initial={{ width: 0 }} animate={{ width: `${(v.nfev_moyen / maxN) * 100}%` }} transition={{ duration: 0.8 }} /></div>
                      <span className="mono" style={{ fontSize: 22 }}>{Math.round(v.nfev_moyen)}</span></div></div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </>
  )
}

/* ============================== 17. PAYSAGE p = 1 ============================== */
export function Paysage({ step }) {
  const [name, setName] = useState('prisme')
  const G = GRAPHS[name]
  const grid = useMemo(() => landscape(G), [G])
  const W = 1000, H = 500
  const [hover, setHover] = useState(null)
  const [runs, setRuns] = useState([])
  const [t, setT] = useState(0)
  const raf = useRef(null)
  useEffect(() => { setRuns([]) }, [name])
  const peaks = useMemo(() => {
    const { R, nx, ny, max } = grid, out = []
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const v = R[j * nx + i]
      if (v < max - 0.01) continue
      let top = true
      for (let a = -2; a <= 2 && top; a++) for (let b = -2; b <= 2; b++) {
        const ii = (i + a + nx) % nx, jj = Math.min(ny - 1, Math.max(0, j + b))
        if ((a || b) && R[jj * nx + ii] > v) { top = false; break }
      }
      if (top) out.push([((i + 0.5) / nx) * PI, ((j + 0.5) / ny) * PI / 2])
    }
    return out
  }, [grid])
  const px = (g) => (g / PI) * W, py = (b) => H - (b / (PI / 2)) * H
  const pick = ([g, b]) => {
    const ev = nelderMead((x) => evaluate(G, x).F, [g, b], { maxEval: 120, step: 0.2 })
    const path = bestPath(ev).map((e) => e.x)
    setRuns((r) => [...r.slice(-3), { path, n: ev.length, r: (G.m - Math.min(...ev.map((e) => e.f))) / 2 / G.cmax }])
    cancelAnimationFrame(raf.current)
    const t0 = performance.now()
    const f = (now) => { const u = Math.min(1, (now - t0) / 1500); setT(u); if (u < 1) raf.current = requestAnimationFrame(f) }
    raf.current = requestAnimationFrame(f)
  }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const hv = hover ? evaluate(G, hover).ratio : null
  const rand = G.m / 2 / G.cmax
  return (
    <>
      <Head eyebrow="04 · Résultats · paysage de coût p = 1 · tâche T4" title="Le paysage F(γ, β), calculé en direct" />
      <div className="row fill" style={{ gap: 34, marginTop: 18 }}>
        <div className="col" style={{ gap: 12 }}>
          <div className="row center between">
            <Seg options={['prisme', 'cycle_n6', '3reg_n6', 'er_n8']} value={name} onChange={setName} />
            <span className="small">{hover ? <>γ = {fmt(hover[0], 2)} · β = {fmt(hover[1], 2)} · <b className="hl">r = {fmt(hv, 3)}</b></> : 'Cliquez pour lancer Nelder-Mead'}</span>
          </div>
          <div className="row" style={{ gap: 16 }}>
            <div style={{ position: 'relative' }}>
              <Heatmap grid={grid} w={W} h={H} onPick={pick} onHover={setHover}>
                {step >= 1 && peaks.map(([g, b], i) => <circle key={i} cx={px(g)} cy={py(b)} r="14" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="4 4" />)}
                {runs.map((run, k) => {
                  const last = k === runs.length - 1
                  const m = last ? Math.max(1, Math.round(run.path.length * t)) : run.path.length
                  const pts = run.path.slice(0, m)
                  const end = pts[pts.length - 1]
                  return (
                    <g key={k} opacity={last ? 1 : 0.55}>
                      <path d={pts.map((x, i) => `${i ? 'L' : 'M'}${px(x[0])} ${py(x[1])}`).join(' ')} fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round" opacity=".5" />
                      <path d={pts.map((x, i) => `${i ? 'L' : 'M'}${px(x[0])} ${py(x[1])}`).join(' ')} fill="none" stroke="#0A0E1C" strokeWidth="3" strokeLinejoin="round" />
                      <circle cx={px(run.path[0][0])} cy={py(run.path[0][1])} r="9" fill="#fff" stroke="#0A0E1C" strokeWidth="3" />
                      {(!last || t >= 1) && <text x={px(end[0])} y={py(end[1]) + 10} textAnchor="middle" fontSize="30" fill="#FFB547" stroke="#0A0E1C" strokeWidth="1">★</text>}
                    </g>
                  )
                })}
              </Heatmap>
              <div className="row between small" style={{ marginTop: 6 }}><span>γ = 0</span><span>π/2</span><span>π</span></div>
            </div>
            <ColorBar min={grid.min} max={grid.max} h={H} />
          </div>
          <span className="small">β de 0 (bas) à π/2 (haut). {runs.length > 0 && <>Dernière optimisation : <b className="hl">r = {fmt(runs.at(-1).r, 3)}</b> en {runs.at(-1).n} évaluations.</>}</span>
        </div>
        <div className="col grow" style={{ gap: 14 }}>
          <div className="card"><div className="row between"><div className="stat"><span className="k">max</span><span className="v vi">{fmt(grid.max, 3)}</span></div><div className="stat"><span className="k">hasard</span><span className="v">{fmt(rand, 3)}</span></div><div className="stat"><span className="k">min</span><span className="v" style={{ color: '#9AA3BF' }}>{fmt(grid.min, 3)}</span></div></div></div>
          <R s={1} step={step}><div className="card v" style={{ padding: '18px 24px' }}><b>{peaks.length} sommets de même hauteur</b><p className="small">symétrie (γ, β) ↔ (π − γ, π/2 − β) : des angles différents, la même qualité.</p></div></R>
          <R s={2} step={step}><div className="card" style={{ padding: '18px 24px' }}><b>Lisse, mais pas toujours sans piège</b><p className="small">plateaux où le gradient est nul (β = 0 : r = {fmt(rand, 3)}) ; sur er_n8, des sommets secondaires (r ≈ 0,72) arrêtent déjà des départs.</p></div></R>
          <R s={3} step={step}><div className="card a" style={{ padding: '18px 24px' }}><b>À p = 2, 3</b><p className="small">4 ou 6 dimensions : impossible à dessiner, et des minima locaux apparaissent.</p></div></R>
        </div>
      </div>
    </>
  )
}

/* ============================== 18. COMPARAISON FINALE ============================== */
export function Final({ step }) {
  const qOk = TEST.filter((k) => C[k].qaoa[3].coupe_chaine === C[k].c_max).length
  const gOk = TEST.filter((k) => C[k].glouton === C[k].c_max).length
  return (
    <>
      <Head eyebrow="04 · Résultats · exact, glouton et QAOA · tâche T3" title="QAOA face aux méthodes classiques" />
      <div className="row fill" style={{ gap: 34, marginTop: 18 }}>
        <div className="grow">
          <table className="t" style={{ fontSize: 21 }}>
            <thead><tr><th>graphe</th><th className="c">C_max</th><th className="c">glouton</th><th>ratio QAOA p = 1 → 3</th><th className="c">P(opt) p=3</th><th className="c">chaîne p=3</th></tr></thead>
            <tbody>
              {TEST.map((k, i) => {
                const d = C[k], q = d.qaoa, hot = d.glouton < d.c_max
                return (
                  <motion.tr key={k} className={hot ? 'hot' : ''} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.03 * i }}>
                    <td className="mono">{k}</td><td className="c"><b>{d.c_max}</b></td>
                    <td className="c" style={{ color: hot ? '#FFB547' : '#9AA3BF' }}>{d.glouton}</td>
                    <td><div className="row center" style={{ gap: 6 }}>{[1, 2, 3].map((p) => (
                      <div key={p} style={{ width: 92 }}><div style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,.07)' }}>
                        <motion.div style={{ height: 8, borderRadius: 4, background: ['#5AB8FF', '#A996FF', '#FFB547'][p - 1] }} initial={{ width: 0 }} animate={{ width: `${((q[p].ratio - 0.5) / 0.5) * 100}%` }} transition={{ delay: 0.2 + 0.03 * i + 0.1 * p }} /></div>
                        <span className="mono" style={{ fontSize: 17 }}>{fmt(q[p].ratio, 3)}</span></div>))}</div></td>
                    <td className="c mono">{fmt(q[3].p_opt * 100, 1)} %</td>
                    <td className="c" style={{ color: q[3].coupe_chaine === d.c_max ? '#34D3B4' : '#FF7A6B', fontWeight: 700 }}>{q[3].coupe_chaine} {q[3].coupe_chaine === d.c_max ? '✓' : '✗'}</td>
                  </motion.tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="col" style={{ width: 430, gap: 16 }}>
          <In i={2}><div className="card"><div className="stat"><span className="k">glouton = C_max</span><span className="v" style={{ fontSize: 80 }}>{gOk}<span className="small"> / 13</span></span></div></div></In>
          <In i={3}><div className="card v glow"><div className="stat"><span className="k">chaîne QAOA p = 3 = C_max</span><span className="v vi" style={{ fontSize: 80 }}>{qOk}<span className="small"> / 13</span></span></div></div></In>
          <R s={1} step={step}><div className="card" style={{ padding: '18px 24px' }}><p className="txt">Le ratio mesure la coupe <b>moyenne</b> ; la chaîne la plus probable est la <b>réponse rendue</b>.</p></div></R>
          <R s={2} step={step}><div className="card a" style={{ padding: '18px 24px' }}><p className="txt">P(optimum) baisse quand n grandit : l’état se répartit sur 2ⁿ partitions.</p></div></R>
        </div>
      </div>
    </>
  )
}
