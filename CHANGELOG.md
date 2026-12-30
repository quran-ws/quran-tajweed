# Changelog

## 0.6.0

Every package is 0.6.0. The rules and their corpus (0.5.0) are unchanged.

### Added

- The Madinah muṣḥaf approved in 1405H: `editions/hafs-kfgqpc-1405.json` and
  `draws/hafs-kfgqpc-1405/<scheme>.qtd` in `@quran.ws/tajweed-schemes`.
- `draws/hafs-kfgqpc-1441/<scheme>.qtd`.
- `EDITION_ALIASES`, `canonicalEditionId` and `editionAliases` in
  `@quran.ws/tajweed`.
- `pnpm prints:diff` and `reports/hafs-kfgqpc-1405-vs-hafs-kfgqpc-1441.json`:
  the 352 words with other waqf signs, and the 330 spans whose offsets run over
  one. No ruling differs by word and letter.

### Changed

- Editions are named as quran-text names muṣḥafs, `<riwayah>-kfgqpc-<year>`.
  `hafs-quran-text` is now `hafs-kfgqpc-1441`; its text and digest are the same.
  The old names still work: `editions/hafs-quran-text.json` is a link to the new
  file, `draws/<scheme>.qtd` is the 1441 file, and the header of that file lists
  `hafs-quran-text` in `edition.aliases`. A reader that compared `edition.id`
  with `hafs-quran-text` should compare the digest, or use
  `canonicalEditionId`.
- The editions are built from `data/mushafs/` of quran-text at the commit named
  in `scripts/quran-text.json`. `pnpm import:quran-text` takes `--mushaf <id>`
  in place of `--edition` and `--service`.

### Fixed

- The sign of معانقة (ۛ) keeps the text's colour, as the other waqf signs do, in
  `toHtml`, the React component and the draws. It was coloured where a rule's
  letters ran over it: at 5:26, and at 7:172 in the 1405H muṣḥaf.
