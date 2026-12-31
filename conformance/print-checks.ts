/**
 * What must hold between two printed muṣḥafs of one text. Each check returns the
 * places that break it, so that a test can run it on the editions and again on a
 * copy with a fault planted in it.
 */

import type { Tajweed } from '../packages/core/src/engine.js'
import { orderedReferences, type Edition } from '../packages/core/src/edition.js'
import { decodeDraws, type Draw } from '../packages/core/src/draws.js'
import { byWord, spanByWord, WAQF_SIGNS } from './by-word.js'

/** Āyahs whose words differ in anything but waqf signs. */
export function otherWords(base: Edition, print: Edition): string[] {
  return orderedReferences(base).filter(
    (reference) => byWord(base.ayahs[reference]!).words.join(' ') !== byWord(print.ayahs[reference] ?? '').words.join(' '),
  )
}

/** Āyahs whose rulings differ by rule, word or letter. */
export function otherRulings(engine: Tajweed, base: Edition, print: Edition, references = orderedReferences(base)): string[] {
  const rulings = (text: string) => {
    const ayah = byWord(text)
    return engine.analyze(text).map((span) => spanByWord(span, ayah)).sort().join()
  }
  return references.filter((reference) => rulings(base.ayahs[reference]!) !== rulings(print.ayahs[reference]!))
}

/** Āyahs whose coloured letters, class for class, differ between two draws files. */
export function otherDraws(base: Uint8Array, print: Uint8Array, edition: Edition): string[] {
  const [x, y] = [decodeDraws(base), decodeDraws(print)]
  return orderedReferences(edition).filter((reference) => {
    const [surah, ayah] = reference.split(':').map(Number) as [number, number]
    return JSON.stringify(x.ayah(surah, ayah)) !== JSON.stringify(y.ayah(surah, ayah))
  })
}

/** `surah:ayah:word` of every draw that runs outside its word or colours a waqf sign. */
export function misplacedDraws(draws: (surah: number, ayah: number) => readonly Draw[], edition: Edition): string[] {
  const bad: string[] = []
  for (const reference of orderedReferences(edition)) {
    const [surah, ayah] = reference.split(':').map(Number) as [number, number]
    const words = edition.ayahs[reference]!.split(' ').filter((token) => token !== '۞' && token !== '۩')
    for (const draw of draws(surah, ayah)) {
      const chars = [...(words[draw.word - 1] ?? '')]
      if (draw.first > draw.last || draw.last >= chars.length || chars.slice(draw.first, draw.last + 1).some((c) => WAQF_SIGNS.has(c))) {
        bad.push(`${reference}:${draw.word}`)
      }
    }
  }
  return bad
}
