/**
 * Spans told by word and letter instead of by offset, so that two editions of the
 * same words can be compared where their waqf signs differ.
 *
 * A position is `word.letter`: the word of the āyah counted from 1, and the code
 * point of that word counted from 0 with its waqf signs left out. The ۞ and ۩
 * that stand alone are not words.
 */

import type { Span } from '../packages/core/src/types.js'

/** The waqf signs: what one printed muṣḥaf may mark differently from another. */
export const WAQF_SIGNS = new Set(['ۖ', 'ۗ', 'ۘ', 'ۙ', 'ۚ', 'ۛ'])

export interface ByWord {
  /** The position of each code point of the āyah; undefined for a space, a waqf sign, ۞ or ۩. */
  readonly positions: readonly (string | undefined)[]
  /** Word number (from 1) to the word without its waqf signs. */
  readonly words: readonly string[]
  /** Word number (from 1) to its waqf signs. */
  readonly signs: readonly string[]
}

export function byWord(text: string): ByWord {
  const positions: (string | undefined)[] = []
  const words = ['']
  const signs = ['']
  for (const token of text.split(' ')) {
    const alone = token === '۞' || token === '۩'
    const word = words.length
    let letters = ''
    let waqf = ''
    let letter = 0
    for (const char of token) {
      if (WAQF_SIGNS.has(char)) {
        waqf += char
        positions.push(undefined)
      } else {
        letters += char
        positions.push(alone ? undefined : `${word}.${letter++}`)
      }
    }
    if (!alone) {
      words.push(letters)
      signs.push(waqf)
    }
    positions.push(undefined) // the space after the token
  }
  positions.pop()
  return { positions, words, signs }
}

/** A span as its rule, the letters it covers and the letters of its focus. */
export function spanByWord(span: Span, ayah: ByWord): string {
  const cut = (start: number, end: number): string => ayah.positions.slice(start, end).filter(Boolean).join(',')
  return `${span.ruleId}|${cut(span.start, span.end)}|${cut(span.focusStart, span.focusEnd)}`
}

/** The waqf signs that a span's offsets run over. */
export function signsInside(text: string, span: Span): string {
  return [...text]
    .slice(span.start, span.end)
    .filter((char) => WAQF_SIGNS.has(char))
    .join('')
}
