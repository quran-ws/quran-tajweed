# @quran.ws/tajweed-annotations: Quran tajweed as JSON

For each ayah, this file says which letters have a tajweed rule, and which rule.
An app looks up the ayah and colours the letters.

Precomputed tajweed annotations for the whole muṣḥaf: **178,616 spans** from
**185 rules**, across **6,235 of the 6,236 āyāt** of the riwāyah of
**Ḥafṣ ʿan ʿĀṣim**.

This package is data only. It has no dependencies and no code. It exists so an
app can render tajweed without shipping the engine — the engine that produced
it is [`@quran.ws/tajweed`](https://www.npmjs.com/package/@quran.ws/tajweed), running
the corpus in
[`@quran.ws/tajweed-rules`](https://www.npmjs.com/package/@quran.ws/tajweed-rules).

```bash
npm install @quran.ws/tajweed-annotations
```

```js
import annotations from '@quran.ws/tajweed-annotations' with { type: 'json' }

// The text that the offsets belong to. Ship this file with your app.
const edition = 'https://raw.githubusercontent.com/quran-ws/quran-tajweed/v0.5.0/editions/uthmani-hafs.json'
const { ayahs } = await (await fetch(edition)).json()

const letters = [...ayahs['112:1']]
for (const [start, end, rule] of annotations.spans['112:1']) {
  console.log(annotations.ruleIds[rule], letters.slice(start, end).join(''))
}
// the last line: qalqalah-kubra.1 دٌ
```

Node needs `with { type: 'json' }` to import a JSON file. Most bundlers also take
the import without it.

## Which package do I need?

| You want to | Package |
|---|---|
| find the tajweed rules in a text, or colour it as HTML | [`@quran.ws/tajweed`](https://www.npmjs.com/package/@quran.ws/tajweed) |
| show coloured ayahs in React | [`@quran.ws/tajweed-react`](https://www.npmjs.com/package/@quran.ws/tajweed-react) |
| colour ayahs from a JSON file, with no engine in the app | [`@quran.ws/tajweed-annotations`](https://www.npmjs.com/package/@quran.ws/tajweed-annotations) |
| use the colours of a printed tajweed mushaf | [`@quran.ws/tajweed-schemes`](https://www.npmjs.com/package/@quran.ws/tajweed-schemes) |
| read the tajweed rules as JSON | [`@quran.ws/tajweed-rules`](https://www.npmjs.com/package/@quran.ws/tajweed-rules) |
| look up rules or mark a text in the terminal | [`@quran.ws/tajweed-cli`](https://www.npmjs.com/package/@quran.ws/tajweed-cli) |
| get the Quran text | [`@quran.ws/text`](https://www.npmjs.com/package/@quran.ws/text) |
| draw mushaf pages with tajweed colours | [`@quran.ws/engine`](https://www.npmjs.com/package/@quran.ws/engine) for the web, [`@quran.ws/qvp-react-native`](https://www.npmjs.com/package/@quran.ws/qvp-react-native) for React Native |

## What the file holds

```js
import annotations from '@quran.ws/tajweed-annotations'

annotations.corpusVersion   // '0.5.0'
annotations.riwayah         // 'hafs-an-asim'
annotations.edition.sha256  // 'b5d29736…' — the text these offsets are measured against
annotations.ruleIds.length  // 185
```

## The shape

`spans` is keyed by `"surah:ayah"`, and each span is a packed triple, followed
by two more numbers when the ruling is about only part of the match:

```js
annotations.spans['1:1']
// [[4, 14, 24, 8, 10], [4, 8, 183, 7, 8], [8, 10, 56], [12, 16, 183, 15, 16], [15, 20, 178, 16, 17], [17, 18, 26], [22, 25, 135, 24, 25], [25, 29, 183, 28, 29], [28, 33, 178, 29, 30], [30, 31, 26], [33, 38, 172, 35, 36], [33, 36, 137, 35, 36]]
//   ↑  ↑  ↑    ↑  ↑
//   │  │  │    └──┴─ focusStart, focusEnd — present only when the focus is narrower
//   │  │  └───────── index into annotations.ruleIds
//   │  └──────────── end, half-open
//   └─────────────── start — a code-point position, not a UTF-16 index
```

```js
const [start, end, rule, focusStart, focusEnd] = annotations.spans['1:1'][0]
annotations.ruleIds[rule]                            // 'lam-jalalah-tarqeeq.1'
[...ayahText].slice(start, end).join('')             // 'مِ ٱللَّهِ'
[...ayahText].slice(focusStart, focusEnd).join('')   // 'لل'
```

### The focus

`start` and `end` cover the whole match, condition included. The fourth and
fifth numbers, when present, are `focusStart` and `focusEnd`: the letter or
letters the ruling is about. Colour those. In `[4, 14, 24, 8, 10]` the match is
`مِ ٱللَّهِ`, from the kasrah that makes the lām of lafẓ al-jalālah light, and the
ruling is on its two lāms; in `[4, 8, 183, 7, 8]` the match is
`مِ ٱ`, the hamzat al-waṣl and the letter before it that shows the reading
continues, and the ruling is on `ٱ` alone; in `[22, 25, 135, 24, 25]` the match
is `مَٰ` and the ruling is on `ٰ` alone; in قلقلة صغرى the match is the
qalqalah letter and the letter after it, and the focus is the qalqalah letter.
A three-number span's focus is the whole span. Idgham and izhar, rulings
between two letters, keep both in the focus; ikhfa and iqlab keep only the
noon, tanween or meem. A tanween ruling is on the tanween, so its focus starts at
the tanween mark, not at the letter carrying it: the tanween alone for izhar,
ikhfa and iqlab, the tanween through the next letter for idgham.

```js
const [start, end, rule, focusStart = start, focusEnd = end] = span
```

Offsets are **code-point positions**, so index with `[...text]` or
`Array.from(text)`, never with `text.slice`. Arabic text at these positions is
full of combining marks, and a UTF-16 index will cut through one.

An āyah with no rulings is **omitted from `spans` entirely** rather than stored
as an empty array. Exactly one is: `20:1` (طه), whose disjoined letters the
corpus does not yet match. Treat a missing key as "no spans", not as an error.

## What the offsets are measured against

Everything here is pinned to one text. `edition.sha256` is the digest of the
Uthmani Ḥafṣ edition in
[`editions/uthmani-hafs.json`](https://github.com/quran-ws/quran-tajweed/blob/main/editions/uthmani-hafs.json),
and `edition.ayahCount` is 6,236. The text of
[`@quran.ws/text`](https://www.npmjs.com/package/@quran.ws/text) is another edition,
so these offsets do not fit it.

**Check that digest before you use these offsets.** If your text differs from
that edition by a single code point — a different normalisation, a stripped
mark, a different waqf convention — every span after that point is wrong, and
nothing will tell you. If the digests do not match, run
[`@quran.ws/tajweed`](https://www.npmjs.com/package/@quran.ws/tajweed) over your own
text instead of using this package.

## No Quranic text is distributed here

This package contains offsets and rule ids. The text itself is not in it, by
design — bring your own, matching the digest above.

## Licence

CC BY 4.0 — see [LICENSE](./LICENSE). The code in this repository is MIT; the
corpus and these annotations are not.
