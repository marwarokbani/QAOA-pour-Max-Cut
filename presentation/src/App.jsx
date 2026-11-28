import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { SLIDES } from './slides/index.jsx'

// Positions du halo de fond, différentes à chaque diapositive (effet de profondeur)
const GLOWS = [[20, 15, 85, 90], [75, 20, 15, 85], [30, 80, 80, 20], [60, 10, 20, 70], [15, 50, 90, 50]]

function useScale() {
  const [s, setS] = useState(1)
  useLayoutEffect(() => {
    const f = () => setS(Math.min(window.innerWidth / 1920, window.innerHeight / 1080))
    f()
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return s
}

function readHash() {
  const m = window.location.hash.match(/#\/(\d+)(?:\/(\d+))?/)
  return m ? [Math.min(SLIDES.length - 1, Math.max(0, +m[1] - 1)), +(m[2] || 0)] : [0, 0]
}

export default function App() {
  const scale = useScale()
  const [[idx, step], setPos] = useState(readHash)
  const [dir, setDir] = useState(1)
  const [notes, setNotes] = useState(false)
  const [overview, setOverview] = useState(false)
  const [help, setHelp] = useState(false)
  const [t0] = useState(() => Date.now())
  const [now, setNow] = useState(Date.now())
  const slide = SLIDES[idx]

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  useEffect(() => { window.history.replaceState(null, '', `#/${idx + 1}${step ? '/' + step : ''}`) }, [idx, step])

  const go = useCallback((i, s = 0) => {
    if (i < 0 || i >= SLIDES.length) return
    setDir(i >= idx ? 1 : -1)
    setPos([i, s])
  }, [idx])

  const next = useCallback(() => {
    if (step < (slide.steps || 0)) setPos([idx, step + 1])
    else go(idx + 1)
  }, [idx, step, slide, go])

  const prev = useCallback(() => {
    if (step > 0) setPos([idx, step - 1])
    else if (idx > 0) { setDir(-1); setPos([idx - 1, SLIDES[idx - 1].steps || 0]) }
  }, [idx, step])

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target.tagName
      if (tag === 'INPUT' && e.target.type === 'range' && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
      if (tag === 'TEXTAREA' || (tag === 'INPUT' && e.target.type === 'text')) return
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next() }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev() }
      else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(SLIDES.length - 1)
      else if (e.key === 'n' || e.key === 'N') setNotes((v) => !v)
      else if (e.key === 'o' || e.key === 'O') setOverview((v) => !v)
      else if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.()
      }
      else if (e.key === '?' || e.key === 'h' || e.key === 'H') setHelp((v) => !v)
      else if (e.key === 'Escape') { setOverview(false); setHelp(false) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, go])

  const g = GLOWS[idx % GLOWS.length]
  const Comp = slide.Component
  const elapsed = Math.floor((now - t0) / 1000)
  const sections = useMemo(() => [...new Set(SLIDES.map((s) => s.section))], [])

  return (
    <div className="viewport">
      <div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        <div className="bg-glow" style={{ '--gx': g[0] + '%', '--gy': g[1] + '%', '--hx': g[2] + '%', '--hy': g[3] + '%' }} />
        <div className="bg-grid" />
        <div className="chrome-top">
          <span><b>QAOA</b> · Max-Cut · soutenance</span>
          <span>{slide.section} · <b>{idx + 1}</b> / {SLIDES.length}</span>
        </div>
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={idx}
            className="slide"
            custom={dir}
            initial={{ opacity: 0, x: dir * 90, filter: 'blur(10px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: -dir * 90, filter: 'blur(10px)' }}
            transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <Comp step={step} />
          </motion.div>
        </AnimatePresence>
        {slide.steps > 0 && (
          <div className="stepper">{Array.from({ length: slide.steps }, (_, i) => <i key={i} className={i < step ? 'on' : ''} />)}</div>
        )}
        <div className="dots">
          {SLIDES.map((s, i) => <button key={i} className={'dot' + (i === idx ? ' on' : '')} onClick={() => go(i)} title={s.title} />)}
        </div>
        <div className="progress" style={{ width: `${((idx + (slide.steps ? step / (slide.steps + 1) : 0)) / (SLIDES.length - 1)) * 100}%` }} />
      </div>

      <div className="toolbar">
        <button onClick={prev} title="Précédent (←)">←</button>
        <button onClick={next} title="Suivant (→)">→</button>
        <button onClick={() => setNotes((v) => !v)} title="Notes orales (N)">✎</button>
        <button onClick={() => setOverview(true)} title="Vue d'ensemble (O)">▦</button>
        <button onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()} title="Plein écran (F)">⛶</button>
        <button onClick={() => setHelp(true)} title="Aide (?)">?</button>
      </div>

      <AnimatePresence>
        {notes && (
          <motion.aside className="notes" initial={{ x: 600 }} animate={{ x: 0 }} exit={{ x: 600 }} transition={{ type: 'spring', damping: 28, stiffness: 260 }}>
            <div className="meta"><span className="nt">Paroles · diapositive {idx + 1}</span><span className="timer">{String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}</span></div>
            <div className="h3" style={{ fontSize: 24 }}>{slide.title}</div>
            {slide.steps > 0 && <div className="meta"><span>Étape {step} / {slide.steps} (→ pour avancer)</span></div>}
            <div className="body">{slide.notes}</div>
            <div className="meta"><span>Suivante : {SLIDES[idx + 1]?.title ?? '—'}</span><span>durée conseillée ≈ {slide.time ?? 45} s</span></div>
          </motion.aside>
        )}
      </AnimatePresence>

      {overview && (
        <div className="overview" onClick={() => setOverview(false)}>
          {SLIDES.map((s, i) => (
            <div key={i} className={'ov-item' + (i === idx ? ' on' : '')} onClick={() => { go(i); setOverview(false) }}>
              <div className="n">{String(i + 1).padStart(2, '0')}</div>
              <div className="s">{s.section}</div>
              <div className="ti">{s.title}</div>
            </div>
          ))}
        </div>
      )}

      {help && (
        <div className="help" onClick={() => setHelp(false)}>
          <div className="box">
            <div className="h3" style={{ marginBottom: 14 }}>Raccourcis</div>
            <div><kbd>→</kbd><kbd>Espace</kbd>avancer (étape ou diapositive)</div>
            <div><kbd>←</kbd>reculer</div>
            <div><kbd>N</kbd>paroles (notes orales) + chronomètre</div>
            <div><kbd>O</kbd>vue d’ensemble</div>
            <div><kbd>F</kbd>plein écran</div>
            <div><kbd>Début</kbd><kbd>Fin</kbd>première / dernière diapositive</div>
          </div>
        </div>
      )}
    </div>
  )
}
