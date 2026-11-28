import { useEffect, useMemo, useRef, useState } from 'react'
import { animate, motion } from 'framer-motion'
import katex from 'katex'
import { layout, PI } from '../lib/quantum.js'

/* Apparition liée aux étapes (→) : visible quand step >= s */
export function R({ s = 0, step = 0, children, y = 26, x = 0, delay = 0, className, style, as = 'div' }) {
  const M = motion[as]
  const on = step >= s
  return (
    <M className={className} style={style}
      initial={false}
      animate={{ opacity: on ? 1 : 0, y: on ? 0 : y, x: on ? 0 : x, filter: on ? 'blur(0px)' : 'blur(6px)' }}
      transition={{ duration: 0.5, delay: on ? delay : 0, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </M>
  )
}

/* Apparition automatique à l'arrivée sur la diapositive (en cascade avec i) */
export function In({ i = 0, children, className, style, y = 30 }) {
  return (
    <motion.div className={className} style={style}
      initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.15 + i * 0.1, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  )
}

export function Tex({ children, display = false, className }) {
  const html = useMemo(() => katex.renderToString(children, { displayMode: display, throwOnError: false }), [children, display])
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
}

export function Head({ eyebrow, title, amber }) {
  return (
    <In>
      <div className={'eyebrow' + (amber ? ' amber' : '')}>{eyebrow}</div>
      <h2 className="h2">{title}</h2>
    </In>
  )
}

export function Counter({ value, decimals = 0, duration = 1.2, format }) {
  const [v, setV] = useState(0)
  const prev = useRef(0)
  useEffect(() => {
    const c = animate(prev.current, value, { duration, ease: [0.2, 0.7, 0.2, 1], onUpdate: (x) => setV(x) })
    prev.current = value
    return () => c.stop()
  }, [value, duration])
  if (format) return <>{format(v)}</>
  return <>{v.toFixed(decimals).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}</>
}

export function Slider({ label, value, min, max, step = 0.001, onChange, display }) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="slider">
      <div className="top"><span>{label}</span><b>{display ? display(value) : value}</b></div>
      <input type="range" min={min} max={max} step={step} value={value} style={{ '--pct': pct + '%' }}
        onChange={(e) => onChange(+e.target.value)} />
    </div>
  )
}

export function Seg({ options, value, onChange }) {
  return (
    <div className="seg">
      {options.map((o) => {
        const [v, l] = Array.isArray(o) ? o : [o, o]
        return <button key={v} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>
      })}
    </div>
  )
}

export function useRaf(cb, on = true) {
  const ref = useRef(cb)
  ref.current = cb
  useEffect(() => {
    if (!on) return
    let id, t0 = performance.now()
    const f = (t) => { ref.current(t - t0); id = requestAnimationFrame(f) }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [on])
}

/* ---------------------------------------------------------------------------
   Graphe interactif : sommets cliquables, arêtes coupées en orange
--------------------------------------------------------------------------- */
export function GraphView({ G, bits, onToggle, w = 600, h = 520, r = 30, pos, highlight = -1, labels = true }) {
  const P = (pos || layout(G)).map(([x, y]) => [50 + x * (w - 100), 50 + y * (h - 100)])
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ overflow: 'visible' }}>
      <defs>
        <filter id="glowA" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {G.edges.map(([i, j], k) => {
        const cut = bits && bits[i] !== null && bits[j] !== null && bits[i] !== undefined && bits[j] !== undefined && bits[i] !== bits[j]
        return (
          <line key={k} x1={P[i][0]} y1={P[i][1]} x2={P[j][0]} y2={P[j][1]} strokeLinecap="round"
            style={{
              stroke: cut ? '#FFB547' : 'rgba(255,255,255,.2)', strokeWidth: cut ? 9 : 4,
              strokeDasharray: cut ? 'none' : '8 10', transition: 'stroke .35s, stroke-width .35s',
              filter: cut ? 'url(#glowA)' : 'none',
            }} />
        )
      })}
      {P.map(([x, y], i) => {
        const b = bits ? bits[i] : null
        const fill = b === 1 ? '#7C5CFF' : b === 0 ? '#EEF0F8' : '#2A3152'
        return (
          <g key={i} onClick={onToggle ? () => onToggle(i) : undefined} style={{ cursor: onToggle ? 'pointer' : 'default' }}>
            {i === highlight && <circle cx={x} cy={y} r={r + 12} fill="none" stroke="#FFB547" strokeWidth="3" style={{ animation: 'none' }} />}
            <circle cx={x} cy={y} r={r} style={{ fill, transition: 'fill .35s' }} stroke={b === null ? '#6B7392' : 'rgba(0,0,0,.3)'} strokeWidth="3" />
            {labels && <text x={x} y={y + 9} textAnchor="middle" fontSize="26" fontWeight="700" fontFamily="Inter Variable, sans-serif"
              style={{ fill: b === 1 ? '#fff' : b === 0 ? '#10162C' : '#9AA3BF', transition: 'fill .35s', pointerEvents: 'none' }}>{i}</text>}
          </g>
        )
      })}
    </svg>
  )
}

/* ---------------------------------------------------------------------------
   Barres de probabilité de chaque partition
--------------------------------------------------------------------------- */
export function ProbBars({ G, probs, h = 330, yMax, showLabels = true }) {
  const max = yMax ?? Math.max(...probs) * 1.1
  const uniform = 1 / G.N
  return (
    <div style={{ position: 'relative' }}>
      <div style={{ height: h, display: 'flex', alignItems: 'flex-end', gap: G.N > 32 ? 3 : 10, borderBottom: '2px solid rgba(255,255,255,.3)', position: 'relative' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: (uniform / max) * h, borderTop: '2px dashed rgba(255,181,71,.7)' }} />
        <div style={{ position: 'absolute', right: 0, bottom: (uniform / max) * h + 6, fontSize: 18, color: '#FFB547' }}>uniforme 1/{G.N}</div>
        {Array.from(probs).map((p, k) => {
          const opt = G.C[k] === G.cmax
          return <div key={k} title={`${k.toString(2).padStart(G.n, '0').split('').reverse().join('')} : ${(p * 100).toFixed(1)} %`}
            style={{ flex: 1, height: Math.min(h, (p / max) * h), background: opt ? 'linear-gradient(#A996FF, #7C5CFF)' : 'rgba(255,255,255,.22)', borderRadius: '5px 5px 0 0', transition: 'height .08s linear', boxShadow: opt ? '0 0 18px rgba(124,92,255,.6)' : 'none' }} />
        })}
      </div>
      {showLabels && G.N <= 16 && (
        <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
          {Array.from(probs).map((_, k) => (
            <div key={k} className="mono" style={{ flex: 1, textAlign: 'center', fontSize: 17, color: G.C[k] === G.cmax ? '#A996FF' : '#6B7392', fontWeight: G.C[k] === G.cmax ? 700 : 400 }}>
              {Array.from({ length: G.n }, (_, i) => (k >> i) & 1).join('')}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------------------
   Courbes (convergence, etc.) avec tracé animé
--------------------------------------------------------------------------- */
export function LineChart({ series, w = 900, h = 460, xLog = false, yMin = 0, yMax = 1, xMax, yTicks = [], xLabel, yLabel, animKey, progress = 1 }) {
  const L = 80, B = 70, T = 16, Rr = 20
  const xm = xMax ?? Math.max(...series.flatMap((s) => s.points.map((p) => p[0])))
  const X = (x) => L + (xLog ? Math.log10(x) / Math.log10(xm) : x / xm) * (w - L - Rr)
  const Y = (y) => T + (1 - (Math.max(yMin, Math.min(yMax, y)) - yMin) / (yMax - yMin)) * (h - T - B)
  const xTicks = xLog ? [1, 10, 100, 1000].filter((v) => v <= xm) : [0, xm / 4, xm / 2, (3 * xm) / 4, xm].map(Math.round)
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {yTicks.map((t) => (
        <g key={t}><line x1={L} x2={w - Rr} y1={Y(t)} y2={Y(t)} stroke="rgba(255,255,255,.08)" />
          <text x={L - 12} y={Y(t) + 6} textAnchor="end" fontSize="18" fill="#6B7392">{String(t).replace('.', ',')}</text></g>
      ))}
      {xTicks.map((t) => (
        <text key={t} x={X(t)} y={h - B + 26} textAnchor="middle" fontSize="18" fill="#6B7392">{t}</text>
      ))}
      <line x1={L} x2={L} y1={T} y2={h - B} stroke="rgba(255,255,255,.3)" />
      <line x1={L} x2={w - Rr} y1={h - B} y2={h - B} stroke="rgba(255,255,255,.3)" />
      {xLabel && <text x={(L + w) / 2} y={h - 4} textAnchor="middle" fontSize="19" fill="#9AA3BF">{xLabel}</text>}
      {yLabel && <text x={18} y={T + (h - B) / 2} textAnchor="middle" fontSize="19" fill="#9AA3BF" transform={`rotate(-90 18 ${T + (h - B) / 2})`}>{yLabel}</text>}
      {series.map((s, i) => {
        const pts = s.points.filter((p) => !xLog || p[0] >= 1)
        const d = pts.map((p, k) => `${k ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join(' ')
        return (
          <motion.path key={(animKey ?? '') + s.name} d={d} fill="none" stroke={s.color} strokeWidth={s.width ?? 4} strokeLinejoin="round" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: progress }} transition={{ duration: 1.8, delay: 0.15 * i, ease: 'easeInOut' }} />
        )
      })}
    </svg>
  )
}

/* ---------------------------------------------------------------------------
   Carte de chaleur du paysage p = 1 (calculée en direct)
--------------------------------------------------------------------------- */
const STOPS = [[0, [14, 16, 38]], [0.3, [58, 32, 122]], [0.55, [124, 92, 255]], [0.78, [255, 140, 90]], [1, [255, 226, 150]]]
export function colormap(t) {
  t = Math.max(0, Math.min(1, t))
  for (let s = 1; s < STOPS.length; s++) if (t <= STOPS[s][0]) {
    const a = STOPS[s - 1], b = STOPS[s], u = (t - a[0]) / (b[0] - a[0])
    return a[1].map((v, q) => Math.round(v + u * (b[1][q] - v)))
  }
  return STOPS[STOPS.length - 1][1]
}

export function Heatmap({ grid, w, h, onPick, onHover, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const { R, nx, ny, min, max } = grid
    const c = ref.current, ctx = c.getContext('2d')
    const img = ctx.createImageData(nx, ny)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const col = colormap((R[j * nx + i] - min) / (max - min)), p = ((ny - 1 - j) * nx + i) * 4
      img.data[p] = col[0]; img.data[p + 1] = col[1]; img.data[p + 2] = col[2]; img.data[p + 3] = 255
    }
    c.width = nx; c.height = ny
    ctx.putImageData(img, 0, 0)
  }, [grid])
  const toAngles = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * PI, (1 - (e.clientY - r.top) / r.height) * (PI / 2)]
  }
  return (
    <div style={{ position: 'relative', width: w, height: h, borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,.45)' }}>
      <canvas ref={ref} style={{ width: w, height: h, imageRendering: 'auto', display: 'block' }} />
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', inset: 0, cursor: onPick ? 'crosshair' : 'default' }}
        onClick={onPick ? (e) => onPick(toAngles(e)) : undefined}
        onMouseMove={onHover ? (e) => onHover(toAngles(e)) : undefined}
        onMouseLeave={onHover ? () => onHover(null) : undefined}>
        {children}
      </svg>
    </div>
  )
}

export function ColorBar({ min, max, h = 400 }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'stretch', height: h }}>
      <div style={{ width: 22, borderRadius: 6, background: `linear-gradient(to top, ${[0, .3, .55, .78, 1].map((t) => `rgb(${colormap(t)})`).join(',')})` }} />
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontSize: 18, color: '#9AA3BF' }}>
        <span>{max.toFixed(2).replace('.', ',')}</span><span>ratio r</span><span>{min.toFixed(2).replace('.', ',')}</span>
      </div>
    </div>
  )
}
