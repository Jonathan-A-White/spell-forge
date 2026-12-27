# The times tables' path to solid

The design mw-g2cslw4.31 asked for (2026-12-04; Fable 5.2 at xhigh, by the Governor's word): how a child takes a times table from new to solid in Kestrel, and how Learn, Fill, Drill, parts of a table and Math become one path. This page is a design and its build stories; it changes no app code. The code was read at `4a8bbd3`, and a rule that is cited names its file. Nothing here was run against a child: the numbers are starting points, each in one constant, to be tuned by watching him use it.

His words (Postern on mw-g2cslw4, 2026-12-04 00:01Z, and on mw-g2cslw4.29, 00:10Z), cut to the asks and left as dictated:

- "invite them to math and give them a nice way of going there right to the practice ... that they would need to make it solid"
- "the 12 out of 13 whatever it should encourage them to try to make it solid"; "in the fill if they get it all right ... or a good amount right maybe encourage them as well to do the drill"; "make it easy for them to get to kind of The Next Step"
- "there should be a way of visually seeing ... in a really elegant way kind of what your progress is ... from the drill from the fill which ones they know and which ones they don't ... how far they are versus how far they need to come"
- "celebrate them and encourage them ... even if they're stuck like try to help them ... encourage them to do the film encourage them to look at the table again or maybe offer to do the same problem just on half the table or a quarter of the table"
- "break it apart this small problems but keep track of everything"
- "each time you finish a bite put it together with what you I've done before and keep keep getting it out of solid in a larger way without taking any larger jumps"
- "really think through this the design but the the mechanics and those the encouragement the psychology and the keeping track of everything then putting it all together in an elegant way"

Part 2 (mw-g2cslw4.32, the same day) begins at "Part 2: right first, then fast": a focus that holds Math to the tables, sets of 10 questions, a record of each single fact, and timed rounds with best times, with fourteen more build stories. Where it changes a line of the path, the line says so.

<!-- toc -->

- [The path on one page](#the-path-on-one-page)
- [The learner's journey, screen by screen](#the-learners-journey-screen-by-screen)
  - [1. Times tables (the list)](#1-times-tables-the-list)
  - [2. Learn (look)](#2-learn-look)
  - [3. Fill (match)](#3-fill-match)
  - [4. Drill (recall)](#4-drill-recall)
  - [5. The end of a round](#5-the-end-of-a-round)
  - [6. Math, aimed at one table (prove)](#6-math-aimed-at-one-table-prove)
  - [7. Three children walk it](#7-three-children-walk-it)
- [Mechanics](#mechanics)
  - [What counts toward solid, and why](#what-counts-toward-solid-and-why)
  - [The marks of a row](#the-marks-of-a-row)
  - [Pieces and the ladder](#pieces-and-the-ladder)
  - [Passing, holding, joining](#passing-holding-joining)
  - [The thresholds, in one constant](#the-thresholds-in-one-constant)
  - [The next step](#the-next-step)
  - [The Math round aimed at one table](#the-math-round-aimed-at-one-table)
  - [The steps left to solid](#the-steps-left-to-solid)
- [Encouragement, and the psychology behind each choice](#encouragement-and-the-psychology-behind-each-choice)
  - [The words](#the-words)
- [What is kept, and its shape](#what-is-kept-and-its-shape)
- [The progress picture](#the-progress-picture)
- [Help when he is stuck](#help-when-he-is-stuck)
- [Part 2: right first, then fast](#part-2-right-first-then-fast)
  - [Four children meet it](#four-children-meet-it)
- [Focus: Math asks only the times tables](#focus-math-asks-only-the-times-tables)
- [Sets of 10 questions, and the setting](#sets-of-10-questions-and-the-setting)
  - [What he sees](#what-he-sees)
  - [The setting](#the-setting)
  - [How the 10 are picked](#how-the-10-are-picked)
  - [How a set ends](#how-a-set-ends)
- [How well he knows each fact: the per-fact record](#how-well-he-knows-each-fact-the-per-fact-record)
  - [What a fact is](#what-a-fact-is)
  - [What is kept for each](#what-is-kept-for-each)
  - [The four levels of a fact](#the-four-levels-of-a-fact)
  - [How it fades, and how it is reviewed](#how-it-fades-and-how-it-is-reviewed)
  - [How it feeds solid](#how-it-feeds-solid)
  - [How it feeds the progress picture](#how-it-feeds-the-progress-picture)
- [Time me: timed rounds and best times](#time-me-timed-rounds-and-best-times)
  - [When the clock starts](#when-the-clock-starts)
  - [The round](#the-round)
  - [What it writes, and what it cannot touch](#what-it-writes-and-what-it-cannot-touch)
  - [The result, and which round is the best](#the-result-and-which-round-is-the-best)
  - [How a best is shown](#how-a-best-is-shown)
  - [How a best is celebrated](#how-a-best-is-celebrated)
  - [When it is over](#when-it-is-over)
  - [The next step, with Time me in it](#the-next-step-with-time-me-in-it)
- [Encouragement toward fast, and the psychology behind each choice](#encouragement-toward-fast-and-the-psychology-behind-each-choice)
  - [The words of part 2](#the-words-of-part-2)
- [What part 2 keeps, and its shape](#what-part-2-keeps-and-its-shape)
- [What changes in the open stories and the held slices](#what-changes-in-the-open-stories-and-the-held-slices)
- [Build stories](#build-stories)
  - [Story 1: The path's rules as pure code](#story-1-the-paths-rules-as-pure-code)
  - [Story 2: The keep holds marks and held pieces; Math writes its marks](#story-2-the-keep-holds-marks-and-held-pieces-math-writes-its-marks)
  - [Story 3: A Math round aimed at one table: the flow](#story-3-a-math-round-aimed-at-one-table-the-flow)
  - [Story 4: "Make ×4 solid": the aimed round on the Math screen](#story-4-make-4-solid-the-aimed-round-on-the-math-screen)
  - [Story 5: Drill on a piece: marks, held pieces, no try written](#story-5-drill-on-a-piece-marks-held-pieces-no-try-written)
  - [Story 6: Fill on a piece: marks, no try written](#story-6-fill-on-a-piece-marks-no-try-written)
  - [Story 7: The strip on the list, and its words](#story-7-the-strip-on-the-list-and-its-words)
  - [Story 8: The next step on the list, and Carry on](#story-8-the-next-step-on-the-list-and-carry-on)
  - [Story 9: Drill's round end leads on, and help in the middle of a round](#story-9-drills-round-end-leads-on-and-help-in-the-middle-of-a-round)
  - [Story 10: Fill's round end, Learn's lit rows and its way on, Math's short ending](#story-10-fills-round-end-learns-lit-rows-and-its-way-on-maths-short-ending)
  - [Story 11: The path walked at phone size](#story-11-the-path-walked-at-phone-size)
  - [Story 12: Later: twins, from the facts he knows](#story-12-later-twins-from-the-facts-he-knows)
  - [Story 13: Later: Grown-ups sees each table's strip](#story-13-later-grown-ups-sees-each-tables-strip)
- [Build stories, part 2](#build-stories-part-2)
  - [Story 14: A fact's record and the fast rule, as pure code](#story-14-a-facts-record-and-the-fast-rule-as-pure-code)
  - [Story 15: The facts are kept; Math writes them](#story-15-the-facts-are-kept-math-writes-them)
  - [Story 16: The set of 10: the picker as pure code](#story-16-the-set-of-10-the-picker-as-pure-code)
  - [Story 17: A Math round of a set: the flow, and the three settings in the keep](#story-17-a-math-round-of-a-set-the-flow-and-the-three-settings-in-the-keep)
  - [Story 18: Focus on the Math screen: the selector and the set's cards](#story-18-focus-on-the-math-screen-the-selector-and-the-sets-cards)
  - [Story 19: Grown-ups: only times tables, what a set draws on, Time me on or off](#story-19-grown-ups-only-times-tables-what-a-set-draws-on-time-me-on-or-off)
  - [Story 20: Time me: the round and the best as pure code; the times are kept](#story-20-time-me-the-round-and-the-best-as-pure-code-the-times-are-kept)
  - [Story 21: Time me: the screen](#story-21-time-me-the-screen)
  - [Story 22: Fast in the picture and in the next step](#story-22-fast-in-the-picture-and-in-the-next-step)
  - [Story 23: The square: all his facts in one picture](#story-23-the-square-all-his-facts-in-one-picture)
  - [Story 24: Drill's first answers feed the facts](#story-24-drills-first-answers-feed-the-facts)
  - [Story 25: Grown-ups sees the times and the facts](#story-25-grown-ups-sees-the-times-and-the-facts)
  - [Story 26: Focus, a set and Time me walked at phone size](#story-26-focus-a-set-and-time-me-walked-at-phone-size)
  - [Story 27: Later: his own pace, read from ×1](#story-27-later-his-own-pace-read-from-1)
  - [Story 28: "Math on my red rows": Math aimed at a table's red and nearly rows](#story-28-math-on-my-red-rows-math-aimed-at-a-tables-red-and-nearly-rows)
- [Still to be confirmed by the Governor](#still-to-be-confirmed-by-the-governor)
- [Sources](#sources)

<!-- /toc -->

## The path on one page

One path, four screens, and each screen gives less help than the one before it:

| Step | Screen | What he does | What is on the screen | What it writes | What it does to solid |
|---|---|---|---|---|---|
| Meet | Learn | meets two or three facts he does not know, one big card at a time: hears it, says it, flips it, is asked it on the number pad after growing gaps among facts he knows, and is asked again cold the next day (`docs/make-it-stick.md`; the whole table is a tap away) | one fact, its answer hidden while he is asked | the meeting; a row's mark raised (nearly in for today, known when still there the next day), never lowered; the record of a fact asked cold; the sitting's pay | nothing |
| Match | Fill | puts each product on its row | the products, shuffled, as tiles | a mark for each row | nothing |
| Recall | Drill | answers each row from memory | no product until he has given it | a mark for each row, and the pieces of the table he holds | nothing |
| Prove | Math | answers the table's facts one at a time, out of order, either way round | no product at all | a mark for each row, and a try for the table | the only thing that makes a table solid |

Six ideas carry the whole design:

1. **Practice teaches, Math proves.** Learn, Fill and Drill may help him as much as he needs, because nothing he does there can make a table solid or take solid away. Math may count, because it shows nothing. The two jobs are never mixed on one screen. (This is option B of the card on mw-g2cslw4, still to be confirmed by the Governor; the reasons are under Mechanics.)
2. **One picture.** A table is drawn as one strip: 13 small cells, one for each row, in four groups; a line under the cells for the part of the table he holds together; and at the right-hand end the steps left to solid. It answers his three questions at a glance: which rows do I know, how much of the table do I have, how far is solid.
3. **One next step.** Wherever he is, one large button says what to do next, worked out from what is kept. Every round ends on it. The other ways stay, as quiet buttons: he is led, never forced.
4. **Whole first, smaller when it is hard, joined back together.** He may try the whole table at once. A round that goes badly is not a failure: it sorts the table into the pieces he already holds and the piece to work on. Pieces are two to four rows; each new one is joined to everything before it (0 to 3, 4 to 6, then 0 to 6; 7 to 10, then 0 to 10; 11 and 12, then 0 to 12), so the part he holds grows "without taking any larger jumps".
5. **Nothing is taken away.** A piece he holds stays held. A miss puts a mark on a row ("look again"); it never lowers a number or empties a bar. There is no streak to lose and no points, and no clock on a table he is learning. (As first written: "no clock" at all. Part 2 opens one on a table that is already solid, when he asks for it, and it can only add.)
6. **Everything said to him is true, short and spoken.** Praise names what he did ("Rows 0 to 3 are yours"), not what he is. What is not there is "not yet". The lines are read aloud, because he reads little (VISION.md).

## The learner's journey, screen by screen

### 1. Times tables (the list)

Reached as today: the tile on Home, the button in Math. Today each open table shows a state word and three buttons, and nothing says where he stands or what to do. The list gains three things:

- **Carry on**, one button at the top: "Carry on: ×4, rows 7 to 10". It is the next step of the table he is working on (the open table, not yet solid, that comes last in the school order: the one whose solid opens the next table). One tap from the list to the right round.
- **The strip and its words** on every open table (drawn under The progress picture below).
- **One primary button** on every open table that is not solid, with the next step's words. Learn, Fill and Drill stay beside it as quiet buttons that open the whole table, as today.

```
×4   Learning
 0 1 2 3   4 5 6   7 8 9 10   11 12
 ■ ■ ■ ■   ■ ■ ■   ✕ ✕ ◐ ■    □  □        ◇ ◇ ◇ ◇
 ═══════════════
 You know 8 of 13. Next: rows 7 to 10.
 [ Fill rows 7 to 10 ]
 Learn    Fill    Drill
```

A locked table is one line, as today. A solid table shows its strip full and the word Solid (and, in Part 2, his best time and "Time me").

### 2. Learn (look)

Learn opens on a **sitting of new facts** (mw-r3lxnc9.15, 2026-12-24; first built as three cards by mw-r3lxnc9.1), one big card on the screen at a time. All 13 rows at once is too much for an 8-year-old, and a chart asks him to remember nothing. The design, its reasons and its numbers are [docs/make-it-stick.md](make-it-stick.md); the order of a sitting's cards is `src/learn/table-family/meet-sitting.ts` (pure), the steps of a card and the words `src/worlds/maths/learn-cards.ts` (pure, any family), the screen `learn-cards.tsx` and the number pad `learn-do-card.tsx`. In short:

- **Which facts.** Two he does not know, look-alikes apart (`meet-pick.ts`): rows with no mark or marked look again, rusty first, never one probably known. None left: the whole table.
- **Look.** The fact with its answer, very large, said by itself as the card comes and again on a tap; for a family whose picture is the array, the fact in gold coins (3 rows of 4 coins), one on each peg the playground's board lights, still, not to be pulled. One line, also spoken: "Now you say it." One large button: "My turn".
- **Say.** The same card, "3 × 4 = ?", with "Say it. Then flip." under it, said "Say it out loud. Then flip." The answer and the coins are not hidden but gone: they are nowhere in the page. A tap on the card, or "Flip", turns it over (under less motion it changes with no turn), and it says the fact. "I got it" goes on; it shortens nothing and pays nothing. "Not yet" is never called wrong: the fact is there to be tapped in (the mend), and then the next card comes.
- **Do.** The phone asks the fact on the number pad after one other card, then after two, then after three. Between stand facts he knows, asked cold: this table's probably-known ones first, then those of every table he has, the due first. A miss, or "Show me", draws the mend, and the fact comes back after one card. The third miss of a fact puts it down for the day: "This one is tricky. It comes back another day."
- **The dots** at the end of the heading's row are the facts he is being taught; one fills when its fact is in for today (right after two other cards, and again after three).
- **The end.** "You worked on 2 facts.", each fact with a tick when it is in for today, and "See if they are still there tomorrow." The primary button is "Done"; the quiet ones are "More facts" (another sitting, of the facts after these, while there are any) and "See the whole table". Two facts he knows missed one after the other mean he is worn out: the sitting ends there on "Good work. That is enough for now.", with no "More facts".
- **The whole table** is one quiet tap away on every card ("See the whole table") and comes back to the same card ("Back to the cards"). It is the study chart the Governor decided on 2026-12-03: every row with its product, a tap says the row (every tutor link still lands in Drill). Learn opened with lit rows ("Find it in the x4 table", a look at red rows) opens the chart with those rows lit and the rest in place, plain: the pattern down the column is part of what he is learning.

The sitting has no clock, no score and no streak, and it writes nothing yet: no mark, no try, no fact record. What it will keep, and the next day's check, are the next build stories of docs/make-it-stick.md. The tutor is told Studying, and never a product.

Designed, not yet built: each row of the chart carries its mark from the picture, and a foot on the chart leads on (the table's next step, or Fill on the same rows when the next step is this very look, and a quiet "I know these: Drill").

### 3. Fill (match)

As mw-g2cslw4.22 to .25 leave it (pinned tray, drag or tap, marks, a wrong placement closes the row for the round), with two additions:

- Fill can be opened on a piece: only that piece's rows are drawn and only their products are in the tray.
- Each row's result is written as its mark: a right placement makes the row **nearly** (he picked it out from the tiles; he has not yet recalled it), a wrong one **look again**. Fill never lowers a row he already knows.

The round's end leads on: a good Fill (at most two rows missed of seven or more, at most one in a small piece) says "Now try Drill" on the same rows. A weaker one offers "Look at them" (Learn, those rows lit) first. Show me stays as it is, the help of last resort: rows it fills get no mark.

### 4. Drill (recall)

As mw-g2cslw4.20, .21, .24 and .25 leave it, with these additions:

- Drill can be opened on a piece: only those rows are drawn. A piece of four rows and the answer pad should fit a phone's window with no scrolling (Story 5 measures it).
- Each first answer to a row is written as its mark: right is **know it**, wrong or Not sure is **look again**. In a round of only the missed rows a right answer is **nearly**: he had a nudge a moment ago.
- A missed row shows its mark and the nudge, never its product. Drill is where every tutor link lands, so that "no answer is handed over mid-question" (the Governor's decision 1), and that holds here. The product is one screen away, in Learn, on the lit rows.
- When a full round ends, the rows he answered right are checked against the pieces of the ladder, and every piece he passed is his from then on (Mechanics, Passing, holding, joining).
- Help comes in the middle of a round, not only at its end (Help when he is stuck).

### 5. The end of a round

Every round of Fill, Drill and Math ends on the same small panel, in this order:

1. One line, shown and spoken: what he just did, in true words ("Rows 0 to 3 are yours.").
2. The strip, with the cells that changed in this round arriving one by one, and the line under them growing if he now holds more.
3. The score in numbers, as today ("11 of 13").
4. One primary button, the next step, and at most three quiet ones. Done is always among them.

### 6. Math, aimed at one table (prove)

A new kind of Math round: "Make ×4 solid". It is Math's own screen and Math's own rules (the same forms, Hint, Not sure, the same counting in `maths-flow.ts`), asked only the facts of one table.

- It opens with a promise read from the rule in code, never written twice: "5 questions. 4 right makes ×4 solid." That sentence is exactly true of every such round, whatever came before (Mechanics, The Math round aimed at one table).
- The steps to solid sit under the heading as four small marks, and one fills at each right answer that counts.
- After a wrong answer the nudge shows, and the button that is there today, "Practice the x4 table", still opens Drill with that row ringed.
- It ends at solid ("×4 is solid! ×6 is open now."), after the last question, or at the miss that puts solid out of reach for this round, so he is never made to finish a round he can no longer win. A round that ends short says how many more right answers will do it and offers "Drill the ones I missed (2)" first, "Go again" second.

### 7. Three children walk it

- **He knows ×2 already.** List, Drill (a quiet button), 13 of 13: "The whole table, in one go." Make ×2 solid: four right in a row. Seventeen answers, two screens, no piece of the ladder ever shown to him.
- **×4 is new.** Learn, then Fill the whole table: 9 placed, 4 missed (7, 8, 9 and 12). The picture now knows where he is. Next step: Drill rows 0 to 3 (4 of 4, "Rows 0 to 3 are yours"), rows 4 to 6, then 0 to 6 together ("More than half the table"). Then the hard piece: Fill rows 7 to 10, Drill rows 7 to 10, then 0 to 10 together; Drill 11 and 12; then 0 to 12, the whole table. Then Math. Eight short rounds over as many sittings as he likes, each ending on something he holds.
- **He gets stuck.** In Drill on the whole of ×7 he misses three rows. Help appears at the third miss, before the round is over: look at the table, try Fill, or a smaller piece. Whatever he picks, the rows he got right so far are kept, and any piece he passed is already his.

## Mechanics

### What counts toward solid, and why

A table goes solid only by its own tries in Math: `right` of the last `of` counted tries (`SolidRule`, 4 of 5 for the times-tables node, `src/learn/maths/items.ts`; `triesSolid` in `src/worlds/maths/maths-flow.ts`). A try counts when the answer is right, with no hint, on a problem he has not been asked before (learn-kit/fresh). This design does not touch that rule. (A grown-up's tick opens a table, `setOpenTables`; in the code read it does not make one solid.)

| Where | A right answer | A wrong answer | Why |
|---|---|---|---|
| Learn | nothing | nothing | he is looking, not answering |
| Fill | the row is nearly | the row is look again | choosing among tiles is recognising, and the last tiles place themselves |
| Drill | the row is know it (nearly in a round of missed rows); a passed piece is held | the row is look again | recall, but of 13 rows in table order on one screen, where counting on by the table answers most of them, and with as many goes as he likes |
| Math | the row is know it; one counted try for the table | the row is look again; one try that did not count | one fact at a time, out of order, either way round (a × 4 and 4 × a), nothing shown, one go |

Why Math stays the one place a table goes solid:

1. **Solid should mean he knows the fact anywhere.** Drill shows the table in order; a child can pass it by adding 4 each time. Math asks 7 × 4 cold between other facts. Only the second shows the fact has been learned and not the pattern followed (transfer).
2. **Practice has to be safe.** If Drill could make a table solid, every Drill would be a test, and "Drill the ones I missed" and "Start again" would be ways to game it that had to be policed. Because Drill counts for nothing, it can offer every help.
3. **One rule in one place.** Every node of the maths graph goes solid the same way; the list's words (mw-g2cslw4.26) read the rule from the code. A second road to solid would be a second rule to explain to a child.
4. **The cost of B is a trip to another screen, and the design pays it:** one tap, aimed at the one table, five questions.

**One change to today's counting (still to be confirmed by the Governor).** Today a Drill or Fill round's first miss writes one try that did not count into the table's tries (`recordTableMiss`), so practice can push solid further away and can take a solid table back to learning. The path cannot keep that: a Drill of 12 out of 13 would invite him to Math and, by the same miss, move the goal away from him. Under this design practice writes marks and nothing else. A miss is still kept, on its row, where he can see it and where the next step sends him to mend it; and a solid table that has faded is still caught, by Math, which goes on asking every open table in turn.

### The marks of a row

Each row of each table has one of four marks. They are the cells of the strip.

| Mark | Shown as | Said as | How a row gets it |
|---|---|---|---|
| new | an empty cell | New | never answered |
| look again (`missed`) | a cell with a cross | Look again | the last answer was wrong, or Not sure, anywhere |
| nearly | a half-filled cell | Nearly | right with help: placed in Fill; right in a round of missed rows; right in Math after a hint or on the second asking |
| know it (`known`) | a full cell with a tick | Know it | right from memory: a first answer in a full Drill round, or in Math with no hint |

One rule moves a mark: **a wrong answer sets look again; a right answer can only raise a mark** (new or look again to nearly or know it, nearly to know it). So a Fill never lowers a row he knows, and the only thing that lowers a row is missing it. The marks are the last word on each row, not a history.

### Pieces and the ladder

A piece is a run of rows of one table, written `[from, to]`. Four small pieces, the bites, cover the table, and the ladder is made from them by one rule: after each bite but the first comes its join with everything before it.

| Step | Rows | What it is |
|---|---|---|
| 1 | 0 to 3 | bite |
| 2 | 4 to 6 | bite |
| 3 | 0 to 6 | join |
| 4 | 7 to 10 | bite |
| 5 | 0 to 10 | join |
| 6 | 11 to 12 | bite |
| 7 | 0 to 12 | join: the whole table |

These are the Governor's own example (00:10Z), kept as given, and they are good bites: each is two to four rows, which is what a child can hold as new at once; 7 to 10 puts the three hardest rows (7, 8, 9) beside the easiest anchor (10); and 11 and 12, which lie outside the ten-by-ten most schools drill, come last. The bites are one constant, `BITES`; the ladder is computed from it, so tuning a bite is a one-line change.

### Passing, holding, joining

- **Passing.** A full Drill round passes a piece when it asked every row of the piece and missed at most the piece's allowance: none in a bite, one in a piece of seven rows or more. So the whole table passes at 12 of 13, his own number. Fill never passes a piece, and neither does a round of only the missed rows.
- **Any round can pass any piece inside it.** When a full round ends (or he leaves it), every step of the ladder is checked against that round's first answers, each on its own. A whole-table round with rows 7, 8 and 9 missed passes 0 to 3, 4 to 6, 0 to 6 and 11 to 12. This is what turns a round that went badly into news he can use: "You know 0 to 6. Next: rows 7 to 10."
- **Holding.** A passed piece is held, and what is kept is the largest pieces only: a held piece inside another is dropped. Two pieces side by side are not joined by being side by side; only a round that asks both together joins them.
- **Never lost.** A later round never removes a held piece. What he misses later shows on the rows.

Worked examples (each is a test in Story 1):

| Round | First answers | Held after |
|---|---|---|
| the whole table | all right | `[[0,12]]` |
| the whole table | row 8 missed | `[[0,12]]` (12 of 13) |
| the whole table | rows 8 and 12 missed | `[[0,10]]` |
| the whole table | rows 7, 8, 9 missed | `[[0,6],[11,12]]` |
| the whole table | rows 1, 5, 9 missed | `[[11,12]]` |
| 4 to 6, with `[[0,3]]` held | all right | `[[0,3],[4,6]]` |
| 0 to 6, with `[[0,3],[4,6]]` held | row 5 missed | `[[0,6]]` |

### The thresholds, in one constant

| Rule | A piece of 7 rows or more | A bite (2 to 4 rows) | From |
|---|---|---|---|
| Drill passes with at most | 1 miss | 0 misses | "the 12 out of 13" |
| A piece is ready for Drill with at most | 2 rows new or look again | 1 row | "all right ... or a good amount right" |
| He is struggling at | 3 misses in a round | 2 misses | where the round is no longer close |

They live together as `PATH_RULES` in the pure module of Story 1, each with a comment, and nowhere else. No screen writes a number of its own.

### The next step

The next step of a table is a pure function of what is kept (`nextStep`, Story 1). First it finds the piece he is on:

- nothing held, and fewer than three rows marked look again: the whole table;
- otherwise: the first step of the ladder that is not inside a piece he holds.

Then the first line of this table that fits is the step:

| # | The table | Next step | On the button |
|---|---|---|---|
| 1 | not open | none | (its lock line, as today) |
| 2 | solid, no row marked look again | none (Part 2 puts Time me here until the table is fast: its line 2a) | (the quiet buttons only) |
| 3 | solid, or the whole table held, with rows marked look again | Drill, those rows only | Drill the ones I missed (2) |
| 4 | the whole table held | Math, aimed at this table | Make ×4 solid |
| 5 | no row of the piece has a mark | Learn, the piece lit | Look at the table; Look at rows 4 to 6 |
| 6 | more rows of the piece are new or look again than its Fill allowance | Fill the piece | Fill; Fill rows 7 to 10 |
| 7 | anything else | Drill the piece | Drill; Drill rows 7 to 10 |

So a table nobody has touched starts at Learn; Fill comes when most of a piece is unknown; Drill when it is nearly there; Math when he holds the whole table and has nothing to mend. The same function gives the list its primary button, Carry on its words and every round's end its way forward, so the three can never disagree.

### The Math round aimed at one table

`createMathsFlow` gains an aim, `{ table }`. With an aim the flow asks no placement and plans no other node: it makes the node's own problems with only that table open (the maker it has, `makeProblems(node, { open: [table] })`, so the facts come in the generator's order, either way round, fresh ones first) and counts them through the code it has (`answerDrill`). There is one counting rule, and the aimed round is a narrower door to it.

- **Length.** At most `of` first askings (5). A problem answered wrong is put to him once more, as Math does today, and that second asking counts for nothing.
- **Ends** at solid; after the last asking; or at the miss that leaves fewer askings in the round than he needs.
- **The promise is true.** "5 questions. 4 right makes ×4 solid." Any four counted rights among the round's five askings make the table's last five tries hold four rights, whatever was there before. Both numbers are read from the node's rule.
- **Every asking in the round can count.** A try counts only on a problem he has not been asked in Math before (learn-kit/fresh), a table has at most 26 problems (13 facts, each either way round, and n × n reads the same both ways), and every Math sitting uses some up. Today the flow starts a node's ledger over only when a whole batch has no fresh problem left, so a round could hold four problems on which a right answer counts for nothing: the promise would be false and the marks under the heading would not move. So before an aimed round, when fewer than `of` of the table's problems are fresh, that table's own problems are taken off the ledger (the other tables' stay). For a times fact this costs nothing: remembering the answer is the skill.
- **Only an open table can be aimed at:** the try is the table's own only while the table is open (`maths-flow.ts`, `tabled`).
- **The answer says more.** `MathsAnswer.solid` is the node's (all of ×1 to ×12). The answer gains the table's own state: solid or not, the steps left, and the table that opened if one did, so the screen can say "×4 is solid! ×6 is open now."
- **It writes marks too,** and so does every other Math sitting that asks a times fact: the fact's row, in the table it was asked of, by the rule above.

### The steps left to solid

How far a table is from solid is one number: the fewest right answers in a row that would make it solid, `rightsToSolid(tries, rule)`, the smallest `k` for which the last `of - k` tries hold at least `right - k` rights.

| Tries (oldest first) | Steps left |
|---|---|
| none | 4 |
| right, right, right | 1 |
| right, right, right, wrong | 1 |
| right, right, right, wrong, wrong | 4 |
| right, wrong | 3 |
| right, right, right, right, wrong | 0: solid |

Two properties make it the right thing to draw, and both are tests in Story 1: **every counted right lowers it by exactly one**, so he sees each right answer move him; and a miss never lowers it. Counting the rights among the last five tries (the "2 so far" of mw-g2cslw4.26) has neither: after right, right, right, wrong, wrong it reads 3, and it still reads 3 after each of his next three right answers.

## Encouragement, and the psychology behind each choice

Each choice, what he meets, and the reason in a line. The sources are named at the foot.

| The choice | What he meets | Why |
|---|---|---|
| Four screens with less help each time | Learn, Fill, Drill, Math in that order | Help that is taken away a little at a time is how a tutor hands a skill over (scaffolding: Wood, Bruner and Ross 1976). |
| Drill is the workhorse; Learn is short, and asks as well as shows | Learn asks each new fact three times in a sitting, on the number pad | Recalling a fact strengthens it far more than reading it again (the testing effect: Roediger and Karpicke 2006). |
| The whole table may be tried first, and a round that goes badly sorts the table | "You know 0 to 6. Next: rows 7 to 10." | A test before study makes the study that follows work better, even when the test goes badly (pretesting: Richland, Kornell and Kao 2009); and nobody is made to practise what he knows. |
| Bites of two to four rows | "Drill rows 0 to 3" | A child holds about four new things at once (Cowan 2001); more than that and the load crowds out the learning (Sweller 1988). |
| Every bite is joined to all that came before | 0 to 3, 4 to 6, then 0 to 6 | New facts folded in among known ones, and practice that mixes old with new, both beat practising a block alone (incremental rehearsal, built for multiplication facts: Burns 2005; Rohrer and Taylor 2007). |
| Pass marks near 9 in 10; a smaller piece when he falls well under | 12 of 13 passes; three misses brings help | Learning is quickest when most answers are right and a few are not (Wilson and others 2019), in the stretch just past what he can do alone (Vygotsky 1978). |
| The ladder starts at the easy end; Fill comes before Drill when most is new | The first round on a hard table is one he wins | Early success is the strongest source of the belief that he can do it (Bandura 1977); mistakes are welcome once the right answer follows them (Metcalfe 2017). |
| After a miss, the table is one tap away, the missed rows lit; then the same rows are asked again | "Look at them", then "Drill the ones I missed" | An error is mended by seeing the right answer and then producing it oneself (Pashler and others 2005); look, cover, write, check is a proven way to learn multiplication facts (cover, copy, compare: Skinner and others 1989). |
| Practice can cost him nothing | A miss marks a row; no number goes down | Losses weigh about twice what gains do (Kahneman and Tversky 1979), and worry uses up the working memory arithmetic needs (Ashcraft 2002). |
| No clock on a table he is learning | No timer and no speed score from Learn to solid | Timed tests are a known cause of math anxiety (Boaler 2014). (As first written: "No clock anywhere". Part 2 adds Time me after solid, and gives its reasons under Encouragement toward fast.) |
| Praise names the work and the thing done; "not yet" for what is missing | "Rows 0 to 3 are yours." "Not yet. 4 × 7 comes back." | Praise for effort keeps a child trying after a failure and praise for being clever does the reverse (Mueller and Dweck 1998); inflated praise backfires on the children who doubt themselves (Brummelman and others 2014). |
| The strip, with solid in sight at its right-hand end | Cells filling, the line growing, four marks to solid | Effort rises as a goal comes into view (Hull 1932; Kivetz, Urminsky and Zheng 2006); progress measured against his own past, not other children, keeps him learning for its own sake (Ames 1992). |
| One large button; the other ways stay, quietly | "Carry on: ×4, rows 7 to 10" | Many equal choices stall a child (Iyengar and Lepper 2000); having the choice at all is what keeps the work his own (Ryan and Deci 2000). |
| Rounds are short and every one is a place to stop | A piece is 2 to 13 answers; a Math round 5 | Short sittings spread out beat one long one (Cepeda and others 2006); a sitting is remembered by its end, so each ends on something won (Kahneman and others 1993). |
| No coins, points or streaks are added | The picture filling in is the reward | Paying a child for what he already wants to do can undo the wanting (Lepper, Greene and Nisbett 1973). |
| Lines are spoken; a row can be heard | A tap on a row says "4 times 7 is 28" | Hearing and seeing together take less effort than reading alone (Mousavi, Low and Sweller 1995); and he reads little. |
| Solid is proved on fresh problems, out of order, either way round | Math asks 7 × 4 and 4 × 7 | What is learned shows in a new setting, not the one it was practised in (Morris, Bransford and Franks 1977; Bjork 1994). |

### The words

Rules for every line the path shows a child, held by one module of words (`path-words.ts`, Story 9) and a test:

- Short, one sentence where it can be, and spoken through the one speech engine at a round's end.
- True and exact: it names rows and counts ("11 of 13", "rows 0 to 6"). Never bigger than what happened.
- About what he did, never what he is. No "clever", no "smart".
- What is missing is "not yet" or "look again". Never "wrong", "failed", "bad", "only".
- One exclamation mark in the whole path: at solid. (Part 2 adds a second, at a table made fast.)
- American English in every shown word (Math, practice), as the rig's rule has it.

| The moment | The line |
|---|---|
| A new fact shown, in Learn | the fact, then "Now you say it." |
| The end of a sitting, in Learn | "You worked on 2 facts.", then "See if they are still there tomorrow." |
| A row right, in a round | the tick alone: praise at every answer stops meaning anything |
| A row missed, in Drill | "Not yet. 4 × 7 comes back." and the nudge |
| A missed row put right | "Got it this time." |
| A bite held | "Rows 0 to 3 are yours." |
| A join held | "0 to 6, all together. More than half the table." |
| The whole table held | "The whole table, in one go. Ready to make it solid?" |
| A round that sorted the table | "You know 0 to 6. Next: rows 7 to 10." |
| A close round | "So close: 11 of 13. Two to look at." |
| A hard round | "These are hard right now. That is how learning starts. Let's make it smaller." |
| A right answer in the aimed round | "One step closer." and a mark fills |
| A round that ends short | "3 right. 2 more will do it." |
| Solid | "×4 is solid! You earned that." and "×6 is open now." |
| He comes back and does better | "You knew 8. Now you know 11." |

Celebration grows with what was done: a tick for a row; the line and the strip's growing bar for a piece; the one full-screen flash the app already has (`SuccessFlash`, `src/features/practice/success-flash.tsx`) for solid alone (and, in Part 2, for a table made fast). All motion uses the named durations of `docs/motion.md` and stills under reduced motion.

## What is kept, and its shape

One new optional field in the maths keep (`MathsKept`, `src/worlds/maths/maths-store.ts`; the JSON under `sf-maths-keep:<profileId>` in localStorage), beside `tables` and `tableTries` and keyed the same way, by the table's number as text:

```ts
/** A row's last mark; a row never answered has none. */
export type RowMark = 'known' | 'nearly' | 'missed';

/** A run of rows of one table, both ends counted: [7, 10] is rows 7, 8, 9 and 10. */
export type Piece = readonly [from: number, to: number];

/** What practice and Math have shown of one table. */
export interface TablePath {
  /** Each answered row's mark, by the row's other factor as text ('7' is 4 × 7 in the 4 times table). */
  rows?: Record<string, RowMark>;
  /** The pieces he holds, largest only, lowest first: [[0, 6], [11, 12]]. */
  held?: Piece[];
}

export interface MathsKept {
  // ... placement, tries, tables, tableTries: as they are
  /** The path of each table, by its number as text. Absent in a keep from before the path: every row new, nothing held. */
  tablePath?: Record<string, TablePath>;
}
```

- **Old keeps still read.** `storageKeep.load` lays what is stored over an empty keep, so a keep with no `tablePath` reads as every row new and nothing held, and its `tables`, `tableTries`, `tries` and `placement` are untouched. There is no migration and no Dexie version: the keep is one JSON value.
- **A solid table with no marks** (every table made solid before this lands) draws its unmarked rows as know it: he proved the table. A row marked look again still shows on a solid table.
- **An older build still running** (a phone whose worker has not updated) reads the new keep safely: every writer today spreads the loaded keep and changes its own fields (`maths-flow.ts`, `setOpenTables`), so `tablePath` rides through untouched.
- **Written in one place.** Two functions over a `MathsKeep` in a new `src/worlds/maths/table-path-store.ts`: one sets the marks of some rows of one table, one adds held pieces. Each loads, changes one table's entry and saves in one go; no screen keeps a copy of the keep across a round.
- **Small, and never an answer.** At most 13 tables of 13 marks and a few pieces: under 3 KB. It holds no product, no name and no time, and it never leaves the phone. (Part 2 keeps times, in a value of its own: What part 2 keeps, and its shape.)
- **The steps left to solid are not kept.** They are read from `tableTries` and the node's rule each time, like the table's level today (`tableLevels`).
- **What the tutor is told** gains only the piece: "Drilling the 4 times table, rows 7 to 10". Never a product, as today.

## The progress picture

One component, the strip, drawn the same wherever a table is shown: the list, the end of a round, and later Grown-ups.

```
 0 1 2 3   4 5 6   7 8 9 10   11 12
 ■ ■ ■ ■   ■ ■ ■   ✕ ✕ ◐ ■    □  □        ◆ ◇ ◇ ◇
 ═══════════════
```

- **Thirteen cells, one for each row, in four groups** (the bites), with a wider gap between groups. The grouping is a quiet lesson of its own: the table is four small pieces.
- **A cell is a row's mark**, told by shape and sign as well as colour: empty (new), a cross (look again), half full (nearly), full with a tick (know it). The tick and the cross are the marks of mw-g2cslw4.24, from one shared file.
- **The line under the cells** runs under every piece he holds. It grows from 0 to 3, to 0 to 6, to 0 to 10, to the whole strip: the ladder is drawn as one line getting longer, with no second widget.
- **The marks at the right-hand end** are the steps to solid: `right` of them (4), filled as `right` less the steps left. They move only in Math. When the table is solid the strip takes the solid look and the word Solid stands where they were. (Part 2 puts his best time beside the word, and a bolt on each row whose fact is fast.)
- **It reads left to right as a journey:** rows, then the table held as one, then solid.
- **Words under it**, never a number the code does not hold: "You know 8 of 13. Next: rows 7 to 10."; with the whole table held, "2 more right in Math."
- **For a screen reader the strip is one image with one label** saying the same in words ("×4: 8 rows known, 1 nearly, 2 to look at, 2 new. You hold rows 0 to 6. 4 more right in Math makes it solid."). The cells are not buttons.
- **It must fit 390 px** without wrapping: 13 cells, three group gaps and the four end marks in the 326 px a list row has inside its padding. A phone-width test measures it (Story 7).
- **At a round's end** it is drawn larger with the row numbers above it, and the cells that changed in the round arrive one after another (the `quick` and `base` durations), so he watches his own answers become the picture.
- **A small key** sits once on the list, under the chips: the four cells with their words (Know it, Nearly, Look again, New).

Later, and not needed for the path (Story 12): a row he has never answered here, but whose fact he knows from its other table (row 3 of ×7, when he has answered 3 × 7 right in ×3; read from the fact's own record, which Part 2 keeps), is drawn as nearly with a small link sign, and the words gain "You know 7 of these from other tables." By ×7 only five rows are truly new, and saying so is the truest encouragement the tables offer (a head start already made keeps people going: Nunes and Drèze 2006).

## Help when he is stuck

His words name three helps: Fill, the table again, a smaller piece. Each is one tap, and they are offered when he needs them, which is not always at the end.

**In the middle of a Drill round.** At the round's struggling mark (three misses in a piece of seven or more, two in a bite) a small card comes up under the nudge, once in a round, and he may ignore it and go on:

- "These are hard right now. That is how learning starts." (spoken)
- **A smaller piece**: "Just rows 7 to 10". It is the next step of the ladder as it stands after the rows he has answered in this round are counted, so it is usually the piece where he is stuck. Not offered when he is already on a bite.
- **Look at the table**: Learn, the missed rows lit.
- **Try Fill**: Fill on the same rows.

Leaving the round this way loses nothing: the marks were written as he answered, and any piece he passed is held.

**At the end of a round**, by how it went:

| The round | The line | Primary | Quiet |
|---|---|---|---|
| Drill, passed | by what he now holds | the next step | Drill the one I missed (1), if there is one; Done |
| Drill, close (under the struggling mark) | "So close: 11 of 13." | Drill the ones I missed (2) | Look at them; Done |
| Drill, hard (at the struggling mark or over) | the hard-round line, then what he holds | the smaller piece; on a bite, Look at them | Try Fill; Drill the ones I missed (5); Done |
| Drill, a round of missed rows, all right | "Got them this time." | the next step (the full piece once more, or Math) | Done |
| Drill, a round of missed rows, some still missed | "Got 2 this time. 1 to look at." | Drill the ones I missed (1) | Look at them; Done |
| Fill, good | "Every row is filled." | Now try Drill | Fill again; Done |
| Fill, not yet | "4 rows to look at." | Look at them | Fill again; the smaller piece, if there is one; Done |
| Fill, after Show me | "Now you have seen them all." | Fill again | Look at the table; Done |
| Math, solid | the solid line, and the table that opened | the table that opened, in Times tables | Done |
| Math, short, rows missed | "3 right. 2 more will do it." | Drill the ones I missed (2) | Go again; Done |
| Math, short, no row missed (hints used) | "Try it with no hint this time." | Go again | Done |

Two rules hold across the table. The same thing that just went badly is never the primary button again: after a hard Drill the way on is smaller or easier, never "Start again". And VISION.md's line, never end a session in frustration, is kept by construction: every ending names something he holds or knows, and Done is always there.

**What help never does.** It never shows a product in Drill or in Math. The table "to look at again" is Learn, the screen the Governor chose for products, one tap away.

## Part 2: right first, then fast

The design mw-g2cslw4.32 asked for (2026-12-04; Fable 5.2 at xhigh, by the Governor's word), added to this page after the path. The code was read again at `5600b64`. The path takes a table from new to solid; this part says what comes after solid, how one fact is known apart from its table, and how Math can be held to the tables alone. Like the path, it is a design and its build stories, with no app code, and its numbers are starting points, each in one constant.

His words (Postern general, 2026-12-04 00:17Z, with a picture of Math showing a "Times tables" box in its top bar above a sharing question), cut to the asks and left as dictated:

- "can you have it where you just do the times table and it will always you know multiplication questions"
- "there should be a point where it's like okay how quickly can I do the one times table ... it's keeping track of time and it keep track of like their best score in terms of time"
- "I both interested how many right and how many you know and time and obviously you should prioritize getting it right over getting it fast but once you get it right then you should try to get it faster and faster"
- "you should keep track of how well the student knows each individual fact"
- "I'm going to give you 10 questions right from either what's solid or solid and Frontier or any ... any is probably going to be overwhelming ... or I guess you could have Frontier only ... but you know there's a setting for it"
- "how to ... encourage and make sure that the students knows it and knows it quickly and encourages them towards that"

Four things are added, and each answers one question the path could not:

| What is added | The question it answers | Where he meets it | What moves it |
|---|---|---|---|
| Focus | "Can Math ask only the tables?" | a selector in Math's heading row | he or a grown-up sets it, and it stays |
| Sets of 10 questions | "What does a focused Math ask, and from which tables?" | Math, 10 at a time | a setting: Solid only, Solid and frontier, Frontier only, Any |
| The per-fact record | "How well does he know 6 × 7, wherever it is asked, and when should it be asked again?" | the square of all his facts; what a set picks | every answer he gives from memory |
| Time me | "Now that he has it right, how fast?" | a round on a solid table, against his own best | he taps it; the app never starts a clock |

Seven ideas carry it, numbered on from the path's six:

7. **Right first, then fast.** His own sentence is the rule, and it is kept at three sizes. For a table: the clock opens only when the table is solid. For a round: more right always beats a faster time, and time is compared only between rounds that were all right. For a fact: a miss wipes its times.
8. **He asks for the clock.** The button says "Time me", in his voice. No screen starts a clock by itself, nothing counts down, no number ticks while he thinks, and no round is ever ended by time.
9. **Time can only add.** A fast answer lights a bolt on a row and may set a best. A slow answer changes nothing at all: no mark, no number, no word. Time never touches solid, a table's tries, a held piece or which table opens.
10. **One fact, one record.** 4 × 7 and 7 × 4 are one fact, known or not known wherever it is asked. The whole square from 0 × 0 to 12 × 12 is 91 facts, not 169, and saying so is true encouragement.
11. **Forgetting is met by asking again, never by taking away.** A fact he has not met for a while is not marked down. It is put first into his next set. Only his own miss lowers a mark, as in the path.
12. **Focus is a promise.** When the selector says Times tables, every question is a times fact, today and when he comes back tomorrow, until someone turns it off.
13. **Fast has an end.** A table is fast when its facts are, and then the app says so and stops asking for more. It is a line to cross, not a treadmill.

The path gains one step after Prove, and it is the only one with a clock:

| Step | Screen | What he does | What is on the screen | What it writes | What it does to solid |
|---|---|---|---|---|---|
| Speed up | Time me | answers the table's 13 facts one at a time, out of order, either way round, against his own best | no product, and no running clock | a mark for each row, each fact's record and time, the round's result | nothing |

Four things of the path are changed by this part, and each now says so where it stands: "there is no clock" (idea 5 and the row "No clock anywhere" of the encouragement table) becomes "no clock on a table he is learning"; the one exclamation mark becomes two (solid, and a table made fast); what is kept now holds times; and Story 12 (twins) reads the fact's own record. Solid's rule, the pieces, the marks and the next step up to solid are untouched.

### Four children meet it

- **His father wants the tables and nothing else.** ×1, ×2 and ×5 are solid and ×10 is open. He sets the selector in Math to Times tables. Math shows "10 questions", the chips at Solid and frontier, and Start: seven facts from the solid tables, the ones longest unasked first, and three of ×10. 9 of 10. "10 more." In the second set ×10 goes solid on its fourth counted right, and the set's end says so. The next morning Math opens on the selector still at Times tables.
- **He wants to race.** ×2 has just gone solid, and its end panel has a new quiet button, "Time me". 13 questions, no clock to watch. "All 13 right in 58 seconds. That is your time to beat." He goes again: "49 seconds. 9 faster than your best." Nine rows of the strip now carry the bolt. Two days later the last rows get theirs: "×2 is fast!" and the button goes quiet.
- **She rushes.** 10 of 13 in half a minute: "10 of 13. Get all 13 first. Then go for time." Her time is shown small and her best is the count. The next round she slows down: 13 of 13, and now she has a time.
- **He comes back after the summer.** Nothing on the list looks lost. His first sets are made of the facts longest unasked. He misses 7 × 8 and 6 × 9: a row of ×8 and a row of ×9, the tables those two were asked of, are marked look again, and Time me on those two tables waits until he has drilled the rows. Everything else moves further out on its schedule, and he is told "8 of 10. Two to look at."

## Focus: Math asks only the times tables

**Today.** A Math sitting is a plan of up to six topics with two questions each (`planDrill` in learn-kit/drill, `DEFAULT_SIZE` 6 and `DEFAULT_ITEMS_PER_NODE` 2, called from `nextQuestion` in `maths-flow.ts`). The times tables are at most one of the six: two questions in twelve at best, and none in a sitting whose plan left the node out (the Mayor's count on the bead is about 1 in 12). The box in his picture is the button `src/shell/screens/maths.tsx` puts in Math's heading row. It reads "Times tables" and opens the Times tables screen; it does not change what Math asks. He read it as a selector, which is what a box with a topic's name on it, above the questions, looks like. The design makes his reading true.

**The selector.** Math's heading row carries one control with two positions, drawn as the list's chips are (two buttons, `aria-pressed`, in a group labelled "Math asks"):

```
 ←  Math                [ All math | Times tables ]
```

- **All math** is Math as it is today.
- **Times tables** is the focus: Math asks sets of 10 times facts and nothing else. Never a division, never a word problem, never another topic's review.
- It is offered only when at least one table is open for him. With none open the heading shows today's button and the list's own sentence stands ("No table is open yet. A grown-up can open one in Grown-ups.").
- The way to the Times tables screen, which this control used to be, moves one step: with the focus on, "See the tables" is a quiet button on the set's cards; from All math it is the Home tile and "Practice the x4 table", as today. That is one tap more from an unfocused Math, and it is listed for the Governor.

**It holds.** The focus is one field of the child's maths keep (`focus: 'times-tables'`, absent for All math), so it is his and not the phone's: it survives a reload, a reopen and a week away, and his sister's Math is not changed by it. A grown-up can set it from Grown-ups > Math: Times tables as well ("Only times tables in Math"), which is where a father who "really want[s] to put focus on the times tables" will look. Both controls write the one field. The child can turn it off himself with one tap: he is led, never forced.

**What a focused Math is.** It is Math: the same screen, the same forms, Hint and Not sure, and the same counting (`answerDrill`), through the door the path's aimed round opens (Mechanics, The Math round aimed at one table). The path's aim is one table for five questions; a set is an aim at 10 facts picked from his tables. So with the focus on:

- no placement question is asked, and a placement that has not been done is still not done when he goes back to All math;
- a right answer with no hint on a first asking is a counted try for the table the fact was asked of, exactly as in any Math sitting, so a table he is learning can go solid inside a set, the next table opens, and the set's end says so;
- every answer writes its row's mark (the path's rule) and its fact's record (below);
- a missed fact is put to him once more, as Math does, and that second asking counts for nothing and is not one of the 10.

**What waits.** The reviews of his other topics are not asked while the focus is on. They are not lost: they are due, and All math takes them up when he goes back (`planDrill` reads what is due at that moment). Focus is meant for a season. Grown-ups says how long it has been on ("On since November 28"), and nothing nags.

**Built for one, shaped for more.** His words are wider than the tables ("just focus in on something"). The field holds a topic's id, so a second focus later is a line of data and a third position on the selector. Only Times tables is built: it is the one topic with facts enough to fill set after set.

**What the tutor is told.** `screenReport` gains one fact, "Focus: times tables", and the set's place ("Question 4 of 10"). Never a product.

## Sets of 10 questions, and the setting

A focused Math asks in sets of 10 questions. Ten is his number, and it is a good one: short enough to finish in two or three minutes, long enough to mix what he knows with what he is learning, and every set is a place to stop.

### What he sees

```
 ←  Math                [ All math | Times tables ]

 10 questions
 From:  [ Any ] [ Solid and frontier ] [ Frontier only ] [ Solid only ]
 Tables you know, and the ones you are learning.

 [ Start ]
 See the tables
```

- **The start card** shows once when he comes to a focused Math: the count, the setting as four chips with the kept one pressed, one line under them saying what the pressed chip means, and Start. After a set, "10 more" starts the next one at once: the card is not shown again until he leaves and comes back.
- **In a set** the heading carries "4 of 10" and nothing else is new: each question is Math's own.
- **The end card** is the path's end panel (The end of a round): one line, shown and spoken; the picture, here the square of his facts with the cells that changed arriving; the score ("9 of 10"); one primary button and at most three quiet ones.
- **Leaving in the middle loses nothing.** Every answer was written as he gave it. Coming back shows the start card and a new set.

### The setting

His four choices, with the words the list's chips already use and one added (`CHIP_LABEL` in `times-tables-list.ts`; "Frontier only" is new):

| The chip | The facts a set draws on | The line under it | What it is for |
|---|---|---|---|
| Solid only | facts of his solid tables | "Tables you know." | keeping what he has, and getting ready for the clock |
| Solid and frontier | those, and the facts of the tables he is learning | "Tables you know, and the ones you are learning." | the default: the new table folded in among known ones |
| Frontier only | facts of the tables he is learning | "Just the tables you are learning." | a push on one table; harder, and offered because he asked |
| Any | every fact from 0 × 0 to 12 × 12 | "Every table, even ones you have not met." | a child who knows more than the app has seen; too much for most |

- **A fact belongs to a table's level.** A table is solid, at the frontier (open and not solid) or not yet, as `tableLevels` reads it. A fact is solid when either of its two tables is solid (he proved 4 × 7 when he proved ×4), at the frontier when neither is solid and one is open, and not yet otherwise.
- **The setting is his, kept in his keep** (`sets`, absent is Solid and frontier, the same default as the list's chips, `DEFAULT_EXTENT`). It is changed on the start card and in Grown-ups > Math: Times tables ("Sets of 10 draw on"), and both show the one value. It is not the chips of the Times tables list: those choose which tables the list shows and are not kept, and this design leaves them alone.
- **An empty choice says why.** Solid only with no solid table shows the list's own sentence ("No table is solid yet. A table goes solid when 4 of its last 5 answers in Math are right.", `howSolid()`) and one button, "Use Solid and frontier". No setting falls back in silence.
- **Any carries its warning** where it is chosen, in Grown-ups: "Any asks tables your child has not met. For most children that is too much." On the start card it is one chip among four with its plain line.

### How the 10 are picked

One pure function, `pickSet`, from the setting, the tables' levels, the facts' records, the day and a seed (Story 16). Its rules:

1. **Mostly known, a few harder.** Under Solid and frontier a set is 7 solid facts and 3 from the frontier (`SET_RULES`: `size` 10, `harder` 3). If solid facts run at about 19 in 20 right and frontier facts at about 3 in 5 (a guess, to be tuned by watching him), that is a set he gets about 8 or 9 of, which is where learning is quickest and where a child still feels he is winning. When one side has too few facts the other fills the set, so a beginner with only ×1 open gets ten of ×1.
2. **Among solid facts, the ones that need asking come first:** those whose review is due, the longest overdue first; then those with no record yet; then those he knows but not yet fast, the longest unasked first; then the rest, the longest unasked first.
3. **Among frontier facts, the ones he is ready to prove come first:** those he has answered right before, then those he missed, then those he has never met. Math proves; a fact he has never seen is better met in Learn, Fill and Drill, and the path sends him there.
4. **No fact twice in a set,** each asked either way round, and the ten in an order, both by the seed.
5. **Each question is asked of one table,** which decides whose try it is: a solid fact of a solid table of its two, a frontier fact of an open one, and when both of its tables would do, the one later in the school order (its facts are the least practiced). So inside a set a table he is learning earns its tries on the facts that are new with it (by ×7 those are few: 7 × 7, 7 × 8, 7 × 9 and the like), and the facts it shares with a table he has proved are asked as that table's. Under Any a fact of two closed tables is still asked of the later one, and counts for nothing (below).
6. **Any is the whole square by rule 2,** with no share kept for known facts. That is why it overwhelms a beginner: most of his square has no record yet, and those facts come early.
7. **The same seed gives the same set,** so a test can name the ten.

Two rules of Math have to be kept true inside a set, and both are tests in Story 17:

- **Every first asking can count.** A try counts only on a problem he has not been asked in Math before (learn-kit/fresh), and a focused child uses a table's problems up in days (it has 26 at most). So, as the path's aimed round does for its one table, a set takes its own ten problems off the seen ledger before it starts. For a times fact this costs nothing: remembering the answer is the skill.
- **A table that is not open can gain nothing.** Under Any a set may ask 11 × 12 of a child whose ×11 and ×12 are closed. That answer writes the fact's record and nothing else: no try for a table, no try for the node, no review of the node. This needs saying because `tabled` in `maths-flow.ts` asks only whether some table is open and the item names one; today that is safe, since only open tables' problems are ever made, and a set under Any ends that. What is open stays the grown-up's.

### How a set ends

| The set | The line | Primary | Quiet |
|---|---|---|---|
| all right | "10 of 10." and, if a table went solid, the path's solid line | 10 more | See the tables; Done |
| one or two missed | "8 of 10. Two to look at." | 10 more | "Practice the x7 table" for each table missed (two at most); Done |
| three or more missed | "These are hard right now. That is how learning starts." | "Practice the x7 table", the table missed most | "A gentler set" (under Any or Frontier only: the next set is Solid and frontier, and the setting is kept so); 10 more; Done |
| the third set of a sitting | the line above that fits, then "That is 30 today. A good place to stop." | Done | 10 more |

"Practice the x7 table" is today's button (`practiceLabel`), which opens Drill with the row ringed, and it is offered only for a table that is open. Three sets is `SET_RULES.aSitting`, counted since the screen was opened and kept nowhere: short sittings spread out beat one long one, and the app says so by where it puts the big button, not by stopping him.

## How well he knows each fact: the per-fact record

The path keeps a mark for each row of each table. A mark is the last word on a row of one table: it knows nothing of when, of how often, of how fast, or of the same fact in its other table. The per-fact record holds those four things, and nothing a mark already holds.

### What a fact is

A fact is two factors, whichever way round they are asked: 4 × 7 and 7 × 4 are one fact, kept under `4x7` (the smaller factor first). From 0 × 0 to 12 × 12 that is 91 facts. One memory serves both ways round, so practice on one is practice on the other; it does not serve 28 ÷ 7, which is why division stays out of the focus. Three things follow:

- An answer to 7 × 4 in ×4's round and an answer to 4 × 7 in ×7's round write the same record.
- The path's Story 12 (twins) now reads the record: a row he has never answered in ×7 whose fact he knows from ×4 is drawn as the path says, from what he actually answered and not from ×4 being solid.
- "The whole square is only 91 facts" is true, and smaller than a child fears.

### What is kept for each

```ts
/** What he has shown of one fact, wherever it was asked. */
export interface FactKnown {
  /** His last answers to it from memory, oldest first, five at most: true for right with no help. */
  last: boolean[];
  /** Its place on the review schedule (learn-kit/graph's Schedule): the step, when it is next due, when it was last answered. */
  review: Schedule;
  /** The times of his right answers in Time me since he last missed it, in ms, oldest first, three at most. */
  ms?: number[];
  /** Set when the fast rule first holds. Only a miss takes it away. */
  fast?: true;
}
```

The schedule is the kit's own (`nextReview`, `isDue`, the steps of 1, 3, 7, 14, 30 and 60 days and then a check every 90, `STEP_DAYS` in learn-kit/graph): a kit before building. One function, `noteFact`, is the only thing that changes a record, by this table:

| Where the answer was given | A right answer | A wrong answer, or Not sure |
|---|---|---|
| Math, a first asking, no hint (a set, the aimed round, any sitting) | `last` gains a right; the review moves on as the kit's 'some' | `last` gains a miss; the review falls back as the kit's 'not' (two steps down, due tomorrow); `ms` is emptied and `fast` removed |
| Drill, a first answer in a full round | the same | the same |
| Time me | the same, and its time joins `ms`; inside the fast time the review moves on as 'well' (a step at once); `fast` is set when his last two times are both inside | the same |
| Math after a hint, or on a second asking; Drill in a round of missed rows, or after a look at the playground | nothing: he was helped, so it is not yet recall | as a miss anywhere |
| Fill, Learn, the playground | nothing | nothing: choosing a tile is not recalling |

Two rules complete it:

- **Right today counts once.** A right answer moves a fact's review on only when the fact is due, or has no record. Five rounds in one afternoon cannot push a fact out to a month. Climbing the steps takes right answers on separate days, which is what knowing it for good means. A miss always counts.
- **The fast time** of a fact is three seconds to think and half a second for each tap its answer needs, Check among them (`FAST_RULES`: `think` 3000, `tap` 500, `inARow` 2): 4 seconds for 6, 4.5 for 28, 5 for 144. About three seconds is the mark teachers use for a fact known by heart (Van de Walle 2004), and the taps are not thinking. A fact is fast when two right answers in a row in Time me were each inside its fast time.

### The four levels of a fact

Read from the record by one pure function, `factLevel`, and never stored:

| Level | Said as | When |
|---|---|---|
| new | New | no record |
| look again | Look again | his last answer from memory was a miss |
| know it | Know it | his last answer from memory was right |
| fast | Fast | know it, and `fast` is set |

There is no "nearly" here. Nearly is the path's word for right with help, and help writes nothing to a fact. So after a miss and then a helped right, the row's cell on the strip is nearly and the fact's cell on the square is still look again, until he gives it cold. Each picture is true of its own question: where he is on this table, and what he can recall anywhere.

### How it fades, and how it is reviewed

Memory fades, and the app does not pretend to know by how much. So nothing is marked down by the calendar. What the calendar does is choose what is asked:

- Each fact has a day it is next due. A set puts due facts first (the rule above), so what has waited longest is met first.
- Right, and it moves further out, a step for two rights running or for one fast one: tomorrow, then 3 days, a week, two weeks, a month, two months. Missed, and it is due tomorrow, two steps back, and its row is marked look again by the path's own rule.
- After a long time away everything is due, and he is not told so. No count of what is owed is shown to a child: it would be a debt, and a debt is a reason not to open the app. His sets are simply made of the oldest facts until they are met. Grown-ups may show the count.
- A keep from before this lands has no records. Every fact of a solid table then reads as "no record yet" and is asked early in his first sets, which is the review those tables were owed anyway.

### How it feeds solid

It does not change the rule for solid (4 of 5 counted tries of the table's own, in Math). It changes what Math asks: a set is built from the facts that need asking, so a solid table that has faded is caught within days, by Math, in the ordinary course of a set, where the path could only say that Math "goes on asking every open table in turn". When Math catches it the path's next step takes over: the rows are marked, and the way on is "Drill the ones I missed".

And it gives a solid table somewhere to go. A table is **fast** when at least 12 of its 13 facts are fast (the path's own allowance of one, `FAST_RULES.allow`). That is read, never stored (`tableFast`).

### How it feeds the progress picture

- **The strip** (The progress picture) gains one sign: a row that is know it and whose fact is fast carries a small bolt in its full cell. It is a sign and not a colour, so no two states differ by colour alone. Where a solid table's strip says Solid, his best time now stands beside it, and a fast table says "Solid and fast".

```
×2   Solid · best 41 s
 0 1 2 3   4 5 6   7 8 9 10   11 12
 ★ ★ ★ ★   ★ ■ ★   ■ ■ ★ ★    ★  ★          (★ here stands for the full cell with its bolt)
 ═════════════════════════════════
 10 of 13 are fast.
 [ Time me ]
 Learn    Fill    Drill
```

- **The square** is new: all his facts in one picture, the multiplication square every classroom has on its wall, with a mark in each cell where the wall chart has a product. The notes on it follow the drawing.

```
      0  1  2  3  4  5  6  7  8  9 10 11 12
  0   ★  ★  ★  ★  ★  ★  ■  □  □  □  ★  □  □
  1   ★  ★  ★  ★  ★  ★  ■  ■  □  □  ★  □  □
  2   ★  ★  ★  ★  ■  ★  ■  ✕  □  □  ★  □  □
  3   ★  ★  ★  ■  ■  ■  □  □  □  □  ■  □  □
  ...
 You know 34 of the 91. 21 are fast.
```

- 13 rows and 13 columns, 0 to 12, and both halves drawn: the cell for 4 × 7 and the cell for 7 × 4 are the one fact and fill together, so he sees his knowledge double across the diagonal.
- A cell is the fact's level, by shape and sign: empty, a cross, full, full with a bolt. It shows no product. This is a picture of what he knows, not a study chart; the products are in Learn.
- The words under it count facts, not cells: "You know 34 of the 91. 21 are fast."
- The cells are not buttons: 14 columns in a phone's width leave a cell about 23 px, under the size a finger needs. The facts to look at are listed under the words instead, as buttons of full size, six at most ("Look again: 7 × 8, 6 × 9"). Each opens its table in Drill with the row ringed, as "Practice the x7 table" does today, when that table is open.
- It is reached from the Times tables list by one quiet button in the heading's row, "All my facts", and it is the picture on a set's end card, where the cells that changed in the set arrive one by one.
- For a screen reader it is one image with one label that says the same in words.
- It must fit 390 px: 14 columns, the heading column among them, in the 326 px a screen has inside its padding. A phone-width test measures it (Story 23).

## Time me: timed rounds and best times

### When the clock starts

Never before accuracy, and that is held by where the button is drawn, not by a warning:

- **The table is solid.** He has proved it cold in Math. Until then no screen of that table shows a clock, a time or the words "Time me". Learning a table and racing it are different work, and a clock on a child who is still working a fact out teaches him only that he is slow.
- **No row of it is marked look again.** A row he is mending is not put against the clock. The table's next step is "Drill the ones I missed" until it is mended, and then Time me comes back.
- **He taps it.** Time me is his button, the table's next step once it is solid and has nothing to mend, and a quiet button on a fast table. No round becomes timed by itself.
- **A grown-up has not switched it off.** Grown-ups > Math: Times tables has "Time me" (on unless switched off). Off, there is no clock, no time and no best anywhere for that child, and nothing else changes.

### The round

```
 ←  The 4 times table

 Time me
 13 questions. Right first, then fast.
 Your best: 13 of 13 in 47 seconds.

 [ Go ]
```

- **The ready card** says what is coming, the rule, and his best if he has one, and is spoken once. The clock has not started.
- **13 questions:** the table's 13 facts, each once, out of order, either way round, one at a time and large, as Math asks them. Not the table in order as Drill shows it: there a child can count on by the table, and counting on is exactly what speed is meant to replace.
- **Answered on the number tiles,** by taps, with Check and Not sure. No voice bar (a recognizer's wait is not his) and no Hint (these are facts he knows; Not sure is still an answer, so he is never stuck).
- **Time is measured for each answer, not for the round.** The time of an answer runs from the moment its question is drawn to his Check. Between questions no time runs. A right answer shows its tick for a moment (the `quick` duration) and the next question comes by itself; a miss shows "Not yet." and the nudge, and waits for his Next, so reading a nudge costs him nothing. The round's time is the sum of its 13 answers.
- **No clock is drawn while he thinks.** There is a small still sign that the round is timed and the count "4 of 13". The time is told at the end. A running number is one more thing to watch, and watching it is not multiplying. So no timer runs in the code either: the round reads the clock twice for each answer, and nothing is left ticking on a phone whose screen has gone dark (pwa best practices, topic 11).
- **Being away is a pause.** If the page is hidden while a question is up (a call, the screen locking), that question's time is thrown away and the question is drawn again when he is back. An answer that takes longer than 20 seconds counts as 20 (`TIMED_RULES.cap`).
- **A miss shows no product,** as in Drill, and a missed fact is not asked again inside the round. The round's end leads to Drill on the missed rows, where the playground's "Visualize it" also lives.
- **Three misses put the clock away** (`TIMED_RULES.awayAt`, the path's struggling mark for a whole table). The round ends there, kindly: "Let's put the clock away for now. 3 to look at." and the way on is "Drill the ones I missed (3)". No time is kept for it. A solid table with three misses in a round has faded, and he is learning it again: this is the "no pressure on a child who is still learning a fact" of the story, kept by the round itself.

### What it writes, and what it cannot touch

Each answer writes its row's mark (right is know it, a miss or Not sure is look again: the path's rule) and its fact's record (the table above). The round's end writes its result. **It writes no try.** Time me is practice, on the Times tables screen, beside Learn, Fill and Drill, and by the path's first idea practice can make nothing solid and take solid from nothing. A slip against the clock costs a mark on one row, which the next step mends. The screen that proves is never timed, and the screen that is timed proves nothing.

### The result, and which round is the best

A round's result is three numbers: how many right, of how many, in how long. He is "interested [in] how many right ... and time", and so is the child, in that order:

1. **More right beats faster.** A round of 13 of 13 in 60 seconds is better than 12 of 13 in 30.
2. **Among rounds that were all right, less time is better.**
3. **Below all right, time decides nothing.** Two rounds of 12 of 13 are equal, and the earlier one stands.

So until he has a round with every answer right, the only way to a new best is one more right. After it, the only way is faster with every answer still right. Rushing cannot pay at any point. That is his sentence, "prioritize getting it right over getting it fast but once you get it right then ... faster and faster", written as a comparison (`betterRun`, Story 20).

### How a best is shown

- **On the list:** beside Solid on the table's row, "best 41 s". Before his first all-right round it is the count, "best 12 of 13".
- **On the ready card:** "Your best: 13 of 13 in 41 seconds."
- **At the round's end,** on the path's end panel: the line; the table's strip with this round's bolts arriving; the result ("13 of 13 · 41 seconds"); under it his last five rounds as plain numbers with the best one bold ("52 · 47 · 49 · 44 · **41**"), so that he sees his own line going down even on a day he does not beat his best; then the buttons.
- **Times are whole seconds** ("41 seconds"; "1 minute 12 seconds" past 90), with a tenth shown only when two times being compared would read the same.
- **Only his own.** Never another child's time, never a time for his age, never a rank. Two children on one phone each have their own, and neither sees the other's.

### How a best is celebrated

Celebration grows with what was done, as in the path:

| What happened | What he meets |
|---|---|
| a fact turned fast | its cell gets the bolt as the strip is drawn; after the round, "7 × 8 is fast now." (the fact, never its product), for two facts at most |
| a round, all right, not a best | the line and the five numbers |
| a new best | the time counts up to its number (the `slow` duration, still under reduced motion), then the line, spoken |
| the table made fast | the full-screen flash the app keeps for solid (`SuccessFlash`), "×4 is fast!", and Time me goes quiet on that table |

### When it is over

A table that is fast is finished. The list says "Solid and fast", its best time stays, Time me becomes a quiet button for a child who likes it, and the table has no next step. The app does not ask for a faster time than fast: once every fact comes inside its three seconds, more speed buys no more freedom of mind, and a race with no end only ever ends in a round he did not win.

A table can be solid for good and never fast. Nothing waits on fast: not the next table, not Carry on, not solid. A careful child who never taps Time me loses nothing but the bolts.

### The next step, with Time me in it

One line is added to the path's table (Mechanics, The next step), between its lines 2 and 3, and the line before it is narrowed:

| # | The table | Next step | On the button |
|---|---|---|---|
| 2 | solid, no row marked look again, and fast (or Time me switched off) | none | (the quiet buttons only) |
| 2a | solid, no row marked look again, not yet fast | Time me | Time me |

Carry on is unchanged: it is still the open table that is not yet solid. Learning the next table comes before speeding an old one.

## Encouragement toward fast, and the psychology behind each choice

Each choice of this part, what he meets, and the reason in a line. The sources are at the foot, with the path's.

| The choice | What he meets | Why |
|---|---|---|
| Speed is worth having at all | A step after solid | A fact that comes at once costs no working memory, and that memory is what the harder problem needs (LaBerge and Samuels 1974; Logan 1988; Sweller 1988); quick recall of the facts is what the national panel asks schools for (National Mathematics Advisory Panel 2008). |
| Right first: no clock before solid | No "Time me" on a table he is learning | A skill is learned in order: first accurate, then fluent (the instructional hierarchy: Haring and Eaton 1978). Speed practice helps a child who is already accurate and does little for one who is not (Burns and others 2010). |
| He asks for the clock | The button says "Time me" | Timed tests set on a child are a known cause of math anxiety (Boaler 2014); the same clock, chosen, is a game. Choice is what keeps the work his own (Ryan and Deci 2000). And timed practice does build fluency (explicit timing: Van Houten and Thompson 1976; Codding, Burns and Lukito 2011). |
| Nothing counts down and nothing ticks | A still sign and "4 of 13" | Pressure takes up the working memory arithmetic runs on, and takes most from the children who have most of it (Beilock and Carr 2005; Ashcraft 2002). |
| More right beats faster | "10 of 13. Get all 13 first. Then go for time." | Told only to hurry, people trade accuracy for speed (Wickelgren 1977). The comparison makes that trade impossible to win. |
| He races himself | "Your best: 47 seconds." | A goal that is his own, exact and just out of reach is the kind that lifts performance (Locke and Latham 2002); a personal best keeps a child working where a ranking stops all but the first few (Martin 2006; Ames 1992). |
| He sees his own line | The last five times, the best bold | Children who chart their own times get faster (detect, practice, repair: Poncy, Skinner and O'Mara 2006), and a line going down is news even on a day with no best. |
| Time can only add | A slow answer changes nothing | Losses weigh about twice what gains do (Kahneman and Tversky 1979). No word of the app says "slower". |
| Three misses put the clock away | "Let's put the clock away for now." | The work should fit the stage he is at (Burns and others 2010); a child who is missing facts needs the table, not a stopwatch. |
| Fast has an end | "×4 is fast!" and the button goes quiet | A goal that can be reached is worked for; one that moves away each time it is reached is given up (Locke and Latham 2002). A sitting is remembered by its end (Kahneman and others 1993). |
| No coins or points for speed | The bolt and the time are the reward | Paying a child for what he already wants to do can undo the wanting (Lepper, Greene and Nisbett 1973). |
| One fact, either way round | 91 facts, and the square filling across its diagonal | The two orders of a multiplication share one memory (Rickard, Healy and Bourne 1994), and a head start already made keeps people going (Nunes and Drèze 2006). |
| What fades is asked again, further apart each time he knows it | Old facts first in a set; no count of what is owed | Recall spaced out over growing gaps is what makes memory last (Landauer and Bjork 1978; Cepeda and others 2006). |
| Right today counts once | A fact climbs by days, not by rounds | Many repeats in one sitting feel like learning and do not last (Bjork 1994). |
| A set is mostly known with a few harder | 7 and 3 | New facts folded in among known ones are learned best (Burns 2005), mixing tables beats one at a time once each has been met (Rohrer and Taylor 2007), and about 85 in 100 right is where learning is quickest (Wilson and others 2019). |
| Focus is offered, holds, and is his to leave | The selector | Many answers to few facts is what brings them to speed; two in twelve does not. The choice stays his (Ryan and Deci 2000). |
| A third set ends on Done | "That is 30 today. A good place to stop." | Short sittings spread out beat one long one (Cepeda and others 2006). |

### The words of part 2

The path's rules for words hold (The words): short, true, exact, about what he did, spoken, and "not yet" for what is missing. Three are added: no line says "slow" or "slower"; a line that names a fact never gives its product; and the second exclamation mark of the whole design is at a table made fast.

| The moment | The line |
|---|---|
| The ready card | "13 questions. Right first, then fast." |
| His first round with every answer right | "All 13 right in 52 seconds. That is your time to beat." |
| Not all right | "11 of 13. Get all 13 first. Then go for time." |
| More right than his best, not yet all | "12 of 13. One more than your best." |
| A new best time | "41 seconds. 6 faster than your best." |
| All right, close to his best | "43 seconds. 2 off your best." |
| All right, further off | "All 13 right in 50 seconds. Your best is 41." |
| A fact turned fast | "7 × 8 is fast now." |
| The clock put away | "Let's put the clock away for now. 3 to look at." |
| The table made fast | "×4 is fast! Every fact, right away." |
| He comes back and does better | "Last time 47 seconds. Today 41." |
| A set, all right | "10 of 10." |
| A set with one or two missed | "8 of 10. Two to look at." |
| The third set of a sitting | "That is 30 today. A good place to stop." |
| Under the square | "You know 34 of the 91. 21 are fast." |
| The facts to look at, under the square | "Look again: 7 × 8, 6 × 9" |

## What part 2 keeps, and its shape

The keep gains three small settings, and the day the focus was turned on. Everything this part records goes in one new value of its own.

```ts
/** Which tables a set of 10 draws on: the list's three extents and one more. */
export type SetPool = Extent | 'frontier';

export interface MathsKept {
  // ... as it is, with the path's tablePath
  /** The one topic Math asks while this is set; absent is all of Math. */
  focus?: 'times-tables';
  /** What a set of 10 draws on; absent is 'solid+frontier'. */
  sets?: SetPool;
  /** false when a grown-up has switched Time me off; absent is on. */
  timing?: false;
  /** The day the focus was last turned on (ms since the epoch), for the line in Grown-ups. */
  focusSince?: number;
}

/** One round of Time me that ran to its end. */
export interface TimedRun {
  right: number;
  of: number;
  /** The sum of his answer times, in ms. */
  ms: number;
  /** When it ended (ms since the epoch). */
  at: number;
}

/** A table's rounds of Time me: the best by betterRun, and the last five, oldest first. */
export interface TableTimes {
  best: TimedRun;
  runs: TimedRun[];
}

/** The value under sf-maths-facts:<profileId>: what he has shown of each fact, and each table's times. */
export interface FactsKept {
  /** By the fact's key ('4x7'). A fact never answered from memory has no entry. */
  facts: Record<string, FactKnown>;
  /** By the table's number as text. A table never timed has no entry. */
  times: Record<string, TableTimes>;
}
```

- **Why a value of its own.** `createMathsFlow` loads the keep once, holds that copy for as long as it lives and saves it whole at every answer (`load` and `save` in `maths-flow.ts`). The path met this in its Story 2. The records are written from three screens (Math, Drill, Time me). In a value of their own, written by load, change, save at each answer and held by nobody, they cannot be wiped by a stale copy and they do not ride along on every save of the keep. About 14 KB when every fact has a record (91 records of about 150 bytes of JSON each, counted by hand from the shape above).
- **The three settings are the keep's,** because they are the child's and are read where the keep is read. The same trap applies to them: a setting changed while a flow lives would be undone by the flow's next save. So the Math screen is keyed by the focus and the setting (a change makes a new flow, and the old one is dropped before it can save), and Grown-ups writes them while Math is not on the screen.
- **Old keeps and old builds.** A keep with none of these fields reads as All math, Solid and frontier, Time me on. A phone with no facts value reads as no records and no times. An older build still running spreads the keep it loaded and never reads the new value, so both ride through it untouched.
- **Written in one place.** `src/worlds/maths/fact-store.ts`: `noteAnswers` (some answers at once, each through `noteFact`) and `noteRun` (a round's result into a table's times, by `betterRun`). No screen changes a record by hand.
- **Never an answer, and it holds times now.** The path said its keep "holds no product, no name and no time". The first two still hold for everything here. Times are now kept: how long his right answers took, when each fact was last asked and when it is next due. They never leave the phone.
- **The backup.** A child's maths progress is not in the JSON backup today (the held bug mw-g2cslw4.35: the keep and the graph are in localStorage, which `import-export.ts` does not read). The new value has the same gap, and that bug's fix should name `sf-maths-facts:` beside the other two keys.
- **What the tutor is told:** "Focus: times tables", "Question 4 of 10", "Timing himself on the 4 times table". Never a product, and not his times.

## What changes in the open stories and the held slices

| Story | Fits? | What changes |
|---|---|---|
| mw-g2cslw4.20 (answer pad) | yes | Nothing. A piece of four rows with the pad under it is the layout this story makes room for. |
| mw-g2cslw4.21 (Drill: right and wrong plain on the row) | yes | A missed row shows its mark and the word, and no product: the code's rule today, kept on purpose (Drill is where tutor links land). The story's example banner, 'Not quite: 0 × 2 = 0', would show one and is not to be built; the banner is "Not yet. 0 × 2 comes back." and the nudge. The row states keep the names `right` and `missed`, which the strip's cells match. |
| mw-g2cslw4.22 (Fill: pinned tray) | yes | Nothing. On a piece the tray holds two to four tiles. |
| mw-g2cslw4.23 (Fill: drag) | yes | Nothing. A drop is a placement, so it marks the row as a tap does. |
| mw-g2cslw4.24 (colour and symbol) | yes | The tick and the cross, their colours and their spoken words go in one file of their own (`src/worlds/maths/table-marks.tsx`), added to its files, because the strip draws the same marks and must not reach into the two screens. If it lands without that, Story 7 lifts them out. |
| mw-g2cslw4.25 (missed for the round; Drill the ones I missed) | yes: the path stands on it | In Fill a missed row shows its product and its tile leaves the tray, as written; in Drill it shows none. 'The table's standing is recorded as today' holds until Story 5, which stops practice writing a try; .25 adds no write of its own. A round of only missed rows must be tellable from a full round (one flag in the screen's state): its rights are marked nearly and it passes no piece. The round's end it builds (the count, the button, 'All done!') is the place Stories 9 and 10 put the picture and the next step, so it is one small component in each screen, not markup inline. |
| mw-g2cslw4.26 (the list says what a table needs) | yes | The count. Its bead words it '2 so far' (the story is being built as this is written; what it lands was not read). A count of rights so far can stand still through four right answers (Mechanics, The steps left to solid); Story 7 makes the words 'N more right in Math' from `rightsToSolid`, still read from the rule. The sentence under an empty Solid only list stays. |
| mw-g2cslw4.27 (held: Make x<N> solid) | replaced by Stories 3 and 4 | The length comes from the rule (`of`), not 'a set length'; the round also ends when solid is out of reach; the answer carries the table's own state; marks are written. The button is on every open table that is not solid and becomes the primary one when he holds the whole table. |
| mw-g2cslw4.28 (held: next-step nudges) | replaced by Stories 8, 9 and 10 | One function gives every next step; the thresholds follow the piece's size; help comes in the middle of a round as well; the endings are the table above. |
| mw-g2cslw4.29 (held: parts of a table) | replaced by Stories 1, 5 and 6 | The ladder is the cumulative one of his 00:10Z word, computed from four bites. Any full round can pass any piece inside it; what is kept is the largest held pieces, not a list of done steps; there is no row of part chips: the strip's line is the ladder, and the next step opens the piece. |
| mw-g2cslw4.30 (held: progress strip) | replaced by Stories 2 and 7 | Four marks, not three (nearly is new); Math feeds the marks as well as Drill and Fill; the line for held pieces; the end marks are the steps left to solid. |
| mw-g2cslw4.8 (held: the demo) | yes | Its walk should be the path: Story 11 writes it. |
| mw-g2cslw4.16 (held bug: the wrong-answer button and a table not open) | yes | Nothing. The aimed round is only ever offered on an open table. |

Part 2 adds to the table:

| Story | Fits? | What part 2 changes |
|---|---|---|
| mw-g2cslw4.20 (answer pad) | yes | Time me answers on the same tiles with the voice bar not drawn. If .20 leaves no way to leave the bar out, Story 21 adds one prop to `DoForm`. |
| mw-g2cslw4.26 (the list says what a table needs) | yes | Its line stays for a table he is learning. A solid table's row gains his best time and how many facts are fast (Stories 21 and 22). |
| mw-g2cslw4.27 (held: Make x<N> solid) | replaced by the path's Stories 3 and 4 | The aim those stories build is what a set rides on: Story 17 widens it from one table to a set of 10. |
| mw-g2cslw4.30 (held: progress strip) | replaced by the path's Stories 2 and 7 | The strip gains one sign, the bolt (Story 22), and the square is a second picture beside it (Story 23). |
| mw-g2cslw4.16 (held bug: the wrong-answer button and a table not open) | matters more | Under Any a set asks facts of tables that are not open, so "Practice the x11 table" can be offered for a closed table more often. The set's end card and the square offer a table only when it is open (Stories 18 and 23); the button after a single wrong answer is that bug's to mend. |
| mw-g2cslw4.34 (a phone spec joins by its name) | yes | If it has landed, Story 26 adds no line to `playwright.config.ts`. |
| mw-g2cslw4.35 (held bug: maths progress is not in the backup) | wider | The new value `sf-maths-facts:<profileId>` has the same gap, and the fix should carry it with the keep and the graph. |
| mw-g2cslw4.39 (held bug: a second asking lost on leaving Math) | the same loss, no worse | A set left in its middle by "Practice the x7 table" ends there: its answers were written, its count is gone, and the start card shows on his return. |
| the playground (`docs/times-tables-playground.md`) | yes | "Visualize it" is not drawn inside Time me (a look in the middle of a timed round would be a pause with the answer on it); it is offered after a miss in a set, as in any Math, and in the Drill that Time me's end leads to. A right answer after a look writes nothing to a fact (Story 24), which is the playground's own Story 7 seen from the fact. |

## Build stories

Thirteen stories, each sized for one Sonnet session at high effort. Stories 1 to 3 touch no file that mw-g2cslw4.20 to .26 name or have changed (the docs aside, which union-merge) and can start now. The rest wait on the stories whose files they share, as the Land Rush overlap guard would hold them anyway. A new phone spec used to have to be added to a hand list in `playwright.config.ts`, a file .20 and .22 both had to change, so every story here but the last puts its shots in the times tables phone spec, which is already there (since mw-g2cslw4.34 a phone spec joins by being a file in `tests/e2e/phone/`, and that spec is `tests/e2e/phone/times-tables.spec.ts`). Stories 4 and 9 are the heaviest: if one runs long, the part to hand back as a story of its own is the list's button and its scenario (Story 4) or the help card in the middle of a round (Story 9). Every story that shows a child new words adds its file to the `SHOWN` list of `tests/unit/american-math.test.tsx`, and every story updates the section of `docs/maths-graph.md` it makes untrue.

| # | Story | Needs | Size |
|---|---|---|---|
| 1 | The path's rules as pure code | nothing | M |
| 2 | The keep holds marks and held pieces; Math writes its marks | 1 | M |
| 3 | A Math round aimed at one table: the flow | 2 | M |
| 4 | "Make ×4 solid": the aimed round on the Math screen | 3, mw-g2cslw4.20, mw-g2cslw4.26 | M |
| 5 | Drill on a piece: marks, held pieces, no try written | 2, mw-g2cslw4.25 | M |
| 6 | Fill on a piece: marks, no try written | 5 | S |
| 7 | The strip on the list, and its words | 2, mw-g2cslw4.24, mw-g2cslw4.26 | M |
| 8 | The next step on the list, and Carry on | 4, 6, 7 | S |
| 9 | Drill's round end leads on, and help in the middle of a round | 5, 7, 8 | M |
| 10 | Fill's round end, Learn's lit rows and its way on, Math's short ending | 6, 9 | M |
| 11 | The path walked at phone size | 10 | S |
| 12 | Later: twins, from the facts he knows (revised by Part 2) | 9, 22 | S |
| 13 | Later: Grown-ups sees each table's strip | 7 | S |

### Story 1: The path's rules as pure code

`src/learn/maths/times-table-path.ts`: `BITES`, the ladder made from them, `PATH_RULES` (the three thresholds), `raiseMark` (the one rule that moves a mark), `holdFromRound` (the pieces a round's first answers pass, merged into what is held), `nextOnLadder`, `rightsToSolid`, `nextStep`, and the counts the words need. Data and pure code: no React, no storage, no screen words beyond the step's kind and rows.

- Files: `src/learn/maths/times-table-path.ts`, `src/learn/maths/index.ts`, `tests/unit/times-table-path.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-table-path.test.ts` passes, with tests for: the ladder from `BITES` is 0-3, 4-6, 0-6, 7-10, 0-10, 11-12, 0-12, and other bites given in the test make another ladder; every row of the worked examples under Passing, holding, joining; a held piece is never removed by a later round; `raiseMark` for every pair of mark and answer; `nextStep` for every line of the table under The next step.
- AC 2: the same run holds, over every list of tries of length 0 to 5: `rightsToSolid` is 0 exactly when `triesSolid` is true, a counted right lowers it by exactly one when it is above 0, and a miss never lowers it; and a rule of 3 of 4 given in the test gives other numbers (no 4 or 5 written in the module).
- AC 3: `grep -c -i "react\|localStorage" src/learn/maths/times-table-path.ts` prints 0, and `npm run typecheck` and `npm run lint` pass.
- Size: M. Order: first; needs nothing.

### Story 2: The keep holds marks and held pieces; Math writes its marks

`MathsKept.tablePath` as drawn under What is kept; `src/worlds/maths/table-path-store.ts` with the two writers and one reader; and in `maths-flow.ts`, every graded times fact that carries a table writes its row's mark (wrong: missed; right with no hint on a first asking: known; right after a hint or on the second asking: nearly), read off the problem by `factOf`. The mark is about the fact, so it does not wait on whether the try counted (a right answer on a problem he has seen is still known). A trap: the flow holds its own copy of the keep for as long as it lives and saves that copy whole, so inside the flow the mark goes into the flow's own save (with Story 1's `raiseMark`), never through the store's writers, or the flow's next save would wipe it. The store's writers are for the practice screens, which hold no copy.

- Files: `src/worlds/maths/maths-store.ts`, `src/worlds/maths/table-path-store.ts`, `src/worlds/maths/maths-flow.ts`, `src/worlds/maths/index.ts`, `tests/unit/table-path-store.test.ts`, `tests/unit/maths-flow.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/table-path-store.test.ts` passes, with tests for: a keep in today's shape (tables and tableTries, no tablePath) reads as every row new and nothing held, and its tables and tableTries are equal before and after a write; marks written for ×4 read back through a second `storageKeep` over the same Storage; a write for ×4 leaves ×3's entry as it was; two writes one after the other both land.
- AC 2: `npx vitest run tests/unit/maths-flow.test.ts` passes, the tests already there unedited, with new ones: a right 3 × 4 asked of ×4 with no hint marks row 3 of ×4 known; a wrong one marks it missed; a right after a hint marks it nearly; a known row stays known after a hinted right; a question that carries no table writes no mark.
- Size: M. Order: after Story 1.

### Story 3: A Math round aimed at one table: the flow

`createMathsFlow({ ..., aim: { table } })` as under The Math round aimed at one table: no placement, the one node, the one table open for the maker, the counting of `answerDrill` untouched; `question()` is null when the round is over; `MathsAnswer` gains the table's own state (`table`, `solid`, `toGo`, and `opened` when a table opened); and the flow can say what its round is (`round()`: the table, the rule's `right` and `of`, the steps left), so the screen writes no number of its own.

- Files: `src/worlds/maths/maths-flow.ts`, `tests/unit/maths-flow.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/maths-flow.test.ts` passes, the tests already there unedited, with new ones: with an aim at ×4 every question is a fact of ×4, none is a placement question, and a keep whose placement was null still has it null; four counted rights make ×4 solid, the answer says so with `toGo` 0 and names the table that opened; a right after a hint does not count; the round is over after `of` first askings, at solid, and at the miss that puts solid out of reach; with a rule of 3 of 4 given in the test the round is four askings long and `round()` gives 3 and 4; an aim at a table that is not open asks nothing; a flow with no aim has no round.
- AC 2: in the same run, the keep's `tries` and `tableTries` after an aimed round equal those after the same answers to the same questions in a sitting with no aim.
- AC 3: in the same run, with all but two of ×4's problems already in the seen ledger, four right answers in an aimed round still make ×4 solid (each first asking was fresh), and a problem of ×7 that was in the ledger is still in it.
- Size: M. Order: after Story 2 (the same file).

### Story 4: "Make ×4 solid": the aimed round on the Math screen

`MathsWorld` takes an aim: the heading names the table, the promise is shown and spoken once, the steps to solid sit under the heading and fill, and when the round is over the end panel shows (solid: the line, the table that opened, a button to it; short: how many more, and "Practice the x4 table" as it is today, which Story 10 turns into the missed rows). A small held aim after the model of `times-tables-place.ts` (`src/worlds/maths/solid-round.ts`: hold, peek, clear, the button's words), taken by `src/shell/screens/maths.tsx`. The list shows "Make ×4 solid" as a quiet button on every open table that is not solid.

- Files: `src/worlds/maths/MathsWorld.tsx`, `src/worlds/maths/solid-round.ts`, `src/shell/screens/maths.tsx`, `src/worlds/maths/TimesTables.tsx`, `tests/unit/maths-world.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/unit/american-math.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/maths-world.test.tsx` passes with new tests: with an aim the heading names the table and the promise holds the rule's two numbers (a rule of 3 of 4 changes them); the marks under the heading are `right` in number and one more is filled after a counted right; at solid the status names the table and the one that opened; a round that ends short says how many more.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes with a new scenario: a tap on "Make ×4 solid" on the list lands on Math, and the first problem is a fact of ×4.
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of the aimed round and one of its solid ending, the page the window's height at 390 × 844.
- Size: M. Order: after Story 3, mw-g2cslw4.20 (it changed `MathsWorld.tsx`) and mw-g2cslw4.26 (`TimesTables.tsx`).

### Story 5: Drill on a piece: marks, held pieces, no try written

`TableDrill` takes the rows to ask (all 13 when none are given) and whether the round is one of missed rows; the held place carries both (`times-tables-place.ts`: `rows`, `fix`, tidied to rows 0 to 12 and to Drill and Fill only). Only the asked rows are drawn; the heading and the line for the tutor name the piece. Each answer writes its row's mark through Story 2's store; a full round's end, and leaving one, writes the pieces it passed (`holdFromRound`). The call to `recordTableMiss` goes: practice writes no try (Mechanics, the one change to today's counting). The tests of the one try that did not count are rewritten to the new rule on purpose, and the closing comment says so.

- Files: `src/worlds/maths/times-table-drill.tsx`, `src/worlds/maths/times-tables-place.ts`, `src/worlds/maths/TimesTables.tsx`, `tests/unit/times-table-practice.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-table-practice.test.tsx tests/unit/times-tables-place.test.tsx` passes with new tests: Drill given rows 7 to 10 draws four rows and asks only those; a clean round of 0 to 3 leaves `held` `[[0,3]]`, then clean rounds of 4 to 6 and 0 to 6 leave `[[0,6]]`; a whole-table round with rows 7, 8 and 9 missed leaves `[[0,6],[11,12]]` and those three rows missed; a right answer in a round of missed rows is nearly and the round holds no piece; a round with misses leaves `tableTries` equal to what it was; a held place keeps `rows` only for Drill and Fill and only rows 0 to 12.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes, the scenario 'A Drill run that is all right is scored and leaves the table as it was' unedited, with a new scenario for a Drill of rows 0 to 3.
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of Drill on rows 7 to 10 with a row open: the four rows and the Check button are inside the window with no scrolling.
- Size: M. Order: after Story 2 and mw-g2cslw4.25 (the same screen).

### Story 6: Fill on a piece: marks, no try written

`TableFill` takes the rows to fill: only those rows are drawn and only their products are tiles. A right placement marks the row nearly (never lowering known), a wrong one missed; Show me marks nothing. The call to `recordTableMiss` goes, as in Story 5, and its tests are rewritten on purpose.

- Files: `src/worlds/maths/times-table-fill.tsx`, `src/worlds/maths/TimesTables.tsx`, `tests/unit/times-table-practice.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-table-practice.test.tsx` passes with new tests: Fill given rows 4 to 6 lays three tiles and three rows; a right placement marks its row nearly and leaves a known row known; a wrong one marks its row missed; Show me leaves every mark as it was; a round with slips leaves `tableTries` equal to what it was; no Fill round changes `held`.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes with a new scenario for a Fill of rows 4 to 6.
- Size: S. Order: after Story 5 (the same test file and place).

### Story 7: The strip on the list, and its words

`src/worlds/maths/table-strip.tsx`: the strip as under The progress picture, from a table's marks, held pieces, tries and the rule; the marks of mw-g2cslw4.24 from their one file. On the list every open table shows it with its words, the count of mw-g2cslw4.26 becomes 'N more right in Math' from `rightsToSolid`, and the key of four cells sits under the chips.

- Files: `src/worlds/maths/table-strip.tsx`, `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-list.ts`, `tests/unit/table-strip.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/unit/american-math.test.tsx`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/table-strip.test.tsx` passes with tests for: 13 cells in four groups that follow `BITES`; one known, one nearly, one missed and ten new rows give four different `data-state` values and four different signs or shapes (no two states differ by colour alone); the line spans exactly the held pieces; the end marks are `right` in number and `right` less `rightsToSolid` are filled, and a rule of 3 of 4 changes them; a solid table draws its unmarked rows as known and a missed row still as missed; the strip is one image whose label gives the counts, what is held and the steps left, in words.
- AC 2: `npx vitest run tests/unit/times-tables-place.test.tsx` passes with new tests: an open learning table's row shows its strip and words; the words name how many more right in Math and change with the rule; a keep with no `tablePath` shows 13 new cells and no error.
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of the list with a part-filled strip; the strip's box is inside its row's box at 390 px and it is one line high.
- Size: M. Order: after Story 2, mw-g2cslw4.24 and mw-g2cslw4.26.

### Story 8: The next step on the list, and Carry on

Each open table that is not solid shows one primary button with `nextStep`'s words, which opens Learn, Fill or Drill on the piece (the held place of Story 5) or the aimed round (Story 4). Learn, Fill and Drill become the quiet buttons, their labels for a screen reader unchanged; when the next step is the aimed round, Story 4's quiet "Make ×4 solid" is not drawn a second time. Carry on, one button at the top of the list, is the next step of the open table, not yet solid, that comes last in the school order.

- Files: `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-list.ts`, `tests/unit/times-tables-place.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-tables-place.test.tsx` passes with new tests, one for each line of the table under The next step: the button's words, and where a tap lands (Learn, Fill or Drill on exactly the piece's rows, Drill on exactly the missed rows, the aimed round); Carry on names the right table when two are open and opens the same step as that table's own button; with every open table solid there is no Carry on.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes, every scenario already there unedited (the three buttons are still found by their labels).
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of the list with Carry on; a tap on it shows a round's first screen.
- Size: S. Order: after Stories 4, 6 and 7.

### Story 9: Drill's round end leads on, and help in the middle of a round

`src/worlds/maths/path-words.ts` (every line of The words, as pure functions of counts and pieces) and `src/worlds/maths/round-end.tsx` (the panel: the line, spoken once; the strip with this round's changes arriving; the score; one primary and up to three quiet buttons). Drill's endings follow the table under Help when he is stuck, and the help card comes up once in a round at the struggling mark.

- Files: `src/worlds/maths/path-words.ts`, `src/worlds/maths/round-end.tsx`, `src/worlds/maths/times-table-drill.tsx`, `src/worlds/maths/TimesTables.tsx`, `tests/unit/path-words.test.ts`, `tests/unit/times-table-practice.test.tsx`, `tests/unit/american-math.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/path-words.test.ts` passes: every line of The words is made from the counts given; no line holds 'wrong', 'failed', 'bad', 'only', 'clever' or 'smart'; only the solid line holds an exclamation mark; no line holds a product of the table it speaks of.
- AC 2: `npx vitest run tests/unit/times-table-practice.test.tsx` passes with new tests, one for each Drill line of the endings table: the line, the primary button and where its tap lands, the quiet buttons; the help card shows at the third miss of a whole-table round and at the second of a bite, once only, and its smaller piece is the ladder's next step counted from the rows answered so far; after a hard round no button says 'Start again' as the primary; the line is spoken once.
- AC 3: `npm run test:phone -- times-tables` passes and saves shots of the three Drill endings (passed, close, hard) and of the help card.
- Size: M. Order: after Stories 5, 7 and 8.

### Story 10: Fill's round end, Learn's lit rows and its way on, Math's short ending

Fill ends on the panel of Story 9 by the endings table. Learn shows each row's mark, lights the rows it was opened for (a piece, or the missed rows; the place gains `lit`, and the list's Look step and every "Look at them" now hold it), and gains its foot: the next step as the primary button (Fill on the same rows when the next step is this very look) and "I know these: Drill". The aimed round's short ending offers "Drill the ones I missed (2)" (Drill on exactly those rows) before "Go again".

- Files: `src/worlds/maths/times-table-fill.tsx`, `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-place.ts`, `src/worlds/maths/MathsWorld.tsx`, `tests/unit/times-table-practice.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/unit/maths-world.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-table-practice.test.tsx tests/unit/times-tables-place.test.tsx tests/unit/maths-world.test.tsx` passes with new tests: one for each Fill and Math line of the endings table; Learn opened with rows 7 to 10 lit marks those four rows as lit and still draws all 13; Learn's rows carry their marks in words for a screen reader; Learn's foot shows the next step and "I know these: Drill", and each lands where it says; Learn writes nothing to the keep.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes, the scenarios of Learn already there unedited, with a new one: Learn's foot leads to Fill.
- AC 3: `npm run test:phone -- times-tables` passes and saves shots of Learn with lit rows and its foot, and of a good Fill's end.
- Size: M. Order: after Stories 6 and 9.

### Story 11: The path walked at phone size

One Playwright spec that walks a table from new to solid on the built app at 390 × 844, a shot at each step: the list with Carry on, Learn and its foot, Fill, a Drill of a bite, a join, the whole table held, the aimed round, solid and the table that opened. It is the walk mw-g2cslw4.8's demo should follow, and the taps go in `docs/testing.md` beside the demo's. `docs/maths-graph.md` gains one section, The path to solid, that points here and lists the files.

- Files: `tests/e2e/phone/times-tables-path.spec.ts`, `playwright.config.ts`, `docs/testing.md`, `docs/maths-graph.md`
- AC 1: `npm run test:phone -- times-tables-path` passes and saves at least eight shots, one for each step named above.
- AC 2: `npx vitest run tests/unit/e2e-setup.test.ts tests/unit/claude-md.test.ts` passes. (AC 1 finds no test to run unless the spec is a file in `tests/e2e/phone/`.)
- Size: S. Order: after Story 10.

### Story 12: Later: twins, from the facts he knows

Read, never stored: a row with no mark whose fact he knows from its other table (row 3 of ×7 when the fact 3 × 7 is at know it or fast in the fact store of Story 15) is drawn as nearly with a link sign, and the words gain "You know 7 of these from other tables." `nextStep` is not changed by it. (Revised by Part 2. As first written a twin was a row "whose twin's table is solid"; a table goes solid on four right answers of five, which says little of any one row, and the fact's own record says exactly what he answered.)

- Files: `src/learn/maths/times-table-path.ts`, `src/worlds/maths/table-strip.tsx`, `src/worlds/maths/path-words.ts`, `tests/unit/times-table-path.test.ts`, `tests/unit/table-strip.test.tsx`
- AC 1: `npx vitest run tests/unit/times-table-path.test.ts tests/unit/table-strip.test.tsx` passes with new tests: with the facts 1 × 3, 2 × 3, 3 × 5 and 3 × 10 at know it and ×3's rows unmarked, ×3's rows 1, 2, 5 and 10 read as twins and the words say 4; a fact at look again makes no twin; a row with a mark of its own never reads as a twin; the keep and the facts are equal before and after; `nextStep` gives the same step with and without twins.
- Size: S. Order: any time after Stories 9 (it adds a line to `path-words.ts`) and 22 (which gives the strip the facts); not needed for the path.

### Story 13: Later: Grown-ups sees each table's strip

Grown-ups > Math: Times tables draws the same strip beside each ticked table, so a parent sees what the child sees.

- Files: `src/worlds/grown-ups/times-tables-row.tsx`, `tests/unit/grown-ups-times-tables.test.tsx`, `tests/e2e/grown-ups.spec.ts`
- AC 1: `npx vitest run tests/unit/grown-ups-times-tables.test.tsx` passes with new tests: a ticked table shows the strip with the child's marks; a table not ticked shows none; a tick still opens and closes a table as before (the tests already there unedited).
- Size: S. Order: any time after Story 7; not needed for the path.

## Build stories, part 2

Fourteen stories, numbered on from the path's thirteen, each sized for one Sonnet session at high effort with the test or scenario first. "The path's Story N" is one of the thirteen above. As there, every story that shows a child new words adds its file to the `SHOWN` list of `tests/unit/american-math.test.tsx`, every story updates the section of `docs/maths-graph.md` it makes untrue, and every shot but the last story's goes in `tests/e2e/phone/times-tables.spec.ts`.

Story 14 can start now. Stories 15, 16 and 20 need only part 2's own stories, so the records, the picker and the timed round can be built while the path's screens are still in the Land Rush; the screens (18, 21, 22, 23) wait on the path's stories whose files they share. The shortest way to something he can hold on his son's phone: Stories 14, 15, 20 and 21 are Time me (with the path's Stories 1 and 2, for the marks); Stories 14 to 18 are the focus and its sets (with the path's Stories 1 to 4).

| # | Story | Needs | Size |
|---|---|---|---|
| 14 | A fact's record and the fast rule, as pure code | nothing | M |
| 15 | The facts are kept; Math writes them | 14 | M |
| 16 | The set of 10: the picker as pure code | 14 | M |
| 17 | A Math round of a set: the flow, and the three settings in the keep | 15, 16, the path's 3 | M |
| 18 | Focus on the Math screen: the selector and the set's cards | 17, the path's 4 | M |
| 19 | Grown-ups: only times tables, what a set draws on, Time me on or off | 17 | S |
| 20 | Time me: the round and the best as pure code; the times are kept | 15 | M |
| 21 | Time me: the screen | 20, the path's 2, mw-g2cslw4.20 | M |
| 22 | Fast in the picture and in the next step | 21, the path's 7, 8 and 9 | M |
| 23 | The square: all his facts in one picture | 15, 18 | M |
| 24 | Drill's first answers feed the facts | 15, the path's 5 | XS |
| 25 | Grown-ups sees the times and the facts | 19, 20, 23 | S |
| 26 | Focus, a set and Time me walked at phone size | 18, 22, 23 | S |
| 27 | Later: his own pace, read from ×1 | 21 | S |

Traps found while reading, each named again in the story that meets it:

- The flow holds its own copy of the keep and saves it whole (`load` and `save` in `maths-flow.ts`), so a field of the keep changed from outside a living flow is undone at the flow's next answer. Stories 17 and 18.
- `tabled` in `maths-flow.ts` is true for any question that names a table once some table is open; it does not ask whether that table is open. Story 17.
- learn-kit's `review()` can make the times-tables node solid from its own schedule, and today it is held back only for a question that is `tabled`. A question that counts for nothing must not reach it. Story 17.
- `tests/unit/no-bare-interval.test.ts` fails on a `setInterval` under `src/`, and `tests/unit/motion.test.ts` on a raw duration. Time me needs neither: it reads a clock twice for each answer and uses the named durations. Story 21.
- jsdom has no layout and no page that hides by itself: a test sends `visibilitychange` with `document.hidden` stubbed, and every claim about fitting the window is Playwright's.
- A test of time turns its own clock (a prop, or `vi.useFakeTimers({ toFake: ['Date'] })` with `vi.useRealTimers()` in a `finally`); a test that waits on the real clock is a timing test and belongs to the list in `docs/testing.md`. None of these stories needs one.

### Story 14: A fact's record and the fast rule, as pure code

`src/learn/maths/times-facts.ts`: `factKey` (the smaller factor first), `ALL_FACTS` (the 91), `factsOfTable` (a table's 13 keys), `FactKnown`, `FAST_RULES`, `fastTime`, `noteFact` (the one rule that changes a record, over learn-kit/graph's `nextReview` and `isDue`), `factLevel`, `tableFast`, and the counts the words need. Data and pure code: no React, no storage, the clock a parameter.

- Files: `src/learn/maths/times-facts.ts`, `src/learn/maths/index.ts`, `tests/unit/times-facts.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-facts.test.ts` passes, with tests for: `factKey(7, 4)` and `factKey(4, 7)` are both `4x7`; there are 91 facts and each table has 13; every row of the table under What is kept for each (a right in Math, a miss, a right in Time me inside and outside the fast time, a helped right, Fill); a right answer to a fact that is not due leaves its `review` equal and still adds to `last`; a miss always moves it; `last` holds five at most and `ms` three; a miss empties `ms` and removes `fast`; `fast` is set by two timed rights in a row inside the fast time and not by one, and a later slow right leaves it set; `factLevel` for each of its four levels; `tableFast` at 12 of 13 and not at 11.
- AC 2: in the same run, `fastTime` gives 4000, 4500 and 5000 for products of one, two and three digits, and other `FAST_RULES` given in the test give other numbers (no 3000 or 500 written outside the constant).
- AC 3: `grep -c -i "react\|localStorage\|Date.now" src/learn/maths/times-facts.ts` prints 0, and `npm run typecheck` and `npm run lint` pass.
- Size: M. Order: first of part 2; needs nothing. It shares the barrel `src/learn/maths/index.ts` with the path's Story 1 and with Stories 16 and 20, so those four run one at a time, in any order.

### Story 15: The facts are kept; Math writes them

`src/worlds/maths/fact-store.ts`: `FactsKept` as drawn under What part 2 keeps, a `FactStore` (`load`, `save`) in memory and over a Storage (`sf-maths-facts:<profileId>`), and `noteAnswers`, which loads, puts each answer through `noteFact` and saves. `createMathsFlow` takes the store (one in memory when absent, as `fresh` is) and writes each graded times fact: the fact is read off the problem by `factOf`, a first asking with no hint is a right or a miss, and a hinted right or a second asking answered right writes nothing. `MathsWorld` gives the flow the child's own store. A trap: the write goes through `noteAnswers` at each answer, and the flow holds no copy of the facts (it must not do with them what it does with the keep).

- Files: `src/worlds/maths/fact-store.ts`, `src/worlds/maths/maths-flow.ts`, `src/worlds/maths/MathsWorld.tsx`, `src/worlds/maths/index.ts`, `tests/unit/fact-store.test.ts`, `tests/unit/maths-flow.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/fact-store.test.ts` passes, with tests for: an empty Storage reads as no facts and no times; a value that is not JSON reads the same; an answer written reads back through a second store over the same Storage; two writes one after the other both land; the value under `sf-maths-keep:` is equal before and after a write.
- AC 2: `npx vitest run tests/unit/maths-flow.test.ts` passes, the tests already there unedited, with new ones: a right 3 × 4 with no hint gives the fact `3x4` a `last` of one right and a review; a right 4 × 3 writes the same fact; a miss gives it a miss and a review due the next day; a right after a hint, and a right on the second asking, leave the record equal; a question that is not a times fact writes nothing; two flows over one store do not undo each other's writes.
- Size: M. Order: after Story 14. It shares `maths-flow.ts` with the path's Stories 2 and 3: any order, one at a time. Where the path's mark is written, the fact is written beside it.

### Story 16: The set of 10: the picker as pure code

`src/learn/maths/times-sets.ts`: `SetPool` and its four values in order, `SET_RULES`, `poolOf` (a fact's level from its two tables' levels), `factItem` (a fact as a question, either way round, asked of one table), and `pickSet` by the seven rules under How the 10 are picked. Data and pure code.

- Files: `src/learn/maths/times-sets.ts`, `src/learn/maths/index.ts`, `tests/unit/times-sets.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-sets.test.ts` passes, with tests for: a fact is solid when either of its tables is, at the frontier when one is open and neither solid, and not yet otherwise; Solid only draws only solid facts and Frontier only only frontier ones; Solid and frontier with both to hand gives 7 and 3, with no solid table gives ten frontier facts, and with no frontier gives ten solid ones; among solid facts the due come first, the longest overdue first, then those with no record, then known and not fast, then fast; among frontier facts those answered right before come first; no fact is twice in a set; a solid fact is asked of a solid table of its two and a frontier fact of an open one, the later in the school order when both would do; under Any a fact of two closed tables can be picked and carries the later of them; the same seed gives the same ten and another seed another order; a pool with no fact gives an empty set.
- AC 2: in the same run, other `SET_RULES` given in the test (a size of 6 with 2 harder) give a set of 6 with 2 from the frontier: no 10, 7 or 3 is written outside the constant.
- AC 3: `grep -c -i "react\|localStorage\|Date.now\|Math.random" src/learn/maths/times-sets.ts` prints 0.
- Size: M. Order: after Story 14.

### Story 17: A Math round of a set: the flow, and the three settings in the keep

The aim of the path's Story 3 becomes a table or a set: `createMathsFlow({ ..., aim: { set: pool } })`. With a set the flow asks no placement and plans no other node: it takes its ten questions from `pickSet` (the levels from `tableLevels`, the records from the fact store, the day from its clock, its seed), takes those ten problems off the seen ledger, and counts each through `answerDrill`, untouched but for one guard: a question whose table is not open writes no try, for a table or for the node, and puts no review to the node. `round()` says what the round is (the pool, the size, how many asked and how many right), `question()` is null when the ten first askings are done, and the answer carries the table's own state as Story 3 left it. `MathsKept` gains `focus`, `sets`, `timing` and `focusSince`, with three small writers beside `setOpenTables` (`setFocus`, `setSetPool`, `setTiming`), each of which loads, changes its own field and saves.

- Files: `src/worlds/maths/maths-flow.ts`, `src/worlds/maths/maths-store.ts`, `src/worlds/maths/index.ts`, `tests/unit/maths-flow.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/maths-flow.test.ts` passes, the tests already there unedited, with new ones: with an aim at a set every question is a times fact (`factOf` reads it), none is a placement question, and a keep whose placement was null still has it null; the round is over after ten first askings, and a question answered wrong is put once more and is not one of the ten; four counted rights to a frontier table's facts inside a set make that table solid, and the answer names it and the table that opened; with every problem of the pool already in the seen ledger, a right first asking still counts; `round()` gives the pool, the size and the tally, and a size of 6 given in the test makes the round six long.
- AC 2: in the same run, under Any, a right answer to a fact whose two tables are both closed leaves `tries`, `tableTries`, `tables` and the node's level equal, and gives the fact a record.
- AC 3: in the same run: a keep in today's shape reads as no focus, the default pool and Time me on; each of the three writers leaves every other field of the keep equal; `setFocus` on sets `focusSince` from the clock given, and off removes both.
- Size: M. Order: after Stories 15 and 16 and the path's Story 3 (it widens that story's aim).

### Story 18: Focus on the Math screen: the selector and the set's cards

`src/worlds/maths/focus-switch.tsx` (the two-position selector for the heading's row) and `src/worlds/maths/set-cards.tsx` (the start card with the four chips and their lines, and the end card by the table under How a set ends; the picture on it is the plain score until Story 23 puts the square there). `MathsWorld` takes a set aim beside the path's table aim: the heading carries "4 of 10", and the cards stand before and after the questions. `src/shell/screens/maths.tsx` reads the child's `focus` and `sets`, gives `MathsWorld` the aim, and draws the selector as the heading's action when a table is open, today's button when none is. A change of focus or of the setting remounts the screen with a new flow (the key holds both), because a living flow would save its old copy of the keep over the change. `screenReport` gains the focus and the place in the set. Leaving a set in its middle loses nothing: each answer was written as it was given, and coming back shows the start card.

- Files: `src/worlds/maths/focus-switch.tsx`, `src/worlds/maths/set-cards.tsx`, `src/worlds/maths/MathsWorld.tsx`, `src/worlds/maths/maths-report.ts`, `src/shell/screens/maths.tsx`, `tests/unit/maths-world.test.tsx`, `tests/unit/american-math.test.tsx`, `features/maths-world.feature`, `features/steps/maths-world.steps.ts`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`, `docs/what-the-tutor-is-told.md`
- AC 1: `npx vitest run tests/unit/maths-world.test.tsx` passes with new tests: with the focus on, the selector shows "Times tables" pressed, the start card shows "10 questions" and four chips with the kept one pressed, and after Start ten questions in a row are times facts; a tap on another chip is kept and changes the line under the chips; the end card shows the score, and one test for each line of the table under How a set ends gives its line, its primary button and where a tap lands; after "10 more" no start card is drawn; the third end card of a sitting has Done as its primary button; Solid only with no solid table shows the sentence and "Use Solid and frontier"; what is reported to the tutor holds "Focus: times tables" and no product.
- AC 2: `npx vitest run features/steps/maths-world.steps.ts` passes, every scenario already there unedited, with two new ones: "Focus on times tables holds when Math is opened again" (the selector set, the screen unmounted and drawn again over the same Storage, the first question a times fact) and "All math is Math as before" (the selector set back, the next question from the plan).
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of the start card and one of an end card; the heading's row with the selector is one line high at 390 px and the page is the window's height.
- Size: M, the heaviest of part 2. If it runs long, the part to hand back as a story of its own is the end card's three harder lines (three or more missed, the gentler set, the third set).
- Order: after Story 17 and the path's Story 4 (it changed `MathsWorld.tsx` and made the aim's place on the screen).

### Story 19: Grown-ups: only times tables, what a set draws on, Time me on or off

The row Grown-ups > Math: Times tables gains three controls under its ticks, each writing the keep through Story 17's writers: a switch "Only times tables in Math" with one line of what it does and, when on, the day it was turned on; "Sets of 10 draw on", four choices with the lines of the table under The setting and the warning beside Any; and a switch "Time me", on unless switched off. By the owner's rule on settings (pwa best practices, topic 32) each control has a name and a one-line hint and is hidden when it cannot act: with no table ticked the three are not drawn.

- Files: `src/worlds/grown-ups/times-tables-row.tsx`, `tests/unit/grown-ups-times-tables.test.tsx`, `tests/unit/american-math.test.tsx`, `tests/e2e/grown-ups.spec.ts`
- AC 1: `npx vitest run tests/unit/grown-ups-times-tables.test.tsx` passes, the tests already there unedited, with new ones: each control shows the keep's value and writes it; the ticks are equal before and after each write; with the focus on the row names the day; choosing Any shows the warning; with no table ticked none of the three is drawn.
- AC 2: `npx playwright test --project=chromium tests/e2e/grown-ups.spec.ts` passes, with the row opened and a shot of the three controls.
- Size: S. Order: after Story 17. It shares its files with the path's Story 13 and with Story 25.

### Story 20: Time me: the round and the best as pure code; the times are kept

`src/learn/maths/timed-round.ts`: `TIMED_RULES` (`awayAt` 3, `cap` 20000, `keep` 5), `startTimed` (a table's 13 facts once each, out of order and either way round by a seed), `shown`, `answered`, `paused`, `resultOf`, and `betterRun` (the three rules under The result, and which round is the best). The clock is a parameter everywhere. `fact-store.ts` gains `noteRun`, which puts a result into a table's `times` (the best by `betterRun`, the last five).

- Files: `src/learn/maths/timed-round.ts`, `src/learn/maths/index.ts`, `src/worlds/maths/fact-store.ts`, `tests/unit/timed-round.test.ts`, `tests/unit/fact-store.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/timed-round.test.ts` passes, with tests for: a round asks each of the table's 13 facts once and is not in the table's order; the round's time is the sum of its answers' times, and the time between an answer and the next question being shown is not in it; an answer over the cap counts as the cap; a pause throws the open question's time away and the question is asked again; the third miss ends the round with the clock away and no result; `betterRun` for more right against faster, for two all-right rounds, for two equal counts below all right (the earlier stands) and for a first round against none.
- AC 2: `npx vitest run tests/unit/fact-store.test.ts` passes with new tests: `noteRun` keeps the best by `betterRun` and the last five rounds, oldest first; a table never timed has no entry; the facts are equal before and after.
- AC 3: `grep -c "Date.now\|performance.now\|setInterval\|setTimeout" src/learn/maths/timed-round.ts` prints 0.
- Size: M. Order: after Story 15 (the store).

### Story 21: Time me: the screen

`src/worlds/maths/times-table-timed.tsx`: the ready card, the 13 questions one at a time on the number tiles (`DoForm` with its voice bar not drawn: one prop, if mw-g2cslw4.20 has not left one), Check and Not sure, the tick and the next question by itself after a right answer, "Not yet." and the nudge and Next after a miss, the pause when the page is hidden, the clock put away at the third miss, and the end: the line, the result, the last five, the buttons. Each answer writes its row's mark through the path's store and its fact through `noteAnswers`; the end writes `noteRun`. No try is written. The place gains the mode `time`; the list shows "Time me" as a quiet button on a table that is solid with no row marked look again while Time me is on, with his best beside the word Solid; and the screen tells the tutor "Timing himself on the 4 times table". The screen reads the clock through one prop (`performance.now` when absent), so no test waits on a real clock and none of these is a timing test. One test holds `TIMED_RULES.awayAt` equal to the path's struggling mark for a whole table.

- Files: `src/worlds/maths/times-table-timed.tsx`, `src/worlds/maths/ask-forms.tsx`, `src/worlds/maths/times-tables-place.ts`, `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-list.ts`, `tests/unit/times-table-timed.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/unit/american-math.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-table-timed.test.tsx` passes, the clock turned by hand, with tests for: nothing is timed before Go; a round of 13 right answers, each given 3 seconds after its question, ends on "All 13 right in 39 seconds." and time spent on the tick or on a nudge is not in it; a second, faster round says how many seconds faster and the best is the new one; a round with a miss has the count as its headline and "Get all 13 first"; the third miss ends the round with the clock put away and writes no run; a hidden page while a question is up draws it again and that wait is in no time; no text of the screen changes while he thinks (no running number); the keep's `tableTries` are equal before and after every round; each answer's mark and fact are written; a fact answered inside its fast time in two rounds running is fast.
- AC 2: `npx vitest run tests/unit/times-tables-place.test.tsx` passes with new tests: "Time me" is drawn on a solid table and not on a learning one, not on a solid table with a row marked look again, and not at all with Time me switched off; a solid table with a best shows it beside Solid; a held place keeps the mode `time` only for a table.
- AC 3: `npx vitest run features/steps/times-tables.steps.ts` passes, every scenario already there unedited, with a new one: a tap on "Time me" on a solid table shows the ready card, and Go shows a fact of that table.
- AC 4: `npm run test:phone -- times-tables` passes and saves shots of the ready card, a question and an end with a best: the question, the tiles and Check are inside the window with no scrolling at 390 × 844.
- Size: M. Order: after Story 20, the path's Story 2 (the marks) and mw-g2cslw4.20 (the tiles). It shares `TimesTables.tsx` and the place with most of the path's stories.

### Story 22: Fast in the picture and in the next step

The strip of the path's Story 7 draws the bolt on a row that is know it and whose fact is fast, and its label says how many are fast; the list's words for a solid table become "10 of 13 are fast." and "Solid and fast"; `nextStep` gains line 2a (Time me, for a solid table with nothing to mend that is not yet fast, while Time me is on), read from an input that is optional so that every test already there still passes; the list's primary button follows it, and the solid ending of the aimed round gains "Time me" as a quiet button; Time me's end becomes the path's end panel (`round-end.tsx`) with the strip's bolts arriving; `path-words.ts` gains the lines of The words of part 2, and its test's rule becomes two exclamation marks, at solid and at fast; a table made fast shows `SuccessFlash`.

- Files: `src/learn/maths/times-table-path.ts`, `src/worlds/maths/table-strip.tsx`, `src/worlds/maths/path-words.ts`, `src/worlds/maths/times-table-timed.tsx`, `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-list.ts`, `tests/unit/times-table-path.test.ts`, `tests/unit/table-strip.test.tsx`, `tests/unit/path-words.test.ts`, `tests/unit/times-table-timed.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-table-path.test.ts tests/unit/table-strip.test.tsx tests/unit/path-words.test.ts` passes with new tests: `nextStep` gives Time me for line 2a and none for a fast table or with Time me off, and gives what it gave before when the new input is absent; a known row with a fast fact has a `data-state` and a sign of its own, and the strip's label counts the fast rows; every line of The words of part 2 is made from the numbers given; no line holds "slow" or "slower"; a line that names a fact holds no product; only the solid line and the fast line hold an exclamation mark.
- AC 2: `npx vitest run tests/unit/times-table-timed.test.tsx tests/unit/times-tables-place.test.tsx` passes with new tests: the round that makes the twelfth fact fast ends on the fast line and the flash; a fast table's row says "Solid and fast" and has no primary button; a solid table that is not fast has "Time me" as its primary button.
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of the list with a solid table's strip carrying bolts and its best.
- Size: M. Order: after Story 21 and the path's Stories 7, 8 and 9.

### Story 23: The square: all his facts in one picture

`src/worlds/maths/fact-square.tsx`: the square as under How it feeds the progress picture, from the fact store by `factLevel`: 13 by 13 with its two headings, both halves drawn, four states told by shape and sign, no product, the words under it, the facts to look at as buttons, one image with one label for a screen reader. The Times tables list gains the quiet button "All my facts" in its heading's row and the place the mode `facts`; the end card of Story 18 draws the square with the cells that changed in the set arriving (the named durations, still under reduced motion).

- Files: `src/worlds/maths/fact-square.tsx`, `src/worlds/maths/set-cards.tsx`, `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-place.ts`, `tests/unit/fact-square.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/unit/maths-world.test.tsx`, `tests/unit/american-math.test.tsx`, `tests/e2e/phone/times-tables.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/fact-square.test.tsx` passes, with tests for: 169 cells; the cells for 4 × 7 and 7 × 4 have the same state, and one answer changes both; four different `data-state` values with four different signs or shapes; no cell holds a product; the words count facts ("of the 91"), and an empty store says 0; the label says the same in words; a fact at look again is listed as a button that opens its table in Drill with the row ringed, and is not listed when neither of its tables is open; six are listed at most.
- AC 2: `npx vitest run tests/unit/times-tables-place.test.tsx tests/unit/maths-world.test.tsx` passes with new tests: "All my facts" opens the square and Back returns to the list; a set's end card draws the square, and the cells of the facts answered in the set carry the mark of having changed.
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of the square: its box is inside the window's width at 390 px with no sideways scroll, and every cell is at least 20 px wide.
- Size: M. Order: after Stories 15 and 18. It shares `TimesTables.tsx` and the place with Story 21 and the path's stories.

### Story 24: Drill's first answers feed the facts

In a full Drill round each first answer goes to `noteAnswers` beside the mark the path's Story 5 writes. A round of missed rows writes a fact only for a miss, and so does a round after a look at the playground (the playground's Story 7 holds the same flag).

- Files: `src/worlds/maths/times-table-drill.tsx`, `tests/unit/times-table-practice.test.tsx`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-table-practice.test.tsx` passes with new tests: a right first answer in a full round gives its fact a right; a miss gives it a miss; a right answer in a round of missed rows leaves the record equal, and a miss there is written; Fill writes no fact.
- Size: XS. Order: after Story 15 and the path's Story 5.

### Story 25: Grown-ups sees the times and the facts

He is "interested [in] how many right ... and time". Under the ticks of Grown-ups > Math: Times tables, each ticked table that has been timed shows its best and its last five rounds (the count, the time, the day) and how many of its 13 facts are fast; one line says how many facts are due for a check; and "All the facts" opens the square of Story 23 with, for a grown-up, each listed fact's last five answers and its usual time. A child never sees the count of what is due.

- Files: `src/worlds/grown-ups/times-tables-report.tsx`, `src/worlds/grown-ups/times-tables-row.tsx`, `tests/unit/grown-ups-times-tables.test.tsx`, `tests/unit/first-line.test.tsx`, `tests/unit/american-math.test.tsx`, `tests/e2e/grown-ups.spec.ts`
- AC 1: `npx vitest run tests/unit/grown-ups-times-tables.test.tsx tests/unit/first-line.test.tsx` passes with new tests: a timed table shows its best and its rounds, newest first; a table never timed shows none; the line of facts due counts those whose review is due at the clock given; the square is the one of Story 23; no product is shown; with Time me off the times are not drawn and the facts still are. (`first-line.test.tsx` holds a list, `NOT_SCREENS`, that a new file of a part of a screen under `src/worlds/grown-ups` has to join.)
- AC 2: `npx playwright test --project=chromium tests/e2e/grown-ups.spec.ts` passes, with a shot of the report.
- Size: S. Order: after Stories 19, 20 and 23.

### Story 26: Focus, a set and Time me walked at phone size

One Playwright spec on the built app at 390 × 844, a shot at each step: Math with the selector, the start card, a question of a set, the end card with the square, the list with a solid table and "Time me", the ready card, a question, the end with a best, a second round with a new best, and "All my facts". The clock is Playwright's own (`page.clock`), turned by hand, so the times in the shots are exact and the spec is not a timing test. The taps go in `docs/testing.md` beside the demo's, and `docs/maths-graph.md` gains one section, Focus, sets and Time me, that points here and lists the files.

- Files: `tests/e2e/phone/times-tables-fast.spec.ts`, `playwright.config.ts`, `docs/testing.md`, `docs/maths-graph.md`
- AC 1: `npm run test:phone -- times-tables-fast` passes and saves at least ten shots, one for each step named above, and the second round's end holds the words "faster than your best".
- AC 2: `npx vitest run tests/unit/e2e-setup.test.ts tests/unit/claude-md.test.ts` passes. (AC 1 finds no test to run unless the spec is a file in `tests/e2e/phone/`; `playwright.config.ts` is not touched.)
- Size: S. Order: after Stories 18, 22 and 23.

### Story 27: Later: his own pace, read from ×1

The fast time allows half a second a tap for every child. A small child taps slower than that and an older one faster. ×1 needs no recall (the answer is the other number), so his usual time on ×1's facts in Time me is his own time to read and tap. Read, never stored: `paceOf(facts)` is the middle one of his kept ×1 times, and `fastTime` takes it in place of the constant's taps once he has timed ×1 twice. His own first example, "how quickly can I do the one times table", then becomes the measure every other table is read against.

- Files: `src/learn/maths/times-facts.ts`, `tests/unit/times-facts.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-facts.test.ts` passes, the tests already there unedited, with new ones: with no ×1 times the fast time is the constant's; with ×1 times kept, the fast time of 6 × 7 is the constant's thinking time and his pace; a miss on a ×1 fact empties its times and the pace is read from the rest; the facts are equal before and after.
- Size: S. Order: any time after Story 21; not needed for Time me.

### Story 28: "Math on my red rows": Math aimed at a table's red and nearly rows

His words (2026-12-15): to get everything green and fast he wants to aim at a row through Math, not through Drill or Fill, which write no row mark. On each open table with a row marked look again or nearly, solid or not, the list has "Math on my red rows (N)", N the facts it asks. It opens Math on `createMathsFlow({ aim: { red: table } })`: only those rows, shuffled, each asked twice, never the same fact twice running (a single row has one solid fact of the table between its two askings). The round sets a row's mark itself: both askings right with no hint is Know it, one right is Nearly, none is look again; the second asking is not a repeat, and each answer writes its fact record as any Math answer does. It writes no try toward solid (provisional: solid stays proven by Math's ordinary rounds). The end says "2 green, 1 to look at" and offers the button again for what is left; a solid table with no red row left shows Time me again.

- Files: `src/worlds/maths/maths-flow.ts`, `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-list.ts`, `src/worlds/maths/solid-round.ts`, `src/worlds/maths/MathsWorld.tsx`, `src/shell/screens/maths.tsx`
- AC 1: `npx vitest run tests/unit/maths-red-round.test.ts` passes. AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes, with the scenario of mw-g2cslw4.106. AC 3: the scenarios and tests of "Make ×N solid" and of a set's end card pass unedited.
- Size: M.

## Still to be confirmed by the Governor

The design states its choice on each and builds on it. Each is cheap to turn: one constant or one line, named here.

1. **Math stays the one place a table goes solid** (option B of the card on mw-g2cslw4; the Mayor read his "doobie" as "Do B"). The reasons are under What counts toward solid, and why. If he meant A, one thing changes: in Story 5 a passed whole-table Drill would also make the table solid. The strip, the pieces, the next step and the aimed round all stand.
2. **Practice stops writing a miss into a table's tries.** This changes the epic's decision 4 A, which was itself waiting on him. Without it a Drill of 12 out of 13 both invites him to Math and moves solid further off. If he says no, Stories 5 and 6 keep the call to `recordTableMiss` and one test in each flips.
3. **Drill shows no product on a row he missed; Fill shows it once the row is closed for the round.** Drill is where every tutor link lands (his decision 1), so it hands nothing over; the right answer is one tap away in Learn, on the lit rows. If he would rather see it at once in Drill, it is one line in the row and one in the banner.
4. **The bites are his own example:** 0 to 3, 4 to 6, 7 to 10, 11 and 12. One constant, `BITES`.
5. **The pass marks:** one miss allowed in a piece of seven rows or more, none in a bite; help at three misses, or two in a bite. One constant, `PATH_RULES`.

Part 2 adds these. Each states its choice, and each is one constant, one line or one story to turn:

6. **The clock opens at solid, not before.** His words: "once you get it right then you should try to get it faster". Right is read as solid: proved cold in Math. If he would rather it open when he holds the whole table in Drill (12 of 13), it is one line of `nextStep` and of the list. The design advises against: Drill in table order can be passed by counting on, and a clock would then time the counting.
7. **He is timed only in Time me.** Math, sets and Drill measure nothing, so "is my child being timed?" has a one-word answer on every other screen. The other way (every answer on the tiles timed in silence, the bolts filling by themselves) would light more bolts sooner and would put a hidden clock on Math. It is a small story of its own if he wants it.
8. **More right beats faster; time is compared only between rounds that were all right.** One function, `betterRun`.
9. **Time me writes no try.** A slip against the clock marks a row and cannot cost him solid. If he wants a timed miss to count as Math's does, it is one call in Story 21, and Time me becomes a test.
10. **Fast:** three seconds to think and half a second a tap, two answers running; a table is fast at 12 of its 13; a slow answer never takes fast away, only a miss does. One constant, `FAST_RULES`. Story 27 reads the taps from his own ×1 instead.
11. **Fast is the end of the race.** The app stops asking for more on a fast table. If he wants the race open for ever, the button stays primary: one line of `nextStep`.
12. **The selector in Math's heading takes the place of the Times tables button,** whose way to the Times tables screen moves to "See the tables" on the set's cards. It is what his picture took the box for; it costs one tap more from an unfocused Math. The other way keeps the button and puts the selector under the heading, at the price of a second row above every question.
13. **The child can leave the focus himself,** with one tap. If a focus a grown-up set should be the grown-up's to end, the selector is drawn as a plain label while `focusSince` is set from Grown-ups: one more field.
14. **A set is 7 solid and 3 frontier, and Solid and frontier is the default; Frontier only is added as a fourth choice; Any stays, with its warning.** One constant, `SET_RULES`.
15. **Sets count as Math counts.** A set is Math, so a table can go solid, or stop being solid, inside one. If sets should be practice that counts for nothing, they belong on the Times tables screen, and the focus becomes a door to that screen and no longer a kind of Math.
16. **One fact either way round:** 91 records, and the square's two halves fill together. If he would rather 4 × 7 and 7 × 4 be known apart, it is the key in `factKey`, 169 records, and the square stops being symmetric.
17. **A right answer moves a fact's review on only when the fact is due.** Without it, an afternoon of rounds would push a fact out to a month.
18. **No count of what is due is shown to a child,** only to a grown-up.
19. **Time me can be switched off by a grown-up, and is on unless it is.** If it should be off until a grown-up turns it on, it is the default of one field.

What the design leaves alone: the rule for solid (4 of 5, fresh problems, no hint); the order in which tables open and the grown-up's ticks; where tutor links land (Drill, the row ringed); every grind (no tutor change at all); the three chips; the Home tile. Part 2 leaves the same alone, and takes care of two of them: a set takes its own problems off the seen ledger, as the aimed round does, so that "fresh" keeps meaning a first asking in the round; and the three chips of the list stay a filter of the list, while what a set draws on is a kept setting with the same words.

## Sources

Named from memory of the literature, so a reader can find each; none was looked up while writing. They give the direction of each choice. They do not give its exact numbers, which are this design's starting points. Part 2's sources were named the same way and stand in the one list.

- Ames, C. (1992). Classrooms: goals, structures, and student motivation. Journal of Educational Psychology.
- Ashcraft, M. H. (2002). Math anxiety: personal, educational, and cognitive consequences. Current Directions in Psychological Science.
- Bandura, A. (1977). Self-efficacy: toward a unifying theory of behavioral change. Psychological Review.
- Beilock, S. L., and Carr, T. H. (2005). When high-powered people fail: working memory and "choking under pressure" in math. Psychological Science.
- Bjork, R. A. (1994). Memory and metamemory considerations in the training of human beings. In Metacognition: Knowing about Knowing.
- Boaler, J. (2014). Research suggests that timed tests cause math anxiety. Teaching Children Mathematics.
- Brummelman, E., and others (2014). The adverse impact of inflated praise on children with low self-esteem. Psychological Science.
- Burns, M. K. (2005). Using incremental rehearsal to increase fluency of single-digit multiplication facts. Education and Treatment of Children.
- Burns, M. K., Codding, R. S., Boice, C. H., and Lukito, G. (2010). Meta-analysis of acquisition and fluency math interventions with instructional and frustration level skills. School Psychology Review.
- Cepeda, N. J., and others (2006). Distributed practice in verbal recall tasks: a review and quantitative synthesis. Psychological Bulletin.
- Codding, R. S., Burns, M. K., and Lukito, G. (2011). Meta-analysis of mathematic basic-fact fluency interventions: a component analysis. Learning Disabilities Research and Practice.
- Cowan, N. (2001). The magical number 4 in short-term memory. Behavioral and Brain Sciences.
- Haring, N. G., and Eaton, M. D. (1978). Systematic instructional procedures: an instructional hierarchy. In The Fourth R: Research in the Classroom.
- Hull, C. L. (1932). The goal-gradient hypothesis and maze learning. Psychological Review.
- Iyengar, S. S., and Lepper, M. R. (2000). When choice is demotivating. Journal of Personality and Social Psychology.
- Kahneman, D., and Tversky, A. (1979). Prospect theory: an analysis of decision under risk. Econometrica.
- Kahneman, D., and others (1993). When more pain is preferred to less: adding a better end. Psychological Science.
- Kivetz, R., Urminsky, O., and Zheng, Y. (2006). The goal-gradient hypothesis resurrected. Journal of Marketing Research.
- LaBerge, D., and Samuels, S. J. (1974). Toward a theory of automatic information processing in reading. Cognitive Psychology.
- Landauer, T. K., and Bjork, R. A. (1978). Optimum rehearsal patterns and name learning. In Practical Aspects of Memory.
- Lepper, M. R., Greene, D., and Nisbett, R. E. (1973). Undermining children's intrinsic interest with extrinsic reward. Journal of Personality and Social Psychology.
- Locke, E. A., and Latham, G. P. (2002). Building a practically useful theory of goal setting and task motivation. American Psychologist.
- Logan, G. D. (1988). Toward an instance theory of automatization. Psychological Review.
- Martin, A. J. (2006). Personal bests (PBs): a proposed multidimensional model and empirical analysis. British Journal of Educational Psychology.
- Metcalfe, J. (2017). Learning from errors. Annual Review of Psychology.
- Morris, C. D., Bransford, J. D., and Franks, J. J. (1977). Levels of processing versus transfer appropriate processing. Journal of Verbal Learning and Verbal Behavior.
- Mousavi, S. Y., Low, R., and Sweller, J. (1995). Reducing cognitive load by mixing auditory and visual presentation modes. Journal of Educational Psychology.
- Mueller, C. M., and Dweck, C. S. (1998). Praise for intelligence can undermine children's motivation and performance. Journal of Personality and Social Psychology.
- National Mathematics Advisory Panel (2008). Foundations for Success: the final report of the National Mathematics Advisory Panel. U.S. Department of Education.
- Nunes, J. C., and Drèze, X. (2006). The endowed progress effect. Journal of Consumer Research.
- Pashler, H., and others (2005). When does feedback facilitate learning of words? Journal of Experimental Psychology: Learning, Memory, and Cognition.
- Poncy, B. C., Skinner, C. H., and O'Mara, T. (2006). Detect, practice, and repair: the effects of a classwide intervention on elementary students' math-fact fluency. Journal of Evidence-Based Practices for Schools.
- Richland, L. E., Kornell, N., and Kao, L. S. (2009). The pretesting effect: do unsuccessful retrieval attempts enhance learning? Journal of Experimental Psychology: Applied.
- Rickard, T. C., Healy, A. F., and Bourne, L. E. (1994). On the cognitive structure of basic arithmetic skills: operation, order, and symbol transfer effects. Journal of Experimental Psychology: Learning, Memory, and Cognition.
- Roediger, H. L., and Karpicke, J. D. (2006). Test-enhanced learning: taking memory tests improves long-term retention. Psychological Science.
- Rohrer, D., and Taylor, K. (2007). The shuffling of mathematics problems improves learning. Instructional Science.
- Ryan, R. M., and Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. American Psychologist.
- Skinner, C. H., and others (1989). Cover, copy, and compare: a method for increasing multiplication performance. School Psychology Review.
- Sweller, J. (1988). Cognitive load during problem solving: effects on learning. Cognitive Science.
- Van de Walle, J. A. (2004). Elementary and Middle School Mathematics: Teaching Developmentally. Pearson.
- Van Houten, R., and Thompson, C. (1976). The effects of explicit timing on math performance. Journal of Applied Behavior Analysis.
- Vygotsky, L. S. (1978). Mind in Society. Harvard University Press.
- Wickelgren, W. A. (1977). Speed-accuracy tradeoff and information processing dynamics. Acta Psychologica.
- Wilson, R. C., and others (2019). The eighty five percent rule for optimal learning. Nature Communications.
- Wood, D., Bruner, J. S., and Ross, G. (1976). The role of tutoring in problem solving. Journal of Child Psychology and Psychiatry.
