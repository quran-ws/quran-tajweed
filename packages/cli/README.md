# @quran.ws/tajweed-cli: tajweed rules in the terminal

Look up the tajweed (tajwid) rules of Hafs, read what a rule says, and mark the
rules in a Quran text: in colour, as JSON or as HTML.

```bash
npx @quran.ws/tajweed-cli rules qalqalah               # the rules of qalqalah
npx @quran.ws/tajweed-cli explain madd-lazim-harfi.1   # what one rule says
npx @quran.ws/tajweed-cli gaps                         # the rules that it cannot match yet
```

To have the command `tajweed` on your computer:

```bash
npm install -g @quran.ws/tajweed-cli
```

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

## The commands

The CLI does two kinds of thing.

**Asking questions about the rules** needs no Quranic text and works right
away — which rules exist, what a rule says, and which rules the notation still
cannot express.

**Annotating** needs text, which this tool does not ship and will not fetch:

```bash
# the Hafs edition of the quran-tajweed repository
curl -O https://raw.githubusercontent.com/quran-ws/quran-tajweed/v0.5.0/editions/uthmani-hafs.json

tajweed annotate --edition uthmani-hafs.json --ref 112:1 --only qalqalah --format text
# 112:1	22	24	qalqalah-kubra.1	دٌ

tajweed annotate --edition uthmani-hafs.json --ref 2:255 --only madd
echo "…" | tajweed annotate --format json
```

`--format` is `ansi` (default), `json`, `html` or `text` (tab-separated
positions, for piping into something else).

`tajweed verify --edition <file>` prints an edition's digest — the value an
annotation set records to say which text it describes. If the digests do not
match, the positions in that set describe different text.

`tajweed draws --edition <file> --scheme <id|file> --out <file>` writes a
scheme's colours by word as one binary file (`.qtd`), for a renderer that
colours letters itself, such as quran-engine. `--scheme` is an id of
`@quran.ws/tajweed-schemes` or a scheme file of your own.

## Why an edition file

A tajweed annotation is a pair of positions into one specific string, and two
editions of the Uthmani script can read identically while differing as data.
Rather than guess which text you have, the tool takes the one you point it at.
The format is `{ id, riwayah, script, ayahs: { "1:1": "…" } }`.

MIT. The rule corpus it reads is CC BY 4.0.
