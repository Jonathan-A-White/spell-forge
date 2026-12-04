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
  - [Story 12: Later: twins from solid tables](#story-12-later-twins-from-solid-tables)
  - [Story 13: Later: Grown-ups sees each table's strip](#story-13-later-grown-ups-sees-each-tables-strip)
- [Still to be confirmed by the Governor](#still-to-be-confirmed-by-the-governor)
- [Sources](#sources)

<!-- /toc -->

## The path on one page

One path, four screens, and each screen gives less help than the one before it:

| Step | Screen | What he does | What is on the screen | What it writes | What it does to solid |
|---|---|---|---|---|---|
| Look | Learn | reads the table, taps a row to hear it | every product | nothing | nothing |
| Match | Fill | puts each product on its row | the products, shuffled, as tiles | a mark for each row | nothing |
| Recall | Drill | answers each row from memory | no product until he has given it | a mark for each row, and the pieces of the table he holds | nothing |
| Prove | Math | answers the table's facts one at a time, out of order, either way round | no product at all | a mark for each row, and a try for the table | the only thing that makes a table solid |

Six ideas carry the whole design:

1. **Practice teaches, Math proves.** Learn, Fill and Drill may help him as much as he needs, because nothing he does there can make a table solid or take solid away. Math may count, because it shows nothing. The two jobs are never mixed on one screen. (This is option B of the card on mw-g2cslw4, still to be confirmed by the Governor; the reasons are under Mechanics.)
2. **One picture.** A table is drawn as one strip: 13 small cells, one for each row, in four groups; a line under the cells for the part of the table he holds together; and at the right-hand end the steps left to solid. It answers his three questions at a glance: which rows do I know, how much of the table do I have, how far is solid.
3. **One next step.** Wherever he is, one large button says what to do next, worked out from what is kept. Every round ends on it. The other ways stay, as quiet buttons: he is led, never forced.
4. **Whole first, smaller when it is hard, joined back together.** He may try the whole table at once. A round that goes badly is not a failure: it sorts the table into the pieces he already holds and the piece to work on. Pieces are two to four rows; each new one is joined to everything before it (0 to 3, 4 to 6, then 0 to 6; 7 to 10, then 0 to 10; 11 and 12, then 0 to 12), so the part he holds grows "without taking any larger jumps".
5. **Nothing is taken away.** A piece he holds stays held. A miss puts a mark on a row ("look again"); it never lowers a number or empties a bar. There is no clock, no streak to lose and no points.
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

A locked table is one line, as today. A solid table shows its strip full and the word Solid.

### 2. Learn (look)

The study chart, as the Governor decided on 2026-12-03 (Learn shows the products; every tutor link lands in Drill). Two additions:

- Each row carries its mark from the picture (know it, nearly, look again), and when Learn is opened for a piece, or for the rows he missed, those rows are lit and the rest stay in place, plain. The table is never cut up here: the pattern down the column is part of what he is learning.
- At the foot, the way on: the primary button is the table's next step, or Fill on the same rows when the next step is this very look ("Now try Fill", "Fill rows 7 to 10"); and a quiet one, "I know these: Drill". Learn has no round and no score, so today it is a dead end; now it leads on like every other screen.

Learn writes nothing. Looking is not knowing.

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
| 2 | solid, no row marked look again | none | (the quiet buttons only) |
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
| Drill is the workhorse; Learn is short and leads on | Learn's foot says "Now try Fill" | Recalling a fact strengthens it far more than reading it again (the testing effect: Roediger and Karpicke 2006). |
| The whole table may be tried first, and a round that goes badly sorts the table | "You know 0 to 6. Next: rows 7 to 10." | A test before study makes the study that follows work better, even when the test goes badly (pretesting: Richland, Kornell and Kao 2009); and nobody is made to practise what he knows. |
| Bites of two to four rows | "Drill rows 0 to 3" | A child holds about four new things at once (Cowan 2001); more than that and the load crowds out the learning (Sweller 1988). |
| Every bite is joined to all that came before | 0 to 3, 4 to 6, then 0 to 6 | New facts folded in among known ones, and practice that mixes old with new, both beat practising a block alone (incremental rehearsal, built for multiplication facts: Burns 2005; Rohrer and Taylor 2007). |
| Pass marks near 9 in 10; a smaller piece when he falls well under | 12 of 13 passes; three misses brings help | Learning is quickest when most answers are right and a few are not (Wilson and others 2019), in the stretch just past what he can do alone (Vygotsky 1978). |
| The ladder starts at the easy end; Fill comes before Drill when most is new | The first round on a hard table is one he wins | Early success is the strongest source of the belief that he can do it (Bandura 1977); mistakes are welcome once the right answer follows them (Metcalfe 2017). |
| After a miss, the table is one tap away, the missed rows lit; then the same rows are asked again | "Look at them", then "Drill the ones I missed" | An error is mended by seeing the right answer and then producing it oneself (Pashler and others 2005); look, cover, write, check is a proven way to learn multiplication facts (cover, copy, compare: Skinner and others 1989). |
| Practice can cost him nothing | A miss marks a row; no number goes down | Losses weigh about twice what gains do (Kahneman and Tversky 1979), and worry uses up the working memory arithmetic needs (Ashcraft 2002). |
| No clock anywhere | No timer, no speed score | Timed tests are a known cause of math anxiety (Boaler 2014). |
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
- One exclamation mark in the whole path: at solid.
- American English in every shown word (Math, practice), as the rig's rule has it.

| The moment | The line |
|---|---|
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

Celebration grows with what was done: a tick for a row; the line and the strip's growing bar for a piece; the one full-screen flash the app already has (`SuccessFlash`, `src/features/practice/success-flash.tsx`) for solid alone. All motion uses the named durations of `docs/motion.md` and stills under reduced motion.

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
- **Small, and never an answer.** At most 13 tables of 13 marks and a few pieces: under 3 KB. It holds no product, no name and no time, and it never leaves the phone.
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
- **The marks at the right-hand end** are the steps to solid: `right` of them (4), filled as `right` less the steps left. They move only in Math. When the table is solid the strip takes the solid look and the word Solid stands where they were.
- **It reads left to right as a journey:** rows, then the table held as one, then solid.
- **Words under it**, never a number the code does not hold: "You know 8 of 13. Next: rows 7 to 10."; with the whole table held, "2 more right in Math."
- **For a screen reader the strip is one image with one label** saying the same in words ("×4: 8 rows known, 1 nearly, 2 to look at, 2 new. You hold rows 0 to 6. 4 more right in Math makes it solid."). The cells are not buttons.
- **It must fit 390 px** without wrapping: 13 cells, three group gaps and the four end marks in the 326 px a list row has inside its padding. A phone-width test measures it (Story 7).
- **At a round's end** it is drawn larger with the row numbers above it, and the cells that changed in the round arrive one after another (the `quick` and `base` durations), so he watches his own answers become the picture.
- **A small key** sits once on the list, under the chips: the four cells with their words (Know it, Nearly, Look again, New).

Later, and not needed for the path (Story 12): a row he has never answered here, but whose twin he proved in a solid table (7 × 3, when ×3 is solid), is drawn as nearly with a small link sign, and the words gain "You know 7 of these from other tables." By ×7 only five rows are truly new, and saying so is the truest encouragement the tables offer (a head start already made keeps people going: Nunes and Drèze 2006).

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

## Build stories

Thirteen stories, each sized for one Sonnet session at high effort. Stories 1 to 3 touch no file that mw-g2cslw4.20 to .26 name or have changed (the docs aside, which union-merge) and can start now. The rest wait on the stories whose files they share, as the Land Rush overlap guard would hold them anyway. A new Playwright spec has to be added to `PHONE_SPECS` in `playwright.config.ts`, a file .20 and .22 both had to change, so every story here but the last puts its shots in `tests/e2e/times-tables.phone.spec.ts`, which is already there. Stories 4 and 9 are the heaviest: if one runs long, the part to hand back as a story of its own is the list's button and its scenario (Story 4) or the help card in the middle of a round (Story 9). Every story that shows a child new words adds its file to the `SHOWN` list of `tests/unit/american-math.test.tsx`, and every story updates the section of `docs/maths-graph.md` it makes untrue.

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
| 12 | Later: twins from solid tables | 7, 9 | S |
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

- Files: `src/worlds/maths/MathsWorld.tsx`, `src/worlds/maths/solid-round.ts`, `src/shell/screens/maths.tsx`, `src/worlds/maths/TimesTables.tsx`, `tests/unit/maths-world.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/unit/american-math.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/times-tables.phone.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/maths-world.test.tsx` passes with new tests: with an aim the heading names the table and the promise holds the rule's two numbers (a rule of 3 of 4 changes them); the marks under the heading are `right` in number and one more is filled after a counted right; at solid the status names the table and the one that opened; a round that ends short says how many more.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes with a new scenario: a tap on "Make ×4 solid" on the list lands on Math, and the first problem is a fact of ×4.
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of the aimed round and one of its solid ending, the page the window's height at 390 × 844.
- Size: M. Order: after Story 3, mw-g2cslw4.20 (it changed `MathsWorld.tsx`) and mw-g2cslw4.26 (`TimesTables.tsx`).

### Story 5: Drill on a piece: marks, held pieces, no try written

`TableDrill` takes the rows to ask (all 13 when none are given) and whether the round is one of missed rows; the held place carries both (`times-tables-place.ts`: `rows`, `fix`, tidied to rows 0 to 12 and to Drill and Fill only). Only the asked rows are drawn; the heading and the line for the tutor name the piece. Each answer writes its row's mark through Story 2's store; a full round's end, and leaving one, writes the pieces it passed (`holdFromRound`). The call to `recordTableMiss` goes: practice writes no try (Mechanics, the one change to today's counting). The tests of the one try that did not count are rewritten to the new rule on purpose, and the closing comment says so.

- Files: `src/worlds/maths/times-table-drill.tsx`, `src/worlds/maths/times-tables-place.ts`, `src/worlds/maths/TimesTables.tsx`, `tests/unit/times-table-practice.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/times-tables.phone.spec.ts`, `docs/maths-graph.md`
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

- Files: `src/worlds/maths/table-strip.tsx`, `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-list.ts`, `tests/unit/table-strip.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/unit/american-math.test.tsx`, `tests/e2e/times-tables.phone.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/table-strip.test.tsx` passes with tests for: 13 cells in four groups that follow `BITES`; one known, one nearly, one missed and ten new rows give four different `data-state` values and four different signs or shapes (no two states differ by colour alone); the line spans exactly the held pieces; the end marks are `right` in number and `right` less `rightsToSolid` are filled, and a rule of 3 of 4 changes them; a solid table draws its unmarked rows as known and a missed row still as missed; the strip is one image whose label gives the counts, what is held and the steps left, in words.
- AC 2: `npx vitest run tests/unit/times-tables-place.test.tsx` passes with new tests: an open learning table's row shows its strip and words; the words name how many more right in Math and change with the rule; a keep with no `tablePath` shows 13 new cells and no error.
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of the list with a part-filled strip; the strip's box is inside its row's box at 390 px and it is one line high.
- Size: M. Order: after Story 2, mw-g2cslw4.24 and mw-g2cslw4.26.

### Story 8: The next step on the list, and Carry on

Each open table that is not solid shows one primary button with `nextStep`'s words, which opens Learn, Fill or Drill on the piece (the held place of Story 5) or the aimed round (Story 4). Learn, Fill and Drill become the quiet buttons, their labels for a screen reader unchanged; when the next step is the aimed round, Story 4's quiet "Make ×4 solid" is not drawn a second time. Carry on, one button at the top of the list, is the next step of the open table, not yet solid, that comes last in the school order.

- Files: `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-list.ts`, `tests/unit/times-tables-place.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/times-tables.phone.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-tables-place.test.tsx` passes with new tests, one for each line of the table under The next step: the button's words, and where a tap lands (Learn, Fill or Drill on exactly the piece's rows, Drill on exactly the missed rows, the aimed round); Carry on names the right table when two are open and opens the same step as that table's own button; with every open table solid there is no Carry on.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes, every scenario already there unedited (the three buttons are still found by their labels).
- AC 3: `npm run test:phone -- times-tables` passes and saves a shot of the list with Carry on; a tap on it shows a round's first screen.
- Size: S. Order: after Stories 4, 6 and 7.

### Story 9: Drill's round end leads on, and help in the middle of a round

`src/worlds/maths/path-words.ts` (every line of The words, as pure functions of counts and pieces) and `src/worlds/maths/round-end.tsx` (the panel: the line, spoken once; the strip with this round's changes arriving; the score; one primary and up to three quiet buttons). Drill's endings follow the table under Help when he is stuck, and the help card comes up once in a round at the struggling mark.

- Files: `src/worlds/maths/path-words.ts`, `src/worlds/maths/round-end.tsx`, `src/worlds/maths/times-table-drill.tsx`, `src/worlds/maths/TimesTables.tsx`, `tests/unit/path-words.test.ts`, `tests/unit/times-table-practice.test.tsx`, `tests/unit/american-math.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/times-tables.phone.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/path-words.test.ts` passes: every line of The words is made from the counts given; no line holds 'wrong', 'failed', 'bad', 'only', 'clever' or 'smart'; only the solid line holds an exclamation mark; no line holds a product of the table it speaks of.
- AC 2: `npx vitest run tests/unit/times-table-practice.test.tsx` passes with new tests, one for each Drill line of the endings table: the line, the primary button and where its tap lands, the quiet buttons; the help card shows at the third miss of a whole-table round and at the second of a bite, once only, and its smaller piece is the ladder's next step counted from the rows answered so far; after a hard round no button says 'Start again' as the primary; the line is spoken once.
- AC 3: `npm run test:phone -- times-tables` passes and saves shots of the three Drill endings (passed, close, hard) and of the help card.
- Size: M. Order: after Stories 5, 7 and 8.

### Story 10: Fill's round end, Learn's lit rows and its way on, Math's short ending

Fill ends on the panel of Story 9 by the endings table. Learn shows each row's mark, lights the rows it was opened for (a piece, or the missed rows; the place gains `lit`, and the list's Look step and every "Look at them" now hold it), and gains its foot: the next step as the primary button (Fill on the same rows when the next step is this very look) and "I know these: Drill". The aimed round's short ending offers "Drill the ones I missed (2)" (Drill on exactly those rows) before "Go again".

- Files: `src/worlds/maths/times-table-fill.tsx`, `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-place.ts`, `src/worlds/maths/MathsWorld.tsx`, `tests/unit/times-table-practice.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/unit/maths-world.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/times-tables.phone.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-table-practice.test.tsx tests/unit/times-tables-place.test.tsx tests/unit/maths-world.test.tsx` passes with new tests: one for each Fill and Math line of the endings table; Learn opened with rows 7 to 10 lit marks those four rows as lit and still draws all 13; Learn's rows carry their marks in words for a screen reader; Learn's foot shows the next step and "I know these: Drill", and each lands where it says; Learn writes nothing to the keep.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes, the scenarios of Learn already there unedited, with a new one: Learn's foot leads to Fill.
- AC 3: `npm run test:phone -- times-tables` passes and saves shots of Learn with lit rows and its foot, and of a good Fill's end.
- Size: M. Order: after Stories 6 and 9.

### Story 11: The path walked at phone size

One Playwright spec that walks a table from new to solid on the built app at 390 × 844, a shot at each step: the list with Carry on, Learn and its foot, Fill, a Drill of a bite, a join, the whole table held, the aimed round, solid and the table that opened. It is the walk mw-g2cslw4.8's demo should follow, and the taps go in `docs/testing.md` beside the demo's. `docs/maths-graph.md` gains one section, The path to solid, that points here and lists the files.

- Files: `tests/e2e/times-tables-path.spec.ts`, `playwright.config.ts`, `docs/testing.md`, `docs/maths-graph.md`
- AC 1: `npm run test:phone -- times-tables-path` passes and saves at least eight shots, one for each step named above.
- AC 2: `npx vitest run tests/unit/e2e-setup.test.ts tests/unit/claude-md.test.ts` passes. (AC 1 finds no test to run unless the spec is in `PHONE_SPECS` and out of `NOT_PHONE_SPEC` in `playwright.config.ts`.)
- Size: S. Order: after Story 10.

### Story 12: Later: twins from solid tables

Read, never stored: a row with no mark whose twin's table is solid (7 × 3 when ×3 is solid) is drawn as nearly with a link sign, and the words gain "You know 7 of these from other tables." `nextStep` is not changed by it.

- Files: `src/learn/maths/times-table-path.ts`, `src/worlds/maths/table-strip.tsx`, `src/worlds/maths/path-words.ts`, `tests/unit/times-table-path.test.ts`, `tests/unit/table-strip.test.tsx`
- AC 1: `npx vitest run tests/unit/times-table-path.test.ts tests/unit/table-strip.test.tsx` passes with new tests: with ×1, ×2, ×5 and ×10 solid, ×3's rows 1, 2, 5 and 10 read as twins and the words say 4; a row with a mark of its own never reads as a twin; the keep is equal before and after; `nextStep` gives the same step with and without twins.
- Size: S. Order: any time after Stories 7 and 9 (it adds a line to `path-words.ts`); not needed for the path.

### Story 13: Later: Grown-ups sees each table's strip

Grown-ups > Math: Times tables draws the same strip beside each ticked table, so a parent sees what the child sees.

- Files: `src/worlds/grown-ups/times-tables-row.tsx`, `tests/unit/grown-ups-times-tables.test.tsx`, `tests/e2e/grown-ups.spec.ts`
- AC 1: `npx vitest run tests/unit/grown-ups-times-tables.test.tsx` passes with new tests: a ticked table shows the strip with the child's marks; a table not ticked shows none; a tick still opens and closes a table as before (the tests already there unedited).
- Size: S. Order: any time after Story 7; not needed for the path.

## Still to be confirmed by the Governor

The design states its choice on each and builds on it. Each is cheap to turn: one constant or one line, named here.

1. **Math stays the one place a table goes solid** (option B of the card on mw-g2cslw4; the Mayor read his "doobie" as "Do B"). The reasons are under What counts toward solid, and why. If he meant A, one thing changes: in Story 5 a passed whole-table Drill would also make the table solid. The strip, the pieces, the next step and the aimed round all stand.
2. **Practice stops writing a miss into a table's tries.** This changes the epic's decision 4 A, which was itself waiting on him. Without it a Drill of 12 out of 13 both invites him to Math and moves solid further off. If he says no, Stories 5 and 6 keep the call to `recordTableMiss` and one test in each flips.
3. **Drill shows no product on a row he missed; Fill shows it once the row is closed for the round.** Drill is where every tutor link lands (his decision 1), so it hands nothing over; the right answer is one tap away in Learn, on the lit rows. If he would rather see it at once in Drill, it is one line in the row and one in the banner.
4. **The bites are his own example:** 0 to 3, 4 to 6, 7 to 10, 11 and 12. One constant, `BITES`.
5. **The pass marks:** one miss allowed in a piece of seven rows or more, none in a bite; help at three misses, or two in a bite. One constant, `PATH_RULES`.

What the design leaves alone: the rule for solid (4 of 5, fresh problems, no hint); the order in which tables open and the grown-up's ticks; where tutor links land (Drill, the row ringed); every grind (no tutor change at all); the three chips; the Home tile.

## Sources

Named from memory of the literature, so a reader can find each; none was looked up while writing. They give the direction of each choice. They do not give its exact numbers, which are this design's starting points.

- Ames, C. (1992). Classrooms: goals, structures, and student motivation. Journal of Educational Psychology.
- Ashcraft, M. H. (2002). Math anxiety: personal, educational, and cognitive consequences. Current Directions in Psychological Science.
- Bandura, A. (1977). Self-efficacy: toward a unifying theory of behavioral change. Psychological Review.
- Bjork, R. A. (1994). Memory and metamemory considerations in the training of human beings. In Metacognition: Knowing about Knowing.
- Boaler, J. (2014). Research suggests that timed tests cause math anxiety. Teaching Children Mathematics.
- Brummelman, E., and others (2014). The adverse impact of inflated praise on children with low self-esteem. Psychological Science.
- Burns, M. K. (2005). Using incremental rehearsal to increase fluency of single-digit multiplication facts. Education and Treatment of Children.
- Cepeda, N. J., and others (2006). Distributed practice in verbal recall tasks: a review and quantitative synthesis. Psychological Bulletin.
- Cowan, N. (2001). The magical number 4 in short-term memory. Behavioral and Brain Sciences.
- Hull, C. L. (1932). The goal-gradient hypothesis and maze learning. Psychological Review.
- Iyengar, S. S., and Lepper, M. R. (2000). When choice is demotivating. Journal of Personality and Social Psychology.
- Kahneman, D., and Tversky, A. (1979). Prospect theory: an analysis of decision under risk. Econometrica.
- Kahneman, D., and others (1993). When more pain is preferred to less: adding a better end. Psychological Science.
- Kivetz, R., Urminsky, O., and Zheng, Y. (2006). The goal-gradient hypothesis resurrected. Journal of Marketing Research.
- Lepper, M. R., Greene, D., and Nisbett, R. E. (1973). Undermining children's intrinsic interest with extrinsic reward. Journal of Personality and Social Psychology.
- Metcalfe, J. (2017). Learning from errors. Annual Review of Psychology.
- Morris, C. D., Bransford, J. D., and Franks, J. J. (1977). Levels of processing versus transfer appropriate processing. Journal of Verbal Learning and Verbal Behavior.
- Mousavi, S. Y., Low, R., and Sweller, J. (1995). Reducing cognitive load by mixing auditory and visual presentation modes. Journal of Educational Psychology.
- Mueller, C. M., and Dweck, C. S. (1998). Praise for intelligence can undermine children's motivation and performance. Journal of Personality and Social Psychology.
- Nunes, J. C., and Drèze, X. (2006). The endowed progress effect. Journal of Consumer Research.
- Pashler, H., and others (2005). When does feedback facilitate learning of words? Journal of Experimental Psychology: Learning, Memory, and Cognition.
- Richland, L. E., Kornell, N., and Kao, L. S. (2009). The pretesting effect: do unsuccessful retrieval attempts enhance learning? Journal of Experimental Psychology: Applied.
- Roediger, H. L., and Karpicke, J. D. (2006). Test-enhanced learning: taking memory tests improves long-term retention. Psychological Science.
- Rohrer, D., and Taylor, K. (2007). The shuffling of mathematics problems improves learning. Instructional Science.
- Ryan, R. M., and Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. American Psychologist.
- Skinner, C. H., and others (1989). Cover, copy, and compare: a method for increasing multiplication performance. School Psychology Review.
- Sweller, J. (1988). Cognitive load during problem solving: effects on learning. Cognitive Science.
- Vygotsky, L. S. (1978). Mind in Society. Harvard University Press.
- Wilson, R. C., and others (2019). The eighty five percent rule for optimal learning. Nature Communications.
- Wood, D., Bruner, J. S., and Ross, G. (1976). The role of tutoring in problem solving. Journal of Child Psychology and Psychiatry.
