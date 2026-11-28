// Simulation exacte de QAOA pour Max-Cut (même convention que le code Qiskit du projet) :
//   état initial |+>^n, couche de coût exp(-i γ H_C) avec H_C = Σ Z_i Z_j,
//   couche de mélange exp(-i β Σ X_i) = RX(2β) sur chaque qubit.
// Indice k d'une partition : bit i de k = groupe du sommet i (sommet 0 = bit de poids faible).

export function makeGraph(n, edges, name = '') {
  const N = 1 << n
  const H = new Float64Array(N)
  const C = new Int32Array(N)
  let cmax = 0
  for (let k = 0; k < N; k++) {
    let h = 0, c = 0
    for (const [i, j] of edges) {
      const d = ((k >> i) & 1) !== ((k >> j) & 1)
      h += d ? -1 : 1
      if (d) c++
    }
    H[k] = h
    C[k] = c
    if (c > cmax) cmax = c
  }
  return { name, n, N, edges, m: edges.length, H, C, cmax }
}

export const bitsOf = (k, n) => Array.from({ length: n }, (_, i) => (k >> i) & 1)
export const indexOf = (bits) => bits.reduce((a, b, i) => a | (b << i), 0)
export const label = (k, n) => bitsOf(k, n).join('')

export function cutOf(G, bits) {
  let c = 0
  for (const [i, j] of G.edges) if (bits[i] !== bits[j]) c++
  return c
}

const buf = { re: null, im: null }

/** Simule l'état QAOA. gammas et betas : tableaux de longueur p. */
export function simulate(G, gammas, betas) {
  const { n, N, H } = G
  if (!buf.re || buf.re.length !== N) { buf.re = new Float64Array(N); buf.im = new Float64Array(N) }
  const re = buf.re, im = buf.im
  const a = 1 / Math.sqrt(N)
  for (let k = 0; k < N; k++) { re[k] = a; im[k] = 0 }
  for (let l = 0; l < gammas.length; l++) {
    const g = gammas[l]
    for (let k = 0; k < N; k++) {
      const c = Math.cos(g * H[k]), s = -Math.sin(g * H[k])
      const r = re[k], i = im[k]
      re[k] = r * c - i * s
      im[k] = r * s + i * c
    }
    const c = Math.cos(betas[l]), s = Math.sin(betas[l])
    for (let q = 0; q < n; q++) {
      const m = 1 << q
      for (let k = 0; k < N; k++) {
        if (k & m) continue
        const k1 = k | m
        const ar = re[k], ai = im[k], br = re[k1], bi = im[k1]
        re[k] = c * ar + s * bi
        im[k] = c * ai - s * br
        re[k1] = s * ai + c * br
        im[k1] = -s * ar + c * bi
      }
    }
  }
  return { re, im }
}

/** Toutes les métriques pour x = [γ_1..γ_p, β_1..β_p]. */
export function evaluate(G, x, withProbs = false) {
  const p = x.length / 2
  const { re, im } = simulate(G, x.slice(0, p), x.slice(p))
  let mc = 0, pOpt = 0, best = 0, bestP = -1
  const probs = withProbs ? new Float64Array(G.N) : null
  for (let k = 0; k < G.N; k++) {
    const pr = re[k] * re[k] + im[k] * im[k]
    mc += pr * G.C[k]
    if (G.C[k] === G.cmax) pOpt += pr
    if (pr > bestP) { bestP = pr; best = k }
    if (probs) probs[k] = pr
  }
  return { F: G.m - 2 * mc, mc, ratio: mc / G.cmax, pOpt, best, bestP, probs }
}

export const ratioAt = (G, x) => evaluate(G, x).ratio

/** Nelder-Mead (minimise f). Renvoie la liste de toutes les évaluations. */
export function nelderMead(f, x0, { maxEval = 400, step = 0.35, tol = 1e-7 } = {}) {
  const d = x0.length
  const evals = []
  const F = (x) => { const v = f(x); evals.push({ x: x.slice(), f: v }); return v }
  let S = [x0.slice()]
  for (let i = 0; i < d; i++) { const y = x0.slice(); y[i] += step; S.push(y) }
  let V = S.map(F)
  while (evals.length < maxEval) {
    const idx = V.map((v, i) => i).sort((a, b) => V[a] - V[b])
    S = idx.map((i) => S[i]); V = idx.map((i) => V[i])
    if (Math.abs(V[d] - V[0]) < tol) break
    const c = new Array(d).fill(0)
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) c[j] += S[i][j] / d
    const lerp = (t) => c.map((cj, j) => cj + t * (S[d][j] - cj))
    const xr = lerp(-1), fr = F(xr)
    if (fr < V[0]) {
      const xe = lerp(-2), fe = F(xe)
      if (fe < fr) { S[d] = xe; V[d] = fe } else { S[d] = xr; V[d] = fr }
    } else if (fr < V[d - 1]) { S[d] = xr; V[d] = fr }
    else {
      const xc = lerp(fr < V[d] ? -0.5 : 0.5), fc = F(xc)
      if (fc < Math.min(fr, V[d])) { S[d] = xc; V[d] = fc }
      else {
        for (let i = 1; i <= d; i++) { S[i] = S[i].map((v, j) => S[0][j] + 0.5 * (v - S[0][j])); V[i] = F(S[i]) }
      }
    }
  }
  return evals
}

/** Meilleur point vu au fil des évaluations (pour tracer un chemin). */
export function bestPath(evals) {
  const out = []
  let best = Infinity
  for (const e of evals) if (e.f < best) { best = e.f; out.push(e) }
  return out
}

/** Glouton du projet : sommets dans l'ordre, côté qui coupe le plus. Renvoie les étapes. */
export function greedySteps(G) {
  const bits = new Array(G.n).fill(null)
  const adj = Array.from({ length: G.n }, () => [])
  for (const [i, j] of G.edges) { adj[i].push(j); adj[j].push(i) }
  const steps = []
  for (let v = 0; v < G.n; v++) {
    let g0 = 0, g1 = 0
    for (const u of adj[v]) { if (bits[u] === 1) g0++; else if (bits[u] === 0) g1++ }
    bits[v] = g0 >= g1 ? 0 : 1
    steps.push(bits.slice())
  }
  return steps
}

/** Positions des sommets dans un carré [0,1]² (dispositions lisibles). */
export function layout(G) {
  const n = G.n
  if (G.name === 'carré') return [[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]]
  if (G.name === 'prisme') return [[0.5, 0.06], [0.94, 0.86], [0.06, 0.86], [0.5, 0.4], [0.7, 0.72], [0.3, 0.72]]
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n
    return [0.5 + 0.44 * Math.cos(a), 0.5 + 0.44 * Math.sin(a)]
  })
}

export const fmt = (v, d = 3) => v.toFixed(d).replace('.', ',')
export const PI = Math.PI
