# @quran.ws/tajweed-react: Quran tajweed in React

React components that show an ayah with its tajweed (tajwid) rules in colour,
and a legend of the colours. Each coloured part has a label for screen readers,
and the text of the ayah is never changed.

```bash
npm install @quran.ws/tajweed-react @quran.ws/tajweed-rules @quran.ws/text
```

```tsx
import corpus from '@quran.ws/tajweed-rules'
import { TajweedLegend, TajweedText } from '@quran.ws/tajweed-react'

export function Ayah({ text }: { text: string }) {
  return (
    <>
      <TajweedText text={text} corpus={corpus} />
      <TajweedLegend corpus={corpus} />
    </>
  )
}
```

It shows the ayah with a coloured `<span>` for each rule, and a legend with one
colour for each topic of the rules. `text` is one ayah in the Uthmani script. To
get it from [`@quran.ws/text`](https://www.npmjs.com/package/@quran.ws/text):

```ts
import { Mushaf } from '@quran.ws/text'

const { text } = (await Mushaf.hafs()).ayah(2, 255)
```

Node needs `with { type: 'json' }` after the import of `@quran.ws/tajweed-rules`.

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

## Spans that are ready

Without `spans`, the component finds the rules in the text itself. The Quran is
a fixed text, so an app can look the ayah up in
[`@quran.ws/tajweed-annotations`](https://www.npmjs.com/package/@quran.ws/tajweed-annotations)
instead, and run no engine in the browser:

```tsx
import annotations from '@quran.ws/tajweed-annotations'
import { unpack } from '@quran.ws/tajweed'

<TajweedText text={editionText} corpus={corpus} spans={unpack(annotations, corpus, '2:255')} />
```

**These spans fit one text only**: `editionText` must come from
[`editions/uthmani-hafs.json`](https://github.com/quran-ws/quran-tajweed/blob/main/editions/uthmani-hafs.json).
They do not fit the text of `@quran.ws/text`, and nothing reports the error: the
colours are on the wrong letters. For every other text, leave `spans` out.

## What it does that `dangerouslySetInnerHTML` would not

**The text is never altered.** Characters are emitted exactly as given, and
React escapes them on output, so what reaches the DOM is what you passed in.

**The word does not come apart where the colour changes.** A browser shapes
each element on its own, so a coloured stretch is drawn without seeing its
neighbours: `عَلَيۡهِمۡ` becomes `عَ` `لَيۡهِ` `مۡ`. Every cut is bridged with a
zero-width joiner where the letters either side join, and pushed past the marks
written on the letter it lands on. Both belong to the drawing: nothing reaches
the offsets or the text. `clusterEnd` and `bridgeJoins` are exported from
[`@quran.ws/tajweed`](https://www.npmjs.com/package/@quran.ws/tajweed) for
anyone rendering this some other way — see
[docs/rendering.md](https://github.com/quran-ws/quran-tajweed/blob/main/docs/rendering.md).

**Waqf marks keep the colour around them.** They tell the reciter where to
pause; they are not part of the letter the ruling is about.

**Every coloured stretch carries its ruling in `aria-label`.** Colour alone
says nothing to a reader who cannot see it — a serious flaw in something meant
to teach recitation.

**Colour is keyed by topic, not by hukum.** There are an order of magnitude more
ahkam than topics, and past roughly a dozen colours readers stop being able to
tell them apart. `TOPIC_COLORS` therefore carries one colour per topic, and a
test holds it equal to the corpus's topic list.

Render `<TajweedLegend />`. It iterates the corpus, so it is right whatever the
topics are. The corpus says nothing outside them; colour without a legend
suggests the colouring is complete when it is not — see
[docs/coverage.md](https://github.com/quran-ws/quran-tajweed/blob/main/docs/coverage.md).

## Props

| Prop | |
|---|---|
| `text` | the ayah text, unmodified |
| `corpus` | pass `@quran.ws/tajweed-rules` |
| `spans` | precomputed spans; leave out to analyse on the fly |
| `options` | engine options when `spans` is left out (`only`, `school`) |
| `colors` | override the palette, keyed by topic id |
| `scheme` | colour as a printed mushaf does: pass a scheme of [`@quran.ws/tajweed-schemes`](https://www.npmjs.com/package/@quran.ws/tajweed-schemes) |
| `overlapping` | show every ruling rather than only the topmost |
| `onSpanClick` | called with the span; makes each mark focusable |

MIT.
