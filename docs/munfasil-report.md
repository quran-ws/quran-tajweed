# المد المنفصل: what a reader found, checked against the data

A team that uses `packages/annotations/uthmani-hafs.json` (b8e45f4) to colour
tajweed on a mushaf page sent a report after one of their readers flagged madd
errors. They reviewed the whole file and found four faults. This document checks
each one against the data and the engine, adds the cases the report missed, and
proposes fixes.

Nothing here changes a rule yet. Every fix below is a claim about how the Quran
is recited, so it waits for a qualified reviewer (see
[CONTRIBUTING.md](../CONTRIBUTING.md)).

Locations are `surah:ayah:word`. Words are counted from 1, and a token that is
only a mark (۞) is not counted.

## Summary

| | What | Places | In the data now | Should be |
|---|---|---:|---|---|
| A | Ya of the vocative or ha of attention before a hamza: يَٰٓأَيُّهَا، يَٰٓـَٔادَمُ، هَٰٓأَنتُمۡ، the first madd of هَٰٓؤُلَآءِ | **234** | `madd-muttasil` | munfasil (منفصل حكمًا) |
| A2 | The same prefix before إ: يَٰٓإِبۡرَٰهِيمُ، يَٰٓإِبۡلِيسُ | **6** | madd tabee only | munfasil |
| B | ىٰٓ at a word's end, next word starts with a hamza: وَعَلَىٰٓ أَبۡصَٰرِهِمۡ، ٱسۡتَوَىٰٓ إِلَى | **346** | madd tabee only | munfasil |
| C | Ha of the pronoun + ۥٓ or ۦٓ, next word starts with a hamza: بِهِۦٓ إِلَّا، فَلَهُۥٓ أَجۡرُهُۥ | **321** | `madd-silah-sughra` | silah kubra (as long as munfasil) |
| D | ۦٓ or ۥٓ on a letter other than the pronoun ha: يَسۡتَحۡيِۦٓ أَن، تَلۡوُۥٓاْ أَوۡ، فَأۡوُۥٓاْ إِلَى | **3** | nothing | munfasil |
| E | ٱلرِّبَوٰٓاْ before a hamza | **2** | nothing, not even madd tabee | munfasil |
| F | A letter that is both badal and munfasil: رَءَآ أَيۡدِيَهُمۡ، وَجَآءُوٓ أَبَاهُمۡ | **5** | both labels | munfasil only? |

The report had A, B, C and the first case of D. Its counts were A = 228, B = 346,
C = 321, D = 1. B and C match exactly. A2, E, F and two cases of D are new here.

Places with no munfasil (or silah kubra) label: 6 + 346 + 321 + 3 + 2 =
**678**, against 668 in the report. Places labelled muttasil that should be
munfasil: **234**.

The report gives 2,455 as the number of munfasil places. A full count of "word
ends in a madd letter with a maddah, next word starts with a hamza" gives
**2,980**. The difference is mostly waw followed by a silent alef (قَالُوٓاْ),
which the data already labels correctly, so it does not change any finding
above.

هَآؤُمُ (69:19) has the same shape as A but is written with a full alef. It is
one word, so `madd-muttasil` is correct there and it is left out of A.

## Why each one happens

**A. One written word, two words read.** The Uthmani script writes يَا and هَا
joined to the next word, so `madd-muttasil.1` (scope `within-word`) matches.
The ruling treats them as two words: the madd is منفصل حكمًا. No rule knows
that.

**A2. The muttasil hamza group has no إ.** `madd-muttasil.1` lists
`[أ ؤ ئ ء]`. That is right for a real muttasil, since إ never follows a madd
letter inside one word. But it means يَٰٓإِ gets no madd ruling at all, not even
the wrong one.

**B. ىٰ is two letters after normalising.** The normaliser turns ىٰ into ى + ا.
`madd-munfasil.1` allows only marks between the madd letter and the space, so
the extra ا stops the match. `madd-tabee-kalimi.1` still finds the ى.

**C. Silah kubra is not covered, and silah sughra does not look ahead.** The gap
is already listed in [coverage.md](./coverage.md). The new part is that
`madd-silah-sughra.1` and `.2` match ه + small waw or small ya with no
condition on what follows, so before a hamza they give a wrong label instead of
none.

**D. The normaliser drops the small letter and its maddah.** يَسۡتَحۡيِۦٓ
normalises to يَسْتَحْيِ, so no munfasil rule has a madd letter to find.

**E. وٰ.** The dagger alef after the waw is the madd letter. After normalising,
the waw, the alef and the silent alef that follows leave no shape that any madd
rule matches.

**F. Two rules on one letter.** `madd-badal` and `madd-munfasil` both match. The
engine allows overlapping spans by design. Whether the data should carry both
is a question for the reviewer.

## Proposed fixes

In order of how many places they fix. None is written yet.

1. **C (321).** Add a `madd-silah-kubra` hukum. Match ه + small waw or small
   ya against the original text, with the next word starting with a hamza.
   Narrow `madd-silah-sughra.1` and `.2` so they do not match there. The
   notation has no negation, so the narrowing is either a positive list of
   what may follow or a new anchor.
2. **B and E (348).** Let the middle group of `madd-munfasil.1` accept the
   sequences ىا and وا that ىٰ and وٰ normalise to. Record this as a correction
   on the rule.
3. **A and A2 (240).** Two options:
   - In the normaliser, put a word break after a word-initial يَٰٓ or هَٰٓ
     (after an optional و، ف or أ) when a hamza follows. The existing
     `madd-munfasil.1` then matches, `madd-muttasil.1` stops matching, and
     A2 is fixed too.
   - Or add rules for the two prefixes and remove them from
     `madd-muttasil.1`. That needs an exception the notation cannot express.

   The first option matches how the ruling itself describes the words. The
   frozen digests would show whether any other rule moves.
4. **D (3).** Add munfasil rules against the original text for small ya after
   a kasra and small waw after a damma, followed by a maddah, excluding the
   pronoun ha.
5. **F (5).** Depends on the answer to question 5 below.

Each fix comes with fixtures in `conformance/`, exact counts in
`scripts/verify-rules.ts`, and a before/after diff of the corpus.

## Questions for the reviewer

1. **A.** Is ya of the vocative and ha of attention munfasil in every one of
   the 234 + 6 places? Should the data label it plain `madd-munfasil`, or a
   separate hukum for منفصل حكمي?
2. **C.** Should silah kubra be its own hukum (`madd-silah-kubra`), or
   labelled `madd-munfasil`?
3. **B and E.** Which letter carries the ruling in ىٰٓ: the ى, the dagger alef,
   or both? `madd-tabee-kalimi` currently focuses the ى.
4. **D.** Confirm munfasil for يَسۡتَحۡيِۦٓ (2:26), تَلۡوُۥٓاْ (4:135) and
   فَأۡوُۥٓاْ (18:16).
5. **F.** Where a letter is both badal and munfasil, should only munfasil be
   labelled?
6. **Sources.** Which work should each correction cite?
7. **Missed cases.** Are there other shapes of munfasil, or of these
   exceptions, that this list does not cover?

## Appendix: every location

Generated from `packages/annotations/uthmani-hafs.json` and
`editions/uthmani-hafs.json` at b8e45f4.

### A. Ya of the vocative and ha of attention, labelled muttasil (234)

- **2** — 21:1, 31:12, 33:2, 35:2, 85:3, 104:1, 153:1, 168:1, 172:1, 178:1, 179:5, 183:1, 197:28, 208:1, 254:1, 264:1, 267:1, 278:1, 282:1
- **3** — 64:2, 65:1, 66:1, 66:2, 70:1, 71:1, 98:2, 99:2, 100:1, 102:1, 118:1, 119:1, 130:1, 149:1, 156:1, 200:1
- **4** — 1:1, 19:1, 29:1, 41:11, 43:1, 47:1, 51:15, 59:1, 71:1, 78:31, 94:1, 109:1, 109:2, 135:1, 136:1, 143:6, 143:9, 144:1, 170:1, 171:1, 174:1
- **5** — 1:1, 2:1, 6:1, 8:1, 11:1, 15:1, 19:1, 35:1, 41:1, 51:1, 53:4, 54:1, 57:1, 59:2, 67:1, 68:2, 77:2, 87:1, 90:1, 94:1, 95:1, 100:12, 101:1, 105:1, 106:1
- **6** — 53:6, 89:10
- **7** — 19:1, 38:28, 49:1, 139:2, 158:2
- **8** — 15:1, 20:1, 24:1, 27:1, 29:1, 45:1, 49:9, 64:1, 65:1, 70:1
- **9** — 23:1, 28:1, 34:1, 38:1, 73:1, 119:1, 123:1
- **10** — 18:11, 23:10, 57:1, 104:2, 108:2
- **11** — 18:14, 44:2, 78:12, 109:7
- **12** — 4:5, 11:2, 17:2, 43:16, 63:6, 65:9, 78:2, 81:5, 84:4, 88:5, 97:2, 100:9
- **15** — 6:2, 66:7, 68:3, 71:2
- **16** — 86:8, 89:14
- **17** — 20:3, 20:4, 102:6
- **18** — 15:1
- **19** — 28:1, 42:4, 43:1, 44:1, 45:1
- **20** — 117:2, 120:5
- **21** — 44:3, 65:8, 99:3
- **22** — 1:1, 5:1, 49:2, 73:1, 77:1
- **23** — 51:1
- **24** — 21:1, 27:1, 58:1
- **25** — 17:12
- **26** — 54:2
- **27** — 16:5, 18:9, 29:2, 32:2, 38:2
- **28** — 26:3, 38:3, 63:7
- **29** — 47:11
- **31** — 33:1
- **33** — 1:1, 9:1, 13:5, 28:1, 41:1, 45:1, 49:1, 50:1, 53:1, 56:7, 59:1, 69:1, 70:1
- **34** — 40:7
- **35** — 3:1, 5:1, 15:1
- **37** — 102:17
- **38** — 15:3
- **39** — 51:8
- **43** — 29:3, 49:2, 88:4
- **44** — 22:4, 34:2
- **47** — 7:1, 33:1, 38:1, 38:2
- **49** — 1:1, 2:1, 6:1, 11:1, 12:1, 13:1
- **57** — 28:1
- **58** — 9:1, 11:1, 12:1
- **59** — 2:39, 18:1
- **60** — 1:1, 10:1, 12:1, 13:1
- **61** — 2:1, 10:1, 14:1
- **62** — 6:2, 9:1
- **63** — 9:1
- **64** — 14:1
- **65** — 1:1, 10:8
- **66** — 1:1, 6:1, 7:1, 8:1, 9:1
- **73** — 1:1
- **74** — 1:1
- **76** — 27:2
- **82** — 6:1
- **83** — 32:5
- **84** — 6:1
- **89** — 27:1
- **109** — 1:2

### A2. The same prefix before إ, no madd ruling (6)

- **11** — 76:1
- **15** — 32:2
- **19** — 46:6
- **21** — 62:6
- **37** — 104:3
- **38** — 75:2

### B. ىٰٓ before a hamza, no munfasil (346)

- **2** — 7:7, 29:10, 37:1, 51:3, 85:42, 87:22, 117:5, 124:2, 125:13, 136:9, 216:7, 216:14, 246:10, 282:7, 282:85, 282:93
- **3** — 33:3, 47:17, 55:4, 73:13, 84:9, 125:1, 144:15, 149:9, 152:8, 153:5
- **4** — 2:2, 2:11, 3:26, 6:3, 18:6, 19:26, 43:22, 47:17, 48:18, 58:7, 77:35, 83:14, 92:18, 92:43, 94:13, 102:51, 135:10, 135:25, 153:12, 163:12
- **5** — 6:24, 8:13, 14:5, 21:11, 22:2, 24:2, 31:13, 46:2, 51:7, 52:9, 70:14, 83:7, 107:3, 108:2
- **6** — 2:7, 24:4, 25:21, 27:2, 30:2, 31:7, 34:11, 37:12, 42:3, 44:11, 50:20, 60:12, 61:8, 65:4, 71:12, 93:24, 113:1, 121:14, 130:17, 130:23, 139:10, 160:11
- **7** — 37:16, 37:33, 38:19, 44:1, 48:1, 50:1, 57:9, 96:4, 97:3, 98:3, 105:2, 115:2, 117:3, 135:5, 138:9, 144:2, 150:3, 159:3, 160:8, 172:11, 185:13, 203:12
- **8** — 50:2, 70:8
- **9** — 17:9, 18:18, 84:3, 118:5
- **10** — 15:30, 22:7, 23:14, 24:17, 77:2, 80:6, 83:3, 88:19, 90:10, 109:3
- **11** — 3:10, 8:5, 12:5, 17:13, 40:1, 48:8, 72:2
- **12** — 5:6, 6:11, 6:16, 8:6, 21:9, 21:26, 62:11, 63:3, 64:8, 69:5, 81:2, 99:5, 109:11, 110:1
- **13** — 19:11
- **14** — 8:2, 10:15, 13:12, 44:11
- **15** — 31:3, 54:3
- **16** — 1:1, 28:13, 61:13, 63:4, 70:8
- **17** — 32:3, 39:3, 46:17, 47:11, 51:22, 79:7, 88:6, 89:10, 94:8, 99:10
- **18** — 6:4, 11:2, 21:28, 24:10, 59:2, 60:7, 64:7, 66:6, 70:8, 71:2, 74:2, 77:2, 86:1, 90:1, 93:1, 94:14, 96:4, 96:11, 110:6
- **19** — 11:6, 35:10, 48:9, 51:4, 75:10
- **20** — 38:3, 40:11, 65:2, 77:4, 84:4, 86:2, 97:17, 114:11, 115:3, 121:12
- **21** — 61:4, 64:2, 69:6, 96:1, 101:6, 108:3
- **22** — 5:32, 5:47, 33:4, 52:11
- **23** — 6:2, 64:1, 66:7, 77:1, 95:2, 99:1, 110:3
- **24** — 27:12, 39:9, 45:20, 61:14, 61:62, 62:10
- **25** — 8:2, 50:5
- **26** — 10:4, 43:3, 52:3, 61:6, 63:3
- **27** — 9:1, 18:1, 59:8, 72:2, 84:1
- **28** — 7:2, 7:4, 9:10, 12:9, 13:2, 14:4, 18:13, 19:11, 20:8, 24:4, 27:9, 30:14, 31:13, 38:21, 48:12, 57:14, 59:17, 60:13, 67:7, 86:5
- **29** — 34:3
- **30** — 10:6, 50:2
- **31** — 15:3, 29:18
- **32** — 12:2
- **33** — 2:3, 6:22, 51:17, 59:13
- **34** — 23:9, 31:13, 37:8, 51:2
- **35** — 18:18, 45:15
- **36** — 7:4, 50:5, 65:3, 66:4, 81:7
- **37** — 70:2, 91:2, 109:2, 113:3, 130:2
- **38** — 6:7, 69:7, 70:2
- **39** — 3:16, 42:17, 42:18, 53:5, 71:7, 73:8
- **40** — 27:2, 34:14, 37:4, 40:5, 68:6
- **41** — 6:6, 11:2, 20:1, 39:17
- **42** — 13:17, 14:16
- **43** — 22:6, 22:9, 23:16, 23:19, 38:1
- **44** — 16:4
- **45** — 28:7
- **46** — 9:18, 12:4, 15:14, 25:8, 33:13, 33:17
- **47** — 4:7, 16:5, 23:6, 25:4
- **48** — 12:8
- **49** — 9:18, 11:9, 11:18
- **51** — 26:2, 38:2
- **53** — 10:1
- **54** — 12:6
- **56** — 61:1
- **57** — 27:3
- **59** — 5:8, 9:19
- **60** — 9:13, 12:7
- **61** — 7:9
- **63** — 10:15
- **67** — 22:6
- **69** — 17:2
- **70** — 30:2, 41:1
- **71** — 4:6
- **72** — 13:4, 24:1
- **74** — 47:1
- **75** — 4:3, 33:3, 40:4
- **79** — 18:4
- **83** — 31:3
- **84** — 9:2, 15:1

### C. Ha of the pronoun + ۥٓ / ۦٓ before a hamza, labelled silah sughra (321)

- **2** — 26:37, 27:12, 67:4, 80:16, 90:3, 93:23, 102:70, 109:27, 112:8, 121:6, 126:25, 131:4, 181:10, 196:23, 245:9, 248:6, 255:24, 255:37, 258:8, 275:35, 283:26
- **3** — 7:29, 30:18, 65:13, 75:8, 75:16, 83:5, 91:16, 103:18, 152:4
- **4** — 11:39, 11:45, 12:57, 32:21, 50:8, 58:20, 92:19, 117:4, 140:22, 171:20, 171:39, 176:13
- **5** — 7:8, 54:14, 89:12, 94:9, 115:14, 117:7
- **6** — 17:7, 21:10, 57:13, 70:11, 71:24, 71:26, 80:13, 84:2, 91:5, 99:35, 99:38, 110:7, 120:4, 138:2, 141:19, 145:11
- **7** — 3:10, 37:10, 54:24, 59:14, 60:4, 65:13, 66:6, 80:4, 82:4, 83:2, 131:13, 142:9, 150:21, 157:40, 160:11, 165:5, 176:5
- **8** — 1:15, 16:4, 24:18, 28:8, 34:13, 34:15, 67:6
- **9** — 1:4, 3:4, 7:8, 9:8, 22:6, 28:21, 52:16, 59:15, 62:6, 71:17, 84:11, 99:23, 114:13, 124:10
- **10** — 12:6, 16:16, 17:10, 51:6, 81:11, 107:7
- **11** — 8:10, 25:5, 40:24, 50:13, 57:7, 102:10, 104:2
- **12** — 7:5, 21:6, 22:3, 31:18, 36:23, 37:5, 40:4, 47:10, 54:4, 66:11, 74:3, 78:5, 78:11, 79:10
- **13** — 7:9, 16:11, 18:19, 21:6, 25:12, 36:21, 39:6
- **14** — 47:6
- **15** — 21:8, 56:6, 88:7
- **16** — 2:10, 12:9, 13:7, 59:8, 106:6
- **17** — 42:4, 47:5, 57:13, 62:13, 66:10, 72:4, 107:3, 107:12
- **18** — 14:14, 15:5, 19:24, 26:22, 34:7, 35:11, 37:5, 50:15, 50:17, 110:23
- **19** — 21:8, 35:8, 49:9
- **20** — 31:2, 53:15, 131:7, 133:6
- **21** — 24:4, 60:6, 72:2, 81:5, 83:4, 90:8, 92:2
- **22** — 13:3, 34:17, 40:31, 65:22, 73:6, 74:5
- **23** — 23:14, 32:12, 50:4, 52:2, 117:14
- **24** — 17:5, 61:47, 63:20
- **25** — 3:3, 35:6
- **26** — 25:3, 31:3, 34:3, 65:4, 170:2
- **27** — 7:4, 9:2, 12:15, 21:5, 54:4, 56:4, 57:2, 63:13
- **28** — 8:1, 16:9, 29:6, 32:21, 53:6
- **29** — 6:5, 17:25, 19:8, 23:5, 24:4, 27:2, 28:4, 29:13, 32:11, 62:9, 68:12
- **30** — 20:2, 21:2, 23:8, 25:2, 45:7, 46:2, 48:25
- **31** — 22:3, 23:5, 31:12
- **32** — 5:13
- **33** — 6:6, 12:11, 33:15, 36:9, 53:62
- **34** — 14:8, 23:4, 33:16
- **35** — 11:26, 30:5, 41:15
- **36** — 23:3, 47:18, 69:6, 82:2
- **37** — 124:3, 134:3, 144:3
- **38** — 17:10, 19:4, 30:6, 41:6, 43:2, 44:13, 58:3
- **39** — 3:8, 18:5, 32:10, 33:5, 38:23, 45:15
- **40** — 12:2, 26:7, 28:8
- **41** — 9:10, 39:2, 44:8
- **42** — 6:4, 9:4, 10:6, 13:14, 24:18, 33:8
- **43** — 26:5
- **44** — 22:2
- **46** — 5:11, 21:15, 32:13
- **48** — 29:5
- **51** — 27:1
- **52** — 34:3
- **53** — 50:1
- **54** — 10:2, 24:5
- **55** — 39:5
- **56** — 59:2, 64:2, 79:2
- **57** — 9:5, 11:10, 19:4
- **58** — 20:5
- **59** — 8:15
- **60** — 4:9, 4:32
- **61** — 6:23
- **62** — 7:2
- **64** — 15:6
- **65** — 3:11, 5:4, 5:13, 6:31
- **66** — 5:2, 5:6
- **67** — 13:5, 22:5
- **69** — 37:2
- **71** — 1:5, 21:11
- **72** — 20:7, 26:6
- **73** — 3:1
- **83** — 12:3
- **89** — 25:4, 26:3
- **90** — 7:4
- **92** — 11:4
- **104** — 3:3

### D. ۦٓ / ۥٓ on a letter other than the pronoun ha, no madd ruling (3)

- **2** — 26:4
- **4** — 135:29
- **18** — 16:7

### E. وٰٓ before a hamza, no madd ruling at all (2)

- **2** — 278:10
- **3** — 130:6

### F. Badal and munfasil on the same letter (5)

- **9** — 64:12
- **11** — 70:2
- **12** — 16:1, 38:3
- **71** — 6:3
