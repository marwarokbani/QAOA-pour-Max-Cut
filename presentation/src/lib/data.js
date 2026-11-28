import R from '../data/results.json'
import { makeGraph, evaluate, PI } from './quantum.js'

export const DATA = R
export const GRAPHS = Object.fromEntries(Object.entries(R.graphs).map(([k, v]) => [k, makeGraph(v.n, v.edges, k)]))
export const TEST = Object.keys(R.comparaison)
export const OPT_COLORS = { COBYLA: '#A996FF', 'Nelder-Mead': '#34D3B4', 'L-BFGS-B': '#FF7A6B', SPSA: '#FFB547' }

/** Meilleurs angles p = 1 par recherche sur grille fine (mémorisés). */
const cache = {}
export function bestP1(G) {
  if (cache[G.name]) return cache[G.name]
  let best = { ratio: -1, x: [0, 0] }
  for (let i = 0; i <= 140; i++) for (let j = 0; j <= 70; j++) {
    const x = [(PI * i) / 140, (PI / 2 * j) / 70]
    const r = evaluate(G, x).ratio
    if (r > best.ratio) best = { ratio: r, x }
  }
  return (cache[G.name] = best)
}

/** Grille du paysage p = 1 : R[j * nx + i] = ratio(γ_i, β_j). */
export function landscape(G, nx = 160, ny = 80) {
  const R = new Float32Array(nx * ny)
  let min = 9, max = -9, arg = [0, 0]
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const g = ((i + 0.5) / nx) * PI, b = ((j + 0.5) / ny) * (PI / 2)
    const v = evaluate(G, [g, b]).ratio
    R[j * nx + i] = v
    if (v < min) min = v
    if (v > max) { max = v; arg = [g, b] }
  }
  return { R, nx, ny, min, max, arg }
}
