/**
 * The 1405H muṣḥaf has the words of the 1441H one and its own waqf signs. Held
 * here: that nothing else differs in the text, that no ruling and no coloured
 * letter differs, and that no colour falls on a waqf sign. Each of these is also
 * run on a copy with a fault in it, which it has to find.
 */

import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { beforeAll, describe, expect, it } from 'vitest'

import corpus from '../packages/rules/rules.json' with { type: 'json' }
import { Tajweed } from '../packages/core/src/engine.js'
import { decodeDraws, drawEdition, type Draw } from '../packages/core/src/draws.js'
import { canonicalEditionId, orderedReferences, type Edition } from '../packages/core/src/edition.js'
import type { Scheme } from '../packages/core/src/scheme.js'
import type { Corpus, Span } from '../packages/core/src/types.js'
import { byWord, WAQF_SIGNS } from './by-word.js'
import { misplacedDraws, otherDraws, otherRulings, otherWords } from './print-checks.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const json = (...path: string[]) => JSON.parse(readFileSync(join(root, ...path), 'utf8'))
const read = (id: string) => json('editions', `${id}.json`) as Edition

const base = read('hafs-kfgqpc-1441')
const print = read('hafs-kfgqpc-1405')
const references = orderedReferences(base)
const typed = corpus as unknown as Corpus
const engine = new Tajweed(typed)

/** `print` with one āyah rewritten: the fault a check has to find. */
function faulty(reference: string, rewrite: (text: string) => string): Edition {
  const text = rewrite(print.ayahs[reference]!)
  expect(text, 'the fault changed nothing').not.toBe(print.ayahs[reference])
  return { ...print, ayahs: { ...print.ayahs, [reference]: text } }
}

const signCounts = (edition: Edition) => {
  const counts: Record<string, number> = {}
  for (const reference of references) {
    for (const char of edition.ayahs[reference]!) {
      if (WAQF_SIGNS.has(char)) counts[char] = (counts[char] ?? 0) + 1
    }
  }
  return counts
}

/** The signs `data/reports/hafs-1405-differences.md` of quran-text counts for this print. */
const SIGNS_1405 = { 'ۖ': 1682, 'ۗ': 603, 'ۘ': 22, 'ۙ': 68, 'ۚ': 1972, 'ۛ': 12 }

describe('editions/hafs-kfgqpc-1405.json', () => {
  it('has the words of hafs-kfgqpc-1441, and differs only in waqf signs', () => {
    expect(orderedReferences(print)).toEqual(references)
    expect(otherWords(base, print)).toEqual([])
    let words = 0
    let changed = 0
    for (const reference of references) {
      const a = byWord(base.ayahs[reference]!)
      const b = byWord(print.ayahs[reference]!)
      words += a.words.length - 1
      changed += a.signs.filter((sign, word) => sign !== b.signs[word]).length
    }
    expect(words).toBe(77_432)
    expect(changed).toBe(352)
    // Fault: one fatḥah made a ḍammah.
    expect(otherWords(base, faulty('2:25', (text) => text.replace('\u{064E}', '\u{064F}')))).toEqual(['2:25'])
  })

  it('marks the waqf signs of its print, and keeps the saktahs', () => {
    expect(signCounts(print)).toEqual(SIGNS_1405)
    let saktahs = 0
    for (const reference of references) {
      // A sīn at the end of a word is a saktah; inside a word it is a spelling.
      saktahs += print.ayahs[reference]!.match(/\u{06DC}(?=[ \u{06D6}-\u{06DB}]|$)/gu)?.length ?? 0
    }
    expect(saktahs).toBe(5)
    // Fault: one sign of 1441 carried over (2:57, ۖ in this print, ۚ in 1441).
    expect(signCounts(faulty('2:57', (text) => text.replace('ۖ', 'ۚ')))).not.toEqual(SIGNS_1405)
  })

  it('gets the same rulings on the same letters of the same words', () => {
    expect(otherRulings(engine, base, print)).toEqual([])
    // Fault: the saktah of 75:27 dropped, which makes an idghām of it.
    const fault = faulty('75:27', (text) => text.replace('\u{06DC}', ''))
    expect(otherRulings(engine, base, fault, ['75:27'])).toEqual(['75:27'])
  }, 120_000)
})

describe('the draws of both muṣḥafs', () => {
  const schemes = readdirSync(join(root, 'packages', 'schemes'))
    .filter((name) => name.endsWith('.json') && name !== 'package.json')
    .map((name) => json('packages', 'schemes', name) as Scheme)
  const files = new Map<string, { base: Uint8Array; print: Uint8Array }>()

  beforeAll(async () => {
    const cache = new Map<string, Span[]>()
    const analyze = (text: string) => {
      if (!cache.has(text)) cache.set(text, engine.analyze(text))
      return cache.get(text)!
    }
    for (const scheme of schemes) {
      files.set(scheme.id, {
        base: await drawEdition(base, scheme, analyze, typed.version),
        print: await drawEdition(print, scheme, analyze, typed.version),
      })
    }
  }, 300_000)

  it('colour the same letters of the same words, and no waqf sign', () => {
    expect(files.size).toBe(5)
    for (const [id, file] of files) {
      expect(otherDraws(file.base, file.print, base), id).toEqual([])
      for (const [edition, bytes] of [[base, file.base], [print, file.print]] as const) {
        const draws = decodeDraws(bytes)
        expect(misplacedDraws((surah, ayah) => draws.ayah(surah, ayah), edition), `${id} on ${edition.id}`).toEqual([])
      }
    }
  }, 120_000)

  it('would be caught colouring the muʿānaqah sign of 7:172, or a letter too far', () => {
    const file = files.get('dar-al-maarifa')!
    const draws = decodeDraws(file.print)
    const at = [...print.ayahs['7:172']!.split(' ')[16]!].indexOf('ۛ')
    expect(at).toBeGreaterThan(0)
    const stretched = (surah: number, ayah: number): Draw[] =>
      draws.ayah(surah, ayah).map((draw) => (surah === 7 && ayah === 172 && draw.word === 17 ? { ...draw, last: at } : draw))
    expect(misplacedDraws(stretched, print)).toContain('7:172:17')
    // A file that is not this muṣḥaf's twin: another scheme's.
    expect(otherDraws(file.base, files.get('qurancom')!.print, base).length).toBeGreaterThan(0)
  })

  it('name the id their edition had before', () => {
    const file = files.get('dar-al-maarifa')!
    expect(decodeDraws(file.base).header.edition).toMatchObject({ id: 'hafs-kfgqpc-1441', aliases: ['hafs-quran-text'] })
    expect(decodeDraws(file.print).header.edition).not.toHaveProperty('aliases')
    expect(canonicalEditionId('hafs-quran-text')).toBe(base.id)
    expect(read('hafs-quran-text').id).toBe(base.id)
  })
})

describe('the muṣḥafs come from one commit of quran-text', () => {
  const pin = json('scripts', 'quran-text.json') as { commit: string }

  it('is the commit scripts/quran-text.json names, which the docs name too', () => {
    for (const edition of [base, print]) {
      expect((edition.source as { commit: string }).commit, edition.id).toBe(pin.commit)
    }
    expect(readFileSync(join(root, 'docs', 'editions.md'), 'utf8')).toContain('scripts/quran-text.json')
  })
})
