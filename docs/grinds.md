# The grinds

A grind is one kind of ask to the factory's mill, declared as data in `grinds/`: `<kind>.json` (model, effort, instructions, answer schema,
attachments), a request schema, an answer schema, instructions, and worked examples in `grinds/examples/<kind>/`. The app's callers sit in
`src/grist/` (the door, in-flight reading, limits) and in the module that owns the ask. A change to a grind's behaviour updates its examples in
the same story (CLAUDE.md, "Grind examples"). The vault sheet is pwa-best-practices/30.

| Grind | What it asks | App side |
| --- | --- | --- |
| `tutor-turn`, `tutor-talk` | the tutor's reply to a child's turn or message | `src/grist/in-flight.ts`, `src/features/tutor`, `src/features/front-door` |
| `parent-ask` | a grown-up's question about the child's sessions | `src/grist/parent-ask.ts` |
| `word-list` | the words of a photographed list (only the spelling words, apostrophes kept) with its heading as `title`, each word placed on the spelling graph | `src/grist/word-list-answer.ts`, `src/learn/spelling/place-words.ts` |
| `mnemonic-picture` | one SVG for a spelling or maths node, once | `src/learn/mnemonic-pictures.ts` |
| `maker-request` | a request to the makers | `src/features/requests` |
| `spelling-items` | fresh words for a spelling pattern whose words he has all seen | `src/grist/spelling-items.ts`, `src/learn/fresh-store.ts` |

<!-- toc -->

- [tutor-talk: a times table from talk (mw-g2cslw4.7)](#tutor-talk-a-times-table-from-talk-mw-g2cslw47)
- [spelling-items (Kestrel 20b)](#spelling-items-kestrel-20b)
- [word-list: the sheet's heading and only its spelling words (mw-coyi5b9)](#word-list-the-sheets-heading-and-only-its-spelling-words-mw-coyi5b9)
- [The shape of `expect`](#the-shape-of-expect)

<!-- /toc -->

## tutor-talk: a times table from talk (mw-g2cslw4.7)

The answer field `times_table` (an integer, 0 to 12) asks the front door to open that times table. It is set when he chooses a table or a times
fact he got wrong belongs to one (a × b is in the table of b, so 2 × 4 is the 4 times table), and it opens instead of `world`. The flow
(`src/features/front-door/front-door-flow.ts`) carries it out through the registry's place `times-table`: it holds the place Drill on that table
(`src/worlds/maths/times-tables-place.ts`) and opens the view `times-tables`. Every tutor link lands in Drill, where the products are blank,
never in Learn, which shows them (the Governor's decision 1 A, 2026-12-03), so no answer is handed over mid-question; the instructions (Parts 2,
6 and 10) say to name the table and state no product, and the never-the-answer guard keeps the table open when it turns a reply into the teaching
turn. The device's own check of the answer (`isTutorTalkAnswer`, `tutor-talk-send.ts`) refuses a table outside 0 to 12. Example: `times-table`
(he asks what two times four is: no 8 and no eight in `words`, `times_table` 4). Run with `mw grist eval spellforge tutor-talk --example times-table`.

## spelling-items (Kestrel 20b)

Sonnet, effort medium, no attachments. The request names the node, its pattern and rule in words, up to 6 example words of the node, the words
he has seen (the newest 40), how many to write (6 at most) and his age band; the answer is `words`, each a `word` and one plain `sentence` that
uses it. The instructions forbid the seen words and the examples, and any spelling hint in the sentence (never the answer: VISION.md).

The app does not believe the answer. `checkFreshWords` drops a word that place-words does not place on the node, a seen word, a word of the node,
a duplicate, and a word whose sentence does not use it or hints at its spelling. The words that pass are kept per node in learn-kit/fresh's stock
(cap 6, low water 2, PROVISIONAL) and served before the built list. They are asked ahead, never awaited: when a node's unseen words fall under 2
and the world opens on the node, a stocked word is served, or a right on seen words lands after a miss. Offline, with no licence or on a failed
grist the ask resolves to nothing and the stock stays; one grist for a node at most per sitting. The full rule, the triggers and the cost are in
`docs/spelling-graph.md`, "Fresh words for a pattern he has all seen".

Examples: `avoids-seen` (the dge pattern with six words seen: none written again, a sentence each with no hint) and `short-vowel-a` (a letter-sound
pattern, where place-words cannot place on a lone letter). Run with `mw grist eval spellforge spelling-items --example avoids-seen`. The eval
cases in `grinds/spelling-items.eval/<case>/` (`input.json` is the request, `expected.json` the words that must not appear) are checked against the
request schema by `tests/unit/spelling-items.test.ts`.

## word-list: the sheet's heading and only its spelling words (mw-coyi5b9)

Version 3 of the answer adds `title` (the sheet's heading as a name: "Unit 2 Week 5"; left out when it has none); versions 1 and 2 are still read
(`isWordListAnswer` takes an answer with no `title`). The instructions give only the numbered words when a sheet numbers them, keep apostrophes, and
leave out the heading, numerals and edge scraps. Every way a list comes in goes through ONE clean-up, `cleanImportedList` (`src/ocr/import-clean.ts`):
the photo read on the device (`LocalOcrProvider`, `RemoteOcrProvider`, with `ocr: true`: the lines of the recognizer's text kept), the factory's
words (`landWords` in `src/features/word-lists/photo-import.ts`), and text pasted into the list editor's words (`handleWordsPaste`). It gives the
words and the heading's name; a list still on its default name ('Photo list 8 Dec', or none) takes the name (`isDefaultListName`), a name the parent
typed is never replaced. A QR code (already a Kestrel list) and the tutor's form fill are not callers. The spell check reads a contraction written
without its apostrophe as the contraction (arent is aren't, never grant). Example: `printed-list-title`.

## The shape of `expect`

`expect` is the shape mw reads: an OBJECT, one key for each answer path, never a list. A path is dotted (`math_diagnosis.gap`, `focus_words.0.word`). Its value is a bare value (the field equals it) or a check object of any of `equals`, `is_null`, `one_of`, `contains`, `matches`, `present` (true or false) and `all`; everything set must hold. Several checks on one path go under `all`, a list of check objects: `"answer": { "all": [{ "matches": "(?i)gardener" }, { "matches": "(?i)library" }] }`. `contains` and `matches` are case-sensitive (start a pattern with `(?i)` for any case); patterns are Go RE2, with no look-ahead. There is no "does not contain" check: say it with `matches` and the pattern `avoidsPattern("text")` makes (`tests/fixtures/grist/grind-examples.ts`). The format is documented there and read by the same code the test uses; mw's own reader is `GristExample` in millwright's `application/gristsmokecheck.go`.
