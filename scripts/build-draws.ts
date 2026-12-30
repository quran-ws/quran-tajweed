/**
 * Writes the draws of every scheme over both printed muṣḥafs of Ḥafṣ, the words
 * quran-engine draws:
 *
 *   pnpm draws [out-dir]          default packages/schemes/draws/
 *
 *   <out>/hafs-kfgqpc-1441/<id>.qtd
 *   <out>/hafs-kfgqpc-1405/<id>.qtd
 *   <out>/<id>.qtd                the 1441 file again, at the path releases
 *                                 before 0.6 had (`./draws/<id>`)
 *
 * One file a scheme, `<id>.qtd`; see packages/core/src/draws.ts for the layout.
 * They are built, not committed: each release of @quran.ws/tajweed-schemes
 * carries the draws of its own corpus and schemes. `tajweed draws` writes one
 * for a scheme of your own.
 */

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'

import corpus from '../packages/rules/rules.json' with { type: 'json' }
import { Tajweed } from '../packages/core/src/engine.js'
import type { Edition } from '../packages/core/src/edition.js'
import type { Scheme } from '../packages/core/src/scheme.js'
import { drawEdition } from '../packages/core/src/draws.js'
import type { Corpus, Span } from '../packages/core/src/types.js'

const here = dirname(fileURLToPath(import.meta.url))
const schemesDir = join(here, '..', 'packages', 'schemes')
const out = resolve(process.argv[2] ?? join(schemesDir, 'draws'))
const read = (id: string) => JSON.parse(readFileSync(join(here, '..', 'editions', `${id}.json`), 'utf8')) as Edition
const editions = [
  { edition: read('hafs-kfgqpc-1441'), dirs: [join(out, 'hafs-kfgqpc-1441'), out] },
  { edition: read('hafs-kfgqpc-1405'), dirs: [join(out, 'hafs-kfgqpc-1405')] },
]
const typed = corpus as unknown as Corpus

const engine = new Tajweed(typed)
const cache = new Map<string, Span[]>()
const analyze = (text: string) => {
  if (!cache.has(text)) cache.set(text, engine.analyze(text))
  return cache.get(text)!
}

for (const { edition, dirs } of editions) {
  for (const dir of dirs) mkdirSync(dir, { recursive: true })
  for (const file of readdirSync(schemesDir).filter((name) => name.endsWith('.json') && name !== 'package.json').sort()) {
    const scheme = JSON.parse(readFileSync(join(schemesDir, file), 'utf8')) as Scheme
    const bytes = await drawEdition(edition, scheme, analyze, typed.version)
    for (const dir of dirs) writeFileSync(join(dir, `${scheme.id}.qtd`), bytes)
    console.log(`${edition.id}  ${scheme.id}.qtd  ${(bytes.length / 1024).toFixed(0)} KiB`)
  }
}
