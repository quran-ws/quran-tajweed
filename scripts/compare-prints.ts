/**
 * Compares two printed muṣḥafs of one text, word by word.
 *
 *   pnpm prints:diff
 *
 * Writes reports/hafs-kfgqpc-1405-vs-hafs-kfgqpc-1441.json: every word whose waqf signs
 * differ, every span whose offsets run over a differing sign, and every span
 * that differs by word and letter. The report holds no words, only references
 * and signs.
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import corpus from '../packages/rules/rules.json' with { type: 'json' }
import { Tajweed } from '../packages/core/src/engine.js'
import { editionDigest, orderedReferences, type Edition } from '../packages/core/src/edition.js'
import { byWord, signsInside, spanByWord } from '../conformance/by-word.js'
import type { Corpus } from '../packages/core/src/types.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (id: string) => JSON.parse(readFileSync(join(root, 'editions', `${id}.json`), 'utf8')) as Edition

const base = read('hafs-kfgqpc-1441')
const print = read('hafs-kfgqpc-1405')
const engine = new Tajweed(corpus as unknown as Corpus)

const words: { at: string; base: string; print: string }[] = []
const rules: { ayah: string; onlyBase: string[]; onlyPrint: string[] }[] = []
const offsets: { ayah: string; rule: string; letters: string; base: string; print: string }[] = []
let spansBase = 0
let spansPrint = 0

for (const reference of orderedReferences(base)) {
  const [textBase, textPrint] = [base.ayahs[reference]!, print.ayahs[reference]!]
  const [a, b] = [byWord(textBase), byWord(textPrint)]
  if (a.words.join(' ') !== b.words.join(' ')) throw new Error(`${reference}: the words differ, not only the waqf signs`)
  a.signs.forEach((sign, word) => {
    if (sign !== b.signs[word]) words.push({ at: `${reference}:${word}`, base: sign, print: b.signs[word]! })
  })

  const x = engine.analyze(textBase)
  const y = engine.analyze(textPrint)
  spansBase += x.length
  spansPrint += y.length

  const keysBase = x.map((span) => spanByWord(span, a))
  const keysPrint = y.map((span) => spanByWord(span, b))
  const left = [...keysPrint]
  const onlyBase = keysBase.filter((key) => {
    const found = left.indexOf(key)
    if (found >= 0) left.splice(found, 1)
    return found < 0
  })
  if (onlyBase.length || left.length) rules.push({ ayah: reference, onlyBase, onlyPrint: left })

  y.forEach((span, index) => {
    const twin = keysBase.indexOf(keysPrint[index]!)
    if (twin < 0) return
    const before = signsInside(textBase, x[twin]!)
    const after = signsInside(textPrint, span)
    if (before !== after) {
      offsets.push({ ayah: reference, rule: span.ruleId, letters: keysPrint[index]!.split('|')[1]!, base: before, print: after })
    }
  })
}

const report = {
  base: { id: base.id, sha256: await editionDigest(base), spans: spansBase },
  print: { id: print.id, sha256: await editionDigest(print), spans: spansPrint },
  wordsWithOtherSigns: words,
  spansThatDifferByWordAndLetter: rules,
  spansRunningOverADifferingSign: offsets,
}

// One entry a line, so that a change reads as a diff.
const list = (entries: readonly unknown[]) =>
  entries.length ? `[\n${entries.map((entry) => `    ${JSON.stringify(entry)}`).join(',\n')}\n  ]` : '[]'
writeFileSync(
  join(root, 'reports', 'hafs-kfgqpc-1405-vs-hafs-kfgqpc-1441.json'),
  `{\n${Object.entries(report)
    .map(([key, value]) => `  ${JSON.stringify(key)}: ${Array.isArray(value) ? list(value) : JSON.stringify(value)}`)
    .join(',\n')}\n}\n`,
)

console.log(
  `${words.length} words with other waqf signs\n` +
    `${spansBase} spans in ${base.id}, ${spansPrint} in ${print.id}\n` +
    `${rules.length} ayahs whose rulings differ by word and letter\n` +
    `${offsets.length} spans whose offsets run over a differing sign`,
)
