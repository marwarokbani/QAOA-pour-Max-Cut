// Vérifie que chaque diapositive se rend sans erreur, à chacune de ses étapes.
// Lancer : npm run check
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const server = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { SLIDES } = await server.ssrLoadModule('/src/slides/index.jsx')
let bad = 0
for (const [i, s] of SLIDES.entries()) {
  for (let st = 0; st <= (s.steps || 0); st++) {
    try {
      const html = renderToString(React.createElement(s.Component, { step: st }))
      if (st === (s.steps || 0)) console.log(String(i + 1).padStart(2), 'OK    ', s.title, '-', html.length, 'car.')
    } catch (e) {
      bad++
      console.log(String(i + 1).padStart(2), 'ERREUR', s.title, 'étape', st, ':', e.message.split('\n')[0])
    }
  }
}
await server.ssrLoadModule('/src/App.jsx')
console.log(bad ? `${bad} erreur(s)` : 'Toutes les diapositives se rendent sans erreur.')
await server.close()
