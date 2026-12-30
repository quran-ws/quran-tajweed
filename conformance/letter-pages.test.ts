/**
 * Every letter and mark that a ruling covers is on the letter pages of the print,
 * where its offset says it is.
 *
 * The letter pages are SVG pages of a printed muṣḥaf in which every word, letter
 * and mark is labelled. They are not in this repository, so this runs only when
 * told where they are:
 *
 *   QURAN_LETTER_PAGES=<folder of 001.svg … 604.svg> pnpm test letter-pages
 *
 * `data-at` counts the code points of the word. Where the ۞ opens a word the
 * pages count it and the space after it as part of that word, so those offsets
 * are two higher than the edition's.
 */

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import corpus from '../packages/rules/rules.json' with { type: 'json' }
import { Tajweed } from '../packages/core/src/engine.js'
import { orderedReferences, type Edition } from '../packages/core/src/edition.js'
import type { Corpus } from '../packages/core/src/types.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const PAGES = process.env['QURAN_LETTER_PAGES']

/** The names a code point's drawing may carry, for the code points that are marks on the page. */
const MARKS: Record<string, readonly string[]> = {
  'ً': ['tanwin_al_fath'],
  'ٌ': ['tanwin_al_damm'],
  'ٍ': ['tanwin_al_kasr'],
  'َ': ['fathah'],
  'ُ': ['dammah'],
  'ِ': ['kasrah'],
  'ّ': ['shaddah'],
  'ْ': ['rounded_zero'],
  'ٓ': ['maddah'],
  'ٔ': ['hamzah'],
  'ٕ': ['hamzah'],
  'ٜ': ['imalah'],
  'ٰ': ['omitted_alif'],
  'ۖ': ['waqf_jaiz_wasl_awla'],
  'ۗ': ['waqf_jaiz_waqf_awla'],
  'ۘ': ['waqf_lazim'],
  'ۙ': ['waqf_mamnu'],
  'ۚ': ['waqf_jaiz_mustawi_al_tarafayn'],
  'ۛ': ['waqf_al_muanaqah'],
  'ۜ': ['saktah', 'seen_al_qiraah'],
  '۠': ['rectangular_zero'],
  'ۡ': ['sukun'],
  'ۢ': ['small_meem'],
  'ۣ': ['seen_al_qiraah'],
  'ۥ': ['small_waw'],
  'ۦ': ['small_yaa'],
  'ۧ': ['small_yaa'],
  'ۨ': ['small_noon'],
  '۬': ['ishmam', 'tashil'],
  'ۭ': ['small_meem'],
  'ࣰ': ['tanwin_al_fath'],
  'ࣱ': ['tanwin_al_damm'],
  'ࣲ': ['tanwin_al_kasr'],
}

/** Marks a letter is drawn with, besides its own body. */
const WITH_LETTER: Record<string, string> = { 'أ': 'hamzah', 'إ': 'hamzah', 'ؤ': 'hamzah', 'ئ': 'hamzah', 'ٱ': 'hamzat_al_wasl' }

/** Signs that stand alone on the page, outside any word. */
const NOT_IN_A_WORD = new Set(['ۤ', '۩', '۞'])

interface Drawn {
  readonly page: number
  /** `at` to the letters drawn there. */
  readonly letters: Map<number, string>
  /** `at` to the names of the marks drawn there. */
  readonly marks: Map<number, Set<string>>
}

function readPages(folder: string): Map<string, Drawn> {
  const words = new Map<string, Drawn>()
  for (let page = 1; page <= 604; page += 1) {
    const svg = readFileSync(join(folder, `${String(page).padStart(3, '0')}.svg`), 'utf8')
    let depth = 0
    let word: (Drawn & { depth: number; shift: number }) | undefined
    for (const [tag] of svg.matchAll(/<\/g>|<(?:g|path)\b[^>]*>/g)) {
      if (tag === '</g>') {
        if (word && depth === word.depth) word = undefined
        depth -= 1
        continue
      }
      const group = tag.startsWith('<g')
      const closed = tag.endsWith('/>')
      if (group && !closed) depth += 1
      // Copied: a slice of the page would keep the whole page in memory, 604 times over.
      const attribute = (name: string): string | undefined => {
        const value = new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]
        return value === undefined ? undefined : Buffer.from(value).toString()
      }
      if (group && attribute('class') === 'word') {
        const key = attribute('data-word-key')!
        const shift = attribute('data-rasm-uthmani')!.startsWith('۞') ? 2 : 0
        word = { page, depth, shift, letters: new Map(), marks: new Map() }
        if (words.has(key)) throw new Error(`${key} is drawn twice`)
        words.set(key, word)
        continue
      }
      const at = attribute('data-at')
      if (!word || at === undefined) continue
      const offset = Number(at) - word.shift
      if (group) {
        word.letters.set(offset, attribute('data-text')!)
      } else {
        const name = attribute('data-mark')
        if (!name) continue
        let names = word.marks.get(offset)
        if (!names) word.marks.set(offset, (names = new Set()))
        names.add(name)
      }
    }
  }
  return words
}

describe.skipIf(!PAGES || !existsSync(PAGES))('the letter pages of the 1405H print', () => {
  const edition = JSON.parse(readFileSync(join(root, 'editions', 'hafs-kfgqpc-1405.json'), 'utf8')) as Edition

  it('draw every letter and mark of every ruling', () => {
    const drawn = readPages(PAGES!)
    const engine = new Tajweed(corpus as unknown as Corpus)

    const problems: string[] = []
    const undrawn: string[] = []
    let words = 0
    let spans = 0
    let checked = 0
    let maddahDrawnAsFathah = 0
    let waqfInText = 0

    for (const reference of orderedReferences(edition)) {
      // Where each code point of the āyah is: word key, offset in the word, the word's code points.
      const at: ({ key: string; offset: number; chars: string[] } | undefined)[] = []
      let number = 0
      for (const token of edition.ayahs[reference]!.split(' ')) {
        const chars = [...token]
        const alone = token === '۞' || token === '۩'
        if (!alone) number += 1
        chars.forEach((_, offset) => at.push(alone ? undefined : { key: `${reference}:${number}`, offset, chars }))
        at.push(undefined)
        if (!alone) words += 1
      }

      /** Why the drawing of one code point is not on the page, or nothing if it is. */
      const missing = (place: NonNullable<(typeof at)[number]>): string | undefined => {
        const { key, offset, chars } = place
        const char = chars[offset]!
        const word = drawn.get(key)
        if (!word) return 'the word is on no page'
        const letter = word.letters.get(offset)
        const marks = word.marks.get(offset) ?? new Set<string>()
        const names = MARKS[char]
        if (names) {
          if (names.some((name) => marks.has(name))) return
          if (char === 'ٰ' && letter === char) return
          // The print draws the maddah of أٓ as a fatḥah over the alef after the hamzah.
          if (char === 'ٓ' && chars[offset - 1] === 'أ' && marks.has('fathah')) {
            maddahDrawnAsFathah += 1
            return
          }
        } else {
          const mark = WITH_LETTER[char]
          if (letter === char && (!mark || marks.has(mark))) return
          // The hamzah of 2:72 stands on the line as a sign, not as a letter.
          if (char === 'ء' && key === '2:72:4' && marks.has('hamzah')) return
        }
        return `U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')} at ${offset}: drawn ${letter ?? ''} [${[...marks]}]`
      }

      // The fatḥah count is taken over the text, each place once, so it is read before the spans.
      for (const place of at) {
        if (!place || NOT_IN_A_WORD.has(place.chars[place.offset]!)) continue
        if (/[\u{06D6}-\u{06DB}]/u.test(place.chars[place.offset]!)) waqfInText += 1
        const why = missing(place)
        if (why) undrawn.push(`${place.key} ${why}`)
      }
      const fathahs = maddahDrawnAsFathah

      for (const span of engine.analyze(edition.ayahs[reference]!)) {
        spans += 1
        for (let index = span.start; index < span.end; index += 1) {
          const place = at[index]
          if (!place || NOT_IN_A_WORD.has(place.chars[place.offset]!)) continue
          checked += 1
          const why = missing(place)
          if (why) problems.push(`${place.key} p${drawn.get(place.key)?.page} ${span.ruleId}: ${why}`)
        }
      }
      maddahDrawnAsFathah = fathahs
    }

    let waqfOnPages = 0
    for (const word of drawn.values()) {
      for (const marks of word.marks.values()) waqfOnPages += [...marks].filter((name) => name.startsWith('waqf_')).length
    }

    console.log({ words, drawn: drawn.size, spans, checked, maddahDrawnAsFathah, waqfInText, waqfOnPages, undrawn })
    expect(drawn.size).toBe(words)
    expect(problems.slice(0, 20), `${problems.length} places`).toEqual([])
    expect(waqfOnPages).toBe(waqfInText)
    // The one code point of the text with no ink of its own: the tatweel of 2:97.
    expect(undrawn).toEqual(['2:97:5 U+0640 at 3: drawn  []'])
  }, 600_000)
})
