/**
 * Builds an edition from quran-ws/quran-text, one file a printed muṣḥaf.
 *
 *   pnpm import:quran-text                                   # hafs-kfgqpc-1441
 *   pnpm import:quran-text --mushaf hafs-kfgqpc-1405
 *   pnpm import:quran-text --from ../quran-text --mushaf hafs-kfgqpc-1405
 *
 * The data is that of one commit of quran-text, named in `quran-text.json`
 * beside this script and nowhere else. It is read from GitHub at that commit, or
 * with `--from` from the same commit of a local checkout (`git show`, so the
 * checkout is not touched and what it has checked out does not matter).
 *
 * quran-text is where the Qurʾānic text in this organisation comes from: printed
 * muṣḥafs taken unedited from the KFGQPC digital packages, each file naming the
 * package it was read from and that package's SHA-256. This script exists so
 * that the text this repository annotates has that provenance too.
 *
 * `data/mushafs/<id>.json` holds the words and, apart from them, the waqf,
 * sajdah and division signs that this muṣḥaf prints. An āyah here is its words
 * with those signs put back: a sign whose side is `after` is appended to its
 * word, and one whose side is `before` (۞) is separated from it by a space.
 * Nothing is trimmed, normalised or re-encoded on the way through: every
 * transformation belongs in the normaliser, where it is visible in the offset
 * map, and none belongs here.
 */

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { editionDigest, orderedReferences, type Edition } from '../packages/core/src/edition.js'

const here = dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)

function flag(name: string): string | undefined {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? undefined : argv[index + 1]
}

const pin = JSON.parse(readFileSync(join(here, 'quran-text.json'), 'utf8')) as { repository: string; commit: string }
const MUSHAF = flag('mushaf') ?? 'hafs-kfgqpc-1441'
const RIWAYAH = flag('riwayah') ?? 'hafs-an-asim'
const from = flag('from')
const output = flag('out') ?? join(here, '..', 'editions', `${MUSHAF}.json`)
const path = `data/mushafs/${MUSHAF}.json`

async function read(): Promise<Buffer> {
  if (from) {
    return execFileSync('git', ['-C', resolve(from), 'show', `${pin.commit}:${path}`], { maxBuffer: 1 << 28 })
  }
  const url = `https://raw.githubusercontent.com/${pin.repository}/${pin.commit}/${path}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}.`)
  return Buffer.from(await response.arrayBuffer())
}

const bytes = await read()
const mushaf = JSON.parse(bytes.toString('utf8')) as {
  generated?: string
  mushaf: { key: string; year_hijri: number; letters: string; text: { id: string; version: string } }
  provenance?: { text?: Readonly<Record<string, unknown>> }
  words: string[]
  ayah_starts: number[]
  surahs: Array<{ number: number; ayah_count: number }>
  marks: Array<readonly [word: number, type: number]>
  mark_types: Array<{ side?: string; sign?: string }>
}
if (mushaf.mushaf.key !== MUSHAF) {
  throw new Error(`${path} says it is ${mushaf.mushaf.key}.`)
}

const references: string[] = []
for (const surah of mushaf.surahs) {
  for (let ayah = 1; ayah <= surah.ayah_count; ayah++) references.push(`${surah.number}:${ayah}`)
}
if (references.length !== mushaf.ayah_starts.length) {
  throw new Error(
    `${path} lists ${mushaf.ayah_starts.length} ayah starts but ${references.length} ayah numbers. ` +
      'One of the two is wrong, and guessing which would put every offset somewhere else.',
  )
}

const marksByWord = new Map<number, number[]>()
for (const [word, type] of mushaf.marks) {
  const existing = marksByWord.get(word)
  if (existing) existing.push(type)
  else marksByWord.set(word, [type])
}

const ayahs: Record<string, string> = {}
references.forEach((reference, index) => {
  const start = mushaf.ayah_starts[index]!
  const end = mushaf.ayah_starts[index + 1] ?? mushaf.words.length
  const words: string[] = []
  for (let position = start; position < end; position++) {
    let word = mushaf.words[position]!
    for (const type of marksByWord.get(position) ?? []) {
      const markType = mushaf.mark_types[type]
      if (!markType?.sign) {
        throw new Error(`${path} puts mark type ${type} on word ${position} but declares no sign for it.`)
      }
      word = markType.side === 'before' ? `${markType.sign} ${word}` : `${word}${markType.sign}`
    }
    words.push(word)
  }
  ayahs[reference] = words.join(' ')
})

const edition: Edition = {
  id: MUSHAF,
  riwayah: RIWAYAH,
  script: 'uthmani',
  source: {
    repository: pin.repository,
    commit: pin.commit,
    read: path,
    file_sha256: createHash('sha256').update(bytes).digest('hex'),
    dataset: mushaf.generated,
    year_hijri: mushaf.mushaf.year_hijri,
    text: mushaf.mushaf.text,
    // quran-text's own word on whether the letters and vowels were held against this print.
    letters: mushaf.mushaf.letters,
    kfgqpc: mushaf.provenance?.text,
  },
  ayahs,
}

if (orderedReferences(edition).length === 0) {
  throw new Error('No ayahs were read.')
}

const out = resolve(output)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, `${JSON.stringify(edition, null, 2)}\n`, 'utf8')

console.log(
  `wrote ${out}\n` +
    `  ${references.length} ayahs, ${references[0]} … ${references[references.length - 1]}\n` +
    `  read from ${pin.repository}@${pin.commit.slice(0, 12)}: ${path}\n` +
    `  edition sha256 ${await editionDigest(edition)}\n\n` +
    `Next: pnpm edition:check ${output}`,
)
