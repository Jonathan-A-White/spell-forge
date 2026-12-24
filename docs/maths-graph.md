# The maths graph

What a child can do with numbers, as a graph of small things to learn, "from beginning kindergarten or even preschool all the way up"
for "somebody who knows no Greek", brought up step by step. Each node is one thing to learn (counting to 5, tens and ones, which
fraction is bigger), each node says which nodes it rests on, and the graph is validated over `@learn-kit/graph`
(`learn-kit/graph`, pinned by commit in `package.json`): a directed acyclic graph, no unknown need, no need of a higher level. It is
data and pure code under `src/learn/maths/`; the Maths world (`src/worlds/maths/`, below) is the screen that reads it. It is the twin of the spelling graph (`docs/spelling-graph.md`)
and the two share no code, so each can change on its own.

<!-- toc -->

- [The files](#the-files)
- [The grade bands](#the-grade-bands)
- [The node shape](#the-node-shape)
- [The Maths world (`src/worlds/maths/`)](#the-maths-world-srcworldsmaths)
- [Proving on a problem he has not met (Kestrel 20a)](#proving-on-a-problem-he-has-not-met-kestrel-20a)
- [The times tables (mw-w87e3oc.2)](#the-times-tables-mw-w87e3oc2)
- [The times table grid (mw-g2cslw4.3)](#the-times-table-grid-mw-g2cslw43)
- [The keep's marks and held pieces (mw-g2cslw4.41)](#the-keeps-marks-and-held-pieces-mw-g2cslw441)
- [The Times tables screen (mw-g2cslw4.4)](#the-times-tables-screen-mw-g2cslw44)
- [Drill and Fill on a table (mw-g2cslw4.5)](#drill-and-fill-on-a-table-mw-g2cslw45)
- [The times tables' path (mw-g2cslw4.40)](#the-times-tables-path-mw-g2cslw440)
- [A fact's record (mw-g2cslw4.65)](#a-facts-record-mw-g2cslw465)
- [The facts are kept (mw-g2cslw4.66)](#the-facts-are-kept-mw-g2cslw466)
- [The round of Time me (mw-g2cslw4.71)](#the-round-of-time-me-mw-g2cslw471)
- [Time me, the screen (mw-g2cslw4.72)](#time-me-the-screen-mw-g2cslw472)
- [The set of 10 (mw-g2cslw4.67)](#the-set-of-10-mw-g2cslw467)
- [A Math round aimed at one table (mw-g2cslw4.42)](#a-math-round-aimed-at-one-table-mw-g2cslw442)
- [A Math round of a set, and the three settings (mw-g2cslw4.68)](#a-math-round-of-a-set-and-the-three-settings-mw-g2cslw468)
- [Focus on the Math screen: the selector and the set's cards (mw-g2cslw4.69)](#focus-on-the-math-screen-the-selector-and-the-sets-cards-mw-g2cslw469)
- [The square of his facts (mw-g2cslw4.74)](#the-square-of-his-facts-mw-g2cslw474)
- ["Make ×4 solid": the aimed round on the Math screen (mw-g2cslw4.43)](#make-4-solid-the-aimed-round-on-the-math-screen-mw-g2cslw443)
- [The table family (mw-9m54psq.3)](#the-table-family-mw-9m54psq3)
- [The family's screen and the lens over the keep (mw-9m54psq.25)](#the-familys-screen-and-the-lens-over-the-keep-mw-9m54psq25)
- [Drill, Fill and Time me take a family (mw-9m54psq.26)](#drill-fill-and-time-me-take-a-family-mw-9m54psq26)
- [Math's focus, sets and aimed rounds take a family; a family's route and Grown-ups row (mw-9m54psq.27)](#maths-focus-sets-and-aimed-rounds-take-a-family-a-familys-route-and-grown-ups-row-mw-9m54psq27)
- [What Math earns (mw-9m54psq.6)](#what-math-earns-mw-9m54psq6)
- [What the maths loop handles today](#what-the-maths-loop-handles-today)
- [The SAT Math domains](#the-sat-math-domains)
- [The competition tier](#the-competition-tier)
- [The goals](#the-goals)
- [The sweep of problem kinds](#the-sweep-of-problem-kinds)
- [The nodes](#the-nodes)
- [How to add a node](#how-to-add-a-node)

<!-- /toc -->

## The files

- `items.ts`: the shapes (`MathsNode`, `MathsItem`, `SolidRule`), the seven grade bands, `checkAnswer` (does what the child gave
  match the item's answer), `nodeProblems` (what is wrong with a node) and `mathsNode(...)`, the one way a node file builds a node.
- `nodes-number.ts`: the number nodes for `preK` to `3-5`: counting, place value, fractions, ratios. Later strands (operations,
  algebra, geometry, data) are their own `nodes-<strand>.ts` and need these nodes by id.
- `nodes-operations.ts`: the operations nodes for `K` to `6-8`: adding, taking away, multiplying and dividing, in whole numbers, then
  fractions, decimals and negative numbers, up to exponents and percent. They rest on the number nodes.
- `nodes-algebra.ts`: the algebra nodes for `6-8` and `9-12`: expressions, equations, inequalities, rates and lines, systems,
  quadratics, powers and functions. They rest on the operations nodes, and cite the SAT Math domains (below).
- `nodes-geometry.ts`: the geometry nodes for `K` to `9-12` and the competition tier: shapes, length, perimeter and area, angles,
  volume, circles and the Pythagorean theorem, then similar triangles, special right triangles, trigonometry, radians and the
  equation of a circle. The 9-12 ones cite the SAT Math domain Additional Topics in Math.
- `nodes-data.ts`: the data nodes for `K` to `9-12` and the competition tier: picture and bar graphs, the mean, median and mode,
  probability and counting. The 9-12 ones cite the SAT Math domain Problem Solving and Data Analysis.
- `nodes-competition.ts`: the competition tier's tags (the four AMC topic lists, by name), `AMC_TOPICS`, and its number theory and
  algebra nodes. Its geometry and counting nodes sit with their strands, in the two files above.
- `goals.ts`: the two goals a child can choose with the tutor, `sat-maths-800` and `competition`, as sets of nodes of the graph;
  `mathsScaffold`, their path over `@learn-kit/learner`; and the sweep of problem kinds (below).
- `format.ts`: how the operations and algebra nodes write a number into a problem (`−3`, `x − 4`, `2³`) and an answer (`-3`, `3/4`).
- `graph.ts`: assembles the node files into `MATHS_NODES`, checks every node with `nodeProblems`, and validates the whole with
  learn-kit's `validate` into `mathsGraph`; `COMPETITION_NODES` is the competition tier of every strand. A node that breaks a rule stops the module from loading, so a test fails by name.
- `times-tables.ts`: the times tables one at a time (see "The times tables" below): the school order, the facts of an open table, when the next table opens and when the node is solid.
- `times-table-grid.ts`: the times tables as `learn-kit/table` tables (see "The times table grid" below): `timesTable(n)`, `tableLevels(kept)` and `factOf(problem)`.
- `times-table-path.ts`: the path of a times table to solid as pure code (see "The times tables' path" below): the bites, the ladder, the thresholds, the marks, the next step and the steps left to solid.
- `times-facts.ts`: a fact's record and the fast rule as pure code (see "A fact's record" below): `factKey`, `ALL_FACTS`, `factsOfTable`, `FAST_RULES`, `fastTime`, `noteFact`, `factLevel`, `tableFast` and the counts.
- `times-sets.ts`: the set of 10 as pure code (see "The set of 10" below): `SetPool`, `SET_POOLS`, `SET_RULES`, `poolOf`, `factItem` and `pickSet`.
- `timed-round.ts`: the round of Time me and which round is the best as pure code (see "The round of Time me" below): `TIMED_RULES`, `startTimed`, `shown`, `answered`, `paused`, `roundState`, `currentAsk`, `resultOf` and `betterRun`.
- `families/`: the table families of Math (see "The table family" below): `TIMES`, the times tables as data over `src/learn/table-family`, with its node and its view, and `MATHS_FAMILIES`, the registry. `times-tables.ts`, `times-table-grid.ts` and `times-facts.ts` are `TIMES` bound to the generic code.
- `index.ts`: the barrel; import from `src/learn/maths`.

## The grade bands

Seven, youngest first. A band's place in the list is the learn-kit `level` of its nodes (0 to 6), so a node can never need a node of
a later band.

| Band | Level | Holds |
| --- | --- | --- |
| `preK` | 0 | counting up to 10, which group has more |
| `K` | 1 | counting to 20, one more and one less, comparing, ten and some more, fair shares; adding and taking away to 10 |
| `1-2` | 2 | tens and ones, hundreds, skipping in jumps, halves and quarters; adding and taking away to 20, 100 and 1000 |
| `3-5` | 3 | bigger place value, rounding, fractions, tenths, ratios; multiplying and dividing, big numbers, decimals and fractions |
| `6-8` | 4 | fractions, decimals and negative numbers in the four operations, exponents, percent; expressions, equations, rates, slope, functions (mw-79en7t.55) |
| `9-12` | 5 | lines, systems, inequalities and models; quadratics, powers, growth and function notation (mw-79en7t.55); similar triangles, circles, trigonometry; counting, chance and a line of fit (mw-79en7t.56) |
| `competition` | 6 | the AMC 8 and AMC 10 kind of problem: number theory, algebra, geometry, counting and probability; rests on nodes of every band below (mw-79en7t.56) |

## The node shape

A `MathsNode` is a learn-kit `GraphNode` plus what maths adds to it:

| Field | What it is |
| --- | --- |
| `id` | Kebab-case, unique (`count-to-10`, `fractions-compare`). |
| `band` | One of the seven grade bands. `level` is the band's, set for you. |
| `needs` | The ids of the nodes it rests on directly. Only `preK` nodes may need nothing. |
| `solid` | The rule for being solid: `{ right, of }`, `right` of the child's last `of` tries right (3 of 4 in `preK`, 4 of 5 above). |
| `items` | At least 3 (`MIN_ITEMS`): the first few items, listed so the node is data you can read. |
| `item` | `item(index)`, the generator `items` is the start of: the same index always gives the same item, for any index from 0. |
| `name` | One line the child reads, in words a child of the band knows ("Tens and ones"). |

An item holds three things:

- `problem`: what the child is asked, in words a child of the band knows. Counting problems show the things to count.
- `answer`: the answer, bare (`12`, `3/4`, `3:2`, `0.3`), for checking on the phone with no network.
- `hint`: a nudge that leads to the answer and never says it. A test holds that the hint is not the answer, does not check as the
  answer, and holds no word or number that does. The tutor never gives the answer (VISION.md); a hint is the most the graph gives.

`checkAnswer(item, given)` reads the answer and what the child gave the same way: whole numbers, decimals, fractions and ratios by
value (`2/4` is `1/2`, `0.5` is `1/2`, `3 to 2` is `3:2`, `1,500` is `1500`), number words up to `twenty` (`five` is `5`),
anything else as words without case. A ratio is never a fraction (`3:2` refuses `3/2`). It compares the value, not the form, so a
problem that asks for a form ("in simplest form") needs a check of its own.

## The Maths world (`src/worlds/maths/`)

The screen over the graph, reached from Home's Maths card (`maths-home` in `src/shell/worlds.ts`). `maths-flow.ts` runs learn-kit's
placement on the first entry (a bisection over the levels, two questions a node, written as solid with `applyPlacement`), then each
sitting is `planDrill`'s mix of the frontier and the reviews that are due, two items a node. The answer is checked on the phone with
`checkAnswer`, no network: a right answer without a hint is a counted try, a node is solid when its own `solid` rule holds over its
last tries (`triesSolid`), and a wrong answer or a right one after a hint does not count. The kit's review schedule runs beside it, so a
solid node comes back when due. `maths-store.ts` keeps the child's place in localStorage (`sf-maths-graph:<profile id>`,
`sf-maths-keep:<profile id>`, and, from Part 2, the per-fact records in `sf-maths-facts:<profile id>`: see "The facts are kept"), because the graph's node states are small. `MathsWorld.tsx` draws one question at a time ("Not sure" is
an answer, a wrong one gets the hint and a way on), tells the tutor where the child is through its `report` prop (the screen's name,
the node, its problem; never the answer or the hint; the `screen` of `docs/what-the-tutor-is-told.md`) and looks again for a due review
on `useVisibleInterval` when there is nothing to ask. Its one drill form is `type`; hear, see and do are 19b's.

## Proving on a problem he has not met (Kestrel 20a)

A right answer on a problem he has seen may only be remembering it, so the Maths world proves a concept on problems it has not asked
(`learn-kit/fresh`, pinned with the graph). The rule lives in three places:

- `src/learn/fresh-store.ts`: the child's seen ledger over localStorage (`sf-maths-fresh:<profile id>`): the problems asked under each
  node (the key is the problem as asked, `problemKey`, so two indexes that make the same problem are one key; the newest 30) and the
  nodes marked to confirm. `missedLast(state)` reads a node's review row for the kit's `missedBefore`.
- `src/learn/maths/items.ts`: `makeProblems(node, { count, seed, avoid })`, the maker. It returns problems whose keys are not in `avoid`,
  each problem once, found in a window of `ITEM_SPAN` indexes past the seed's place (so past the seen ones), the same for the same seed;
  with nothing seen it makes what it always did. Short of fresh problems it fills with seen ones.
- `src/worlds/maths/maths-flow.ts` (`answerDrill`): every problem asked is noted (a placement problem too), and an answer goes through
  `recordAnswer` with `missedBefore` from the node's review row. A fresh right is `known`: the one try that counts, and the node goes
  solid only on one. A right on a seen problem after a miss is `to-confirm` (the node is marked, nothing moves on); on a node never
  missed it is `seen` (nothing counts, but a solid node whose review is due is answered, so the review moves on). A wrong answer, or a
  right one after a hint, is a try that did not count and returns the node to its due reviews. Coins are paid as before.

A problem answered wrong is put to the child once more, at the front of the sitting, now that he has read the nudge: that is the repeat
whose right answer is `to-confirm`, and the question after it is a different problem. A flow lasts only as long as its screen, so the repeat
is also kept, as `MathsKept.again`, until it is answered: he leaves by "Practice the x4 table", and the plain sitting of the next flow asks it
first (mw-g2cslw4.39). A miss in an aimed table round left before its repeat is owed the same way, to the plain sitting; the miss that ends the
round is not. A set and a round of red rows keep none: they end when they are left. A table a grown-up has closed since is not asked. Many nodes make only a handful of distinct problems
(`fair-shares` makes five). When a node has no problem left that he has not seen, its ledger starts over so that it can still be proved;
nothing is lost, the kit only reads freshness against what is kept.

## The times tables (mw-w87e3oc.2)

A school teaches the tables one at a time, so `times-tables` can be asked one table at a time (`times-tables.ts`, the state in `MathsKept.tables`
and `tableTries`, the rules in `maths-flow.ts`). The node carries an `openItem(index, open)`: with some tables open (`makeProblems(node, { open })`) every
problem is `a × n` or `n × a`, `a` from 0 to 12, for an open table `n` (the item's `table` says which), the open tables taking turns. With none
open the node asks as it always did (2 to 10, mixed), and so does the placement test.

- Open by default: a grown-up placement at Times tables (`placeAt`) opens ×1 alone; tables a grown-up chose before are left. Without that, none is open.
- The next table opens in the school order ×1, ×2, ×5, ×10, ×3, ×4, ×6, ×7, ×8, ×9, ×11, ×12 (the first not open) when the newest open table is
  solid by the node's rule (`right` of `of`) over its own tries (`tableTries`, counted tries only, a table's own facts).
- Grown-ups > Math: Times tables (`src/worlds/grown-ups/times-tables-row.tsx`) ticks each table ×0 to ×12 to open or close it; none ticked is the old mix. With a table ticked it also draws three controls, each written through the keep's own writer (`setFocus`, `setSetPool`, `setTiming`) and each leaving the ticks as they were: the switch "Only times tables in Math" (with the day it was turned on), "Sets of 10 draw on" (four choices with a line each; Any carries a warning), and the switch "Time me"; with none ticked they are not drawn.
- The node is solid only when all of ×1 to ×12 are open and solid (×0 is not needed): while tables are open, its own last tries decide nothing, and
  learn-kit's `review` is not put the answer until then (it would make the node solid from its own schedule). Things that need `times-tables`
  (`divide-equal-groups` and the rest) open only then.

## The times table grid (mw-g2cslw4.3)

`times-table-grid.ts` is the adapter that gives each times table to `learn-kit/table` (`@learn-kit/table`, the pure table core; the pin in `package.json` is the commit that carries it).

- `timesTable(n)`: a `Table` with one column and 13 rows, one for each fact of the table, listed `n × 0` to `n × 12`. A row's label is `4 × 7`, its cell's form is the answer `28`, and the cell needs `x4`
  (`tableNeed(n)`). They are the same 13 facts `timesFact(n, 0 to 12)` makes, which comes to them in a shuffled order. Tables ×0 to ×12 are all there (`ALL_TABLES`).
- `tableLevels(kept)`: where the levels of those needs come from. They are not stored: they are read from what `MathsKept` already keeps. `x<n>` is **solid** when
  the table's own tries (`tableTries[n]`) are solid by the `times-tables` node's rule, **frontier** when the grown-up has the table ticked open (`tables`, Grown-ups > Math: Times tables),
  and **not yet** for the rest. So the grown-up's ticks are the locks: under `standingOf(cell, levels, 'solid+frontier')` a table he has not opened reads `locked`, an open one `open`.
  Tries are kept per table, not per fact (`tableTries`), so every row of a table shares one standing.
- `factOf(problem)`: the two factors of a fact written as `timesFact` writes it (`'2 × 4 = ?'` gives `[2, 4]`), or `null`. `nodeForProblem` knows only a node's listed problems, so a
  homework problem that is a times fact is read here.

## The keep's marks and held pieces (mw-g2cslw4.41)

`MathsKept.tablePath` (`maths-store.ts`) holds each table's path by its number as text: `rows` (a row's last mark, `known`, `nearly` or `missed`, by the row's other factor as text) and `held` (the pieces he holds, largest only). A keep from before it reads as every row new and nothing held; there is no migration, and `tables`, `tableTries`, `tries` and `placement` are untouched. `table-path-store.ts` is the one place it is read and written: `readTablePath(keep, table)`, and for a screen that holds no copy of the keep the two writers `markRows` (through `raiseMark`) and `addHeldPieces`, each a load, a change to one table's entry and a save.

- The flow holds its own copy of the keep and saves it whole, so inside `createMathsFlow` a mark goes in through the pure `withMarks` into the flow's own save (`markTableRow`), never through a writer, whose write the flow's next save would wipe.
- In Math every graded fact that carries a table (`item.table`, read by `factOf`) writes its row: wrong is `missed`, right with no hint on a first asking is `known`, right after a hint or on the second asking (`question.repeat`) is `nearly`. It does not wait on the try counting, and `raiseMark` never lowers a row but for a miss. A question with no table writes no mark.

## The Times tables screen (mw-g2cslw4.4)

`src/worlds/maths/TimesTables.tsx` is the screen over the grid (`times-tables-list.ts` holds what it reads off the levels as pure code: the chips, the standings, the lock reason), the view `times-tables` of the Maths world (`src/shell/worlds.ts`, drawn by `src/shell/screens/maths.tsx`;
Math reaches it by the Times tables button in its own heading's row (only while no table is open: with one open that place is the focus selector, see "Focus on the Math screen", and the way is "See the tables" on a focused Math's cards) and Home by its Times tables tile; after a wrong times fact in Math, or a probe of one in homework, "Practice the x4 table" opens that table in Drill with the row of the fact ringed (`practice-table.ts`: the fact is read by `factOf`, the table is the one the fact was asked of, else the larger factor; Drill, never Learn, so no product is shown)). "Visualize it" (`playground/VisualizeIt.tsx`, docs/times-tables-playground.md) stands first beside it, in the same wrapping row, after any wrong or Not sure answer to a problem that reads as a times fact (`factFrom`), whether or not its table is open or `onPractice` is given: it opens the playground, a dialog that draws the fact as rows of dots (the fact as asked, 2 × 4 as 2 rows of 4) and writes nothing; after Done the feedback and Next are as they were. It is never shown while a question is open, after a right answer, or in homework. Inside the playground, from Math and from the list's Playground door but not from Drill or Fill, "Find it in the x4 table" (`lookupFor` beside `practiceFor` in `practice-table.ts`: the table the fact was asked of while that number is still in the picture, else the larger number, then the other number's table, and only a table that is open for him; none open, no button; the label follows the picture as he drags) holds `{ mode: 'learn', table, lit: [row] }` (`openLookup`) and opens the Times tables view: Learn on that table, all 13 rows drawn, the `lit` rows marked (`data-lit`, `aria-current`) and the first brought into view. `lit` is kept only in Learn and only for rows of the table (`tidyPlace`).

- The list: the 13 tables ×0 to ×12, each **Solid**, **Learning** or locked. A table is open when `standingOf(cell, tableLevels(kept), extent)` says `open`: a grown-up's tick (or the next-table rule) opens it,
  and its tries make it solid. A table that is not open says what it waits for: `Opens when x3 is solid` for ×4 (the table before it in the school order, `opensWhen`), and `A grown-up can open it` for ×0, ×1 and any
  table whose predecessor is already solid. Tries are kept for a table, not a fact, so the chips work on the list of tables.
- The chips, Any, Solid and frontier (first), Solid only: Any shows all 13, a table not open as **Not yet**; Solid and frontier shows all 13, a table not open as **Locked**; Solid only lists only the tables that are solid.
- The strip (mw-g2cslw4.46, `table-strip.tsx`): every open table on the list shows one line of 13 cells in the four groups of `BITES` (a row's mark: empty is new, half full is nearly, a tick is know it, a cross is look again; the tick and the cross are `table-marks.tsx`'s), a line under the pieces he holds, and the end marks, `right` of the rule's and filled as `right` less `rightsToSolid`; a solid table draws its unmarked rows as known and shows the word Solid where the marks were. It is one image with one label in words, and its cells are not buttons. What it reads and says is `stripReading` in `times-tables-list.ts` (from `MathsKept.tablePath`, `tableTries` and the node's rule; a keep with no `tablePath` is 13 new cells). Under it the words read 'You know 8 of 13. 4 more right in Math.' (`moreRightLine`); the old 'Solid at 4 of 5 right in Math: 2 so far' stays on a table's own Learn, Drill and Fill screens. The key of four cells (`StripKey`: Know it, Nearly, Look again, New) sits once under the chips.
- Learn on an open table opens on cards, a sitting of two new facts and one card at a time (mw-r3lxnc9.15, `learn-cards.ts` and `learn-cards.tsx`; docs/times-tables-path.md, "2. Learn"); "See the whole table" on a card, a held place with lit rows, or a table with no row left to learn shows the chart: its 13 facts with their products (the Governor's decision of 2026-12-03: Learn shows the products, as a study chart; every tutor link lands in Drill). A tap on a row says it out loud
  ('4 times 7 is 28') through the one speech engine. The screen tells the tutor its name and which table, never a product.
- `times-tables-place.ts` is the small held place a screen is asked to open at (`holdPlace({ mode: 'learn', table: 4 })` before `openView('times-tables')`); the screen takes it once, and a screen opened by hand shows the list. The mode `facts` (no table) opens the square of his facts.

## Drill and Fill on a table (mw-g2cslw4.5)

An open table has three buttons on the list, **Learn**, **Drill** and **Fill**, and the held place takes `mode: 'drill'` or `'fill'` as it takes `'learn'`.

- Drill (`times-table-drill.tsx`, learn-kit/table's `startRun`, `gradeCell`, `scoreOf`, `drillMissed`): the 13 rows with their products blank. He taps a row and answers by the number tiles or by voice (`DoForm`, ask-forms.tsx);
  the phone checks it with `checkAnswer`, never self-graded. A right answer fills the row with its product; a wrong one, or **Not sure**, shows the hint and leaves the row blank (the product is never shown for a miss).
  A wrong row is Missed for the round and closed to a second try. When every row is graded the round ends with its count (`9 right, 3 missed`) and **Drill the ones I missed (3)** asks only the missed rows (the rows he had stay shown);
  the button comes again after each such round until none is missed, and then the panel says **All done!** (`table-round-end.tsx`, shared with Fill). **Start again** asks all 13.
- Fill (`times-table-fill.tsx`, `startFill`, `placeTile`, `showTheRest`): the products as shuffled tiles; a tile and a row (either first) place it. A right tile stays in its row, a wrong one goes back to the tiles and its row is Missed for the round (the right product shown, the row closed to a second tile; `table-round.ts`, pure). **Show me** fills the rest, and those rows are missed too.
  The round is done when every row is right or missed: the count, **All done!** when nothing was missed, else **Drill the ones I missed (N)**, which opens a Drill of only those rows (`TableDrill`'s `only`).
- Counting (design decision 4, option A, still to be confirmed): a run's first miss (Drill) or first slip (Fill, **Show me** with rows left counts as one) writes one uncounted try for the table, `recordTableMiss` in maths-flow.ts; the missed-again run is a run of its own.
  Rights here write nothing, so practice never makes a table solid and never opens the next one: that is still Math's, as before. The tutor is told "Drilling the 4 times table", never a product.

## The times tables' path (mw-g2cslw4.40)

`times-table-path.ts` is the rules of `docs/times-tables-path.md` as pure code (no screen, no storage, no words): later stories read it, none of them writes a number of its own.

- `BITES` (0-3, 4-6, 7-10, 11-12) and `ladderOf(bites)`: after each bite but the first comes its join with everything before it, so `LADDER` is 0-3, 4-6, 0-6, 7-10, 0-10, 11-12, 0-12. A piece is `[from, to]`, both rows counted.
- `PATH_RULES`: the three thresholds, each for a piece of `bigPiece` (7) rows or more and for a bite: `pass` (misses a full Drill round may have and still pass the piece), `ready` (rows new or look again a piece may have and still go to Drill, not Fill) and `struggling` (misses at which a round is no longer close).
- `raiseMark(mark, answer)`: the one rule that moves a row's mark. A wrong answer (`missed`) sets look again; a right one (`nearly` with help, `known` from memory) only raises.
- `holdFromRound(first, held)`: every step of the ladder is checked on a round's first answers (`{ '7': false }`, by row), each on its own; the passed ones are merged into what is held, the largest only, lowest first. A held piece is never removed.
- `nextOnLadder(held)` and `nextStep(state)`: the step of the table (none, Math, or Learn, Fill or Drill on a piece's rows, or Drill on the rows to mend). A solid table's unmarked rows count as known (`markCounts` and `nextStep` both read it so).
- `rightsToSolid(tries, rule)`: the fewest right answers in a row that make the table solid; 0 exactly when `right` of the last `of` are right, a counted right lowers it by one, a miss never lowers it. Both numbers come from the rule given.
- `markCounts(state)`: rows known, nearly, look again, new, and held, for the words.

## A fact's record (mw-g2cslw4.65)

`times-facts.ts` is Part 2's per-fact record (design: `docs/times-tables-path.md`, How well he knows each fact) as pure code: no screen, no storage, and the clock a parameter of every function that needs one. The path's marks (a row of one table) are untouched; a record is about the fact, wherever it was asked.

- `factKey(a, b)` names a fact smaller factor first (`4x7` for 4 × 7 and 7 × 4); `ALL_FACTS` is the 91 keys and `factsOfTable(n)` a table's 13 (a fact of two tables is in both).
- `FAST_RULES` (`think`, `tap`, `inARow`, `allow`) is the one place the fast rule's numbers are written, and `FACT_KEEP` the sizes of a record (`last` five, `ms` three). `fastTime(a, b, rules)` is `think` plus a `tap` for each digit of the product and one for Check: 4000, 4500 and 5000 ms.
- `noteFact(known, answer, now, rules)` is the only thing that changes a record, over learn-kit/graph's `nextReview` and `isDue`. The answer says how it was given: `recalled` (Math, or a first Drill answer), `timed` (Time me, with `ms`), `helped` (a right writes nothing, a miss is a miss) or `chosen` (Fill, Learn, the playground: nothing). A right moves the review on only when the fact is due or has no record; a miss always counts, empties `ms` and removes `fast`. It returns a new record, or the one it was given when nothing is written (undefined for none).
- `factLevel` reads `new`, `look-again`, `know-it` or `fast` from a record; `tableFast` (12 of 13) and `tableFastCount` read a table; `levelCounts` and `dueCount` give the numbers for the words and for a grown-up's line. None is stored.

## The facts are kept (mw-g2cslw4.66)

`fact-store.ts` keeps what he has shown of each times fact in one value of its own, `sf-maths-facts:<profile id>` (`FactsKept`: `facts` by key, and `times` by table, which `noteRun` fills). A `FactStore` is `load` and `save`: `memoryFactStore` for a test and for a flow given none, `storageFactStore(profileId)` over localStorage (an empty Storage, a value that is not JSON, or one of the wrong shape reads as no facts and no times; a full Storage loses the record, never the session). `noteAnswers(store, answers, now)` is the one writer of a record: it loads, puts each answer through `noteFact`, saves, and saves nothing when no answer wrote anything; writes to one store wait their turn, so two at once both land. `noteRun(store, table, run)` puts a finished round of Time me into the table's `times`: the best by `betterRun` (an equal round does not replace it) and the last five rounds, oldest first (`TIMED_RULES.keep`); it takes its turn in the same queue as `noteAnswers` and carries the facts through untouched. A table never timed has no entry. It never touches `sf-maths-keep:`.

`createMathsFlow` takes `facts` and, at each graded answer (`noteTimesFact`, beside `markTableRow` in `answerDrill`), writes the fact `factOf` reads off the problem, whether or not the question carries a table: a first asking with no hint is `recalled` (a right or a miss), a hinted right or a right on the second asking is `helped` (a right writes nothing), and a problem that is not a times fact writes nothing. The flow holds no copy of the facts: it loads the keep once and saves that copy whole, so a fact held there would be wiped, and each write is `noteAnswers`' own load, change and save. `MathsWorld` gives the flow `storageFactStore` for the child.

## The round of Time me (mw-g2cslw4.71)

`timed-round.ts` is Part 2's timed round (design: `docs/times-tables-path.md`, Time me) as pure code: no screen, no storage and no timer, and the clock a parameter of every function that needs one. A `TimedRound` is a value; each function gives a new one.

- `TIMED_RULES` (`awayAt` 3, `cap` 20000, `keep` 5) is the one place the round's numbers are written; `startTimed(table, seed, rules)` takes other rules and keeps them on the round.
- `startTimed` asks the table's 13 facts once each, in an order the seed decides that is never the table's own order (up or down), each either way round (`swapped`; `factItem(fact, table, swapped)` draws the question). The same seed gives the same round.
- Each answer reads the clock twice: `shown(round, now)` when its question is drawn and `answered(round, right, now)` when he checks. Its time is the difference, at most `cap` and never below nothing; no time runs between an answer and the next question being shown. Not sure is `right = false`. A miss is not asked again in the round.
- `paused(round)` (the page was hidden) throws the open question's time away; the same question is asked again when it is next shown.
- `roundState` is `asking`, `done` or `away`: the third miss (`awayAt`) puts the clock away, even on the last question, and every later call changes nothing. `resultOf(round, now)` is a `TimedRun` (`right`, `of`, `ms`, `at`) for a `done` round and null otherwise: a round put away has no result.
- `betterRun(run, best)` is true when `run` is the better round: more right beats faster; among all-right rounds less time wins; below all right, and for equal times, `best` stands (the earlier). With no best, any round is better. `TimedRun` is defined here and re-exported by `fact-store.ts`.

## Time me, the screen (mw-g2cslw4.72)

`times-table-timed.tsx` (`TableTimed`) draws Part 2's Time me (design: `docs/times-tables-path.md`, Time me) over `timed-round.ts`. It opens from "Time me", a quiet button on the list's row of a table that `timeMeOffered` allows: solid, no row marked look again (`tablePath` `missed`), and `timingOn` (a grown-up has not switched it off). The place gains the mode `time` (`times-tables-place.ts`; kept only for a table, with no ring and no lit rows), and a held place of it on a table that does not offer it opens the list. The screen tells the tutor "Timing himself on the 4 times table", never a product.

- The ready card (heading "Time me", "13 questions. Right first, then fast.", his best as "Your best: 13 of 13 in 47 seconds." or "Your best: 12 of 13.", and Go) is spoken once; nothing is timed until Go.
- A question is the table's fact on `DoForm`'s tiles with `voice={false}` (no voice bar), Check and Not sure, no Hint. The clock (the `clock` prop, `performance.now` when absent) is read twice for each answer: in an effect after the question is drawn (`shown`) and at Check (`answered`). No timer runs while he thinks: the one timer is the tick's wait of `DURATION.quick` before the next question; a miss shows "Not yet." and the nudge (never the product) and waits for Next. The page being hidden is a `paused` round and the question is drawn again when he is back.
- Each answer writes its row's mark through `markRows` (right is `known`, a miss or Not sure `missed`) and its fact through `noteAnswers` (`how: 'timed'`, with its `ms`); a round that ran to its end writes `noteRun`; the third miss ends it with "Let's put the clock away for now. 3 to look at." and writes no run. It writes no try: `tableTries` are as they were.
- The end reads from `roundWords` and `secondsWords` in `times-tables-list.ts`: the headline ("All 13 right in 52 seconds." and "That is your time to beat."; "41 seconds." and "6 faster than your best."; "12 of 13." and "Get all 13 first. Then go for time."), the result ("13 of 13 · 41 seconds"), his last five as plain numbers with the best bold, then "Drill the ones I missed (3)" (Drill on those rows alone, table first: `rowOf`), "Go again" and "Done". The list shows `bestWords` ("best 41 s", before an all-right round "best 12 of 13") beside Solid while Time me is on.

## The set of 10 (mw-g2cslw4.67)

`times-sets.ts` is the picker of Part 2's sets (design: `docs/times-tables-path.md`, How the 10 are picked) as pure code: no screen, no storage, no clock and no chance of its own. The day, the tables' levels, the facts' records and the seed are all parameters, so the same ones give the same set.

- `SetPool` is `Extent | 'frontier'` and `SET_POOLS` its four values in order: `solid`, `solid+frontier`, `frontier`, `any`. `SET_RULES` (`size` 10, `harder` 3, `aSitting` 3) is the one place the numbers of a set are written; `pickSet` takes other rules (`SetRules`) and reads no number of its own.
- `poolOf(fact, levels)` is a fact's level from its two tables' levels (`tableLevels`' `x4`, `x7`): solid when either table is solid, frontier when one is open and neither is solid, `notYet` otherwise.
- `factItem(fact, table, swapped)` is the fact as a question, `4 × 7 = ?` or `7 × 4 = ?`, asked of one table (`table` on the item, which decides whose try it is) with that table's own hint; `factOf` reads it back.
- `pickSet({ pool, levels, facts, now, seed, rules })` gives the questions (`SetPick`: the fact, its table, its level, the way round and the item). Solid only and Frontier only draw only their own facts; Solid and frontier takes `harder` from the frontier and the rest from solid, and the side with more fills a side with too few; Any is every fact, ordered as solid facts are. Solid facts: the due first (longest overdue first), then no record, then a record that is not fast, then fast, the longest unasked first. Frontier facts: answered right last, then missed last, then never met. The seed settles ties, the order of the set and the way round of each question. A fact is in a set once; a pool with fewer facts than the set wants gives what it has, and one with none gives an empty set.
- A fact is asked of a table of its two whose level is the fact's own, the later in the school order when both are (×0 is first); under Any a fact of two closed tables carries the later and is `notYet`, so its answer must count for nothing (the flow's guard, a later story).

## A Math round aimed at one table (mw-g2cslw4.42)

`createMathsFlow({ ..., aim: { table } })` (design: `docs/times-tables-path.md`, The Math round aimed at one table) is a narrower door to the one counting rule, `answerDrill`, which it does not touch. With an aim the flow runs no placement (the keep's stays as it was, null or not) and plans no other node: it makes `of` problems of `times-tables` with only that table open (`makeProblems(node, { open: [table] })`) and asks them as stage `frontier`.

- **Ends.** `question()` is null at solid (`rightsToSolid` is 0), after `of` first askings, and at the miss that leaves fewer askings than the steps left. A problem answered wrong is put once more, and that second asking is not one of the `of` and counts for nothing. An aim at a table that is not in `MathsKept.tables` asks nothing and writes nothing.
- **Every asking can count.** When fewer than `of` of the table's 26 problems (`timesFact(table, 0..25)`) are off the seen ledger, the table's own problems are taken off the ledger before the round; other tables' stay (a problem two tables share, such as 3 × 4, goes with it).
- **The answer** gains `table`, `tableSolid` (`solid` stays the node's), `toGo` and `opened` (the first table newly open after this answer). Only an aimed flow sets them.
- **`round()`** gives `{ table, right, of, toGo, asked }`, read from the node's rule, so the screen writes no number of its own; null with no aim. It is optional on the `MathsFlow` type only so a test's stand-in flow need not have it.

## A Math round of a set, and the three settings (mw-g2cslw4.68)

`createMathsFlow({ ..., aim: { set: pool, size? } })` widens the aim above from a table to a set of 10 (design: `docs/times-tables-path.md`, Sets of 10 questions). No placement, no other node: the flow takes its questions from `pickSet` (the levels from `tableLevels` of the keep, the records from the fact store, the day from its clock, its seed; `size` replaces `SET_RULES.size`), takes those problems off the seen ledger (only those: the rest of the ledger stays), and counts each through the same `answerDrill`.

- **The guard.** A question whose table is not in `MathsKept.tables` (Any asks facts of two closed tables) writes the fact's record and nothing else: no try for the table or the node, no table opened, no review put to the node, no row mark. It applies only to a flow with a set aim; a sitting or a table's round is as it was.
- **Ends.** `question()` is null once the picked set's first askings are done (10, or fewer when the pool has fewer facts, none when it has none). A miss is put once more and that second asking is not one of them; the miss that is the last asking is not put again.
- **The answer** carries the table the question was asked of (`table`, `tableSolid`, `toGo`, `opened`), as the table's round does.
- **`round()`** gives `{ pool, size, asked, right }` (`MathsSetRound`; `right` is first askings right with no hint); a table's round still gives `{ table, right, of, toGo, asked }`, so a screen tells them apart by `'table' in round` (`MathsWorld` draws only the table's).
- **The keep** gains `focus` (`'times-tables'`, absent is all of Math), `sets` (a `SetPool`, absent is `solid+frontier`), `timing` (`false`, absent is on) and `focusSince` (ms; present only while the focus is on), read by `focusOf`, `setPoolOf`, `timingOn` and written by `setFocus(keep, focus | null, now)` (on notes `focusSince` from `now` unless it was already on; off removes both), `setSetPool` and `setTiming` beside `setOpenTables`. Each loads, changes its own field and saves; as with the marks, a living flow saves its old copy whole, so a screen that changes one remounts its flow.

## Focus on the Math screen: the selector and the set's cards (mw-g2cslw4.69)

The screen side of a round of a set (design: `docs/times-tables-path.md`, Focus and Sets of 10 questions). `MathsHome` in `src/shell/screens/maths.tsx` reads the child's keep (`storageKeep`) when Math opens and again after the selector writes. When at least one table is open (`tables`) the heading's action is `FocusSwitch` (`focus-switch.tsx`: a group "Math asks" of two buttons, "All math" and "Times tables", `aria-pressed`), otherwise today's "Times tables" button, which opens the list. A tap on the selector writes `setFocus` and reads the keep back. With the focus on and no held table aim and no given flow, Math is drawn with `aim={{ set: setPoolOf(kept) }}`; the component's `key` holds the focus and the pool, so a change of either remounts it with a new flow (a living flow would save its old copy of the keep over the change). A focus kept with no table open is ignored: Math is All math, with today's button.

`MathsWorld` with a set aim (`SetAim`, `set-words.ts`) makes no flow until Start (`makeFlow(pool)` when a test gives one; a given `flow` is the first set's), so the start card reads the keep as it stands. The start card (`StartCard` in `set-cards.tsx`): "10 questions" (`SET_RULES.size`), the chips Any, Solid and frontier, Frontier only, Solid only (a group "From", the kept one pressed, a tap writes `setSetPool`), the one line under them and Start, and "See the tables" when `onSeeTables` is given. A chip with nothing to draw on (Solid only with no solid table: `poolHasFacts`) shows the list's sentence ("No table is solid yet. ...", `howSolid()`) and "Use Solid and frontier" in place of Start. In a set the heading carries `data-testid="set-place"`, "4 of 10" (a problem put once more keeps its number), and the tutor is told "Focus: times tables" and "Question 4 of 10" with the problem and never the product (`screenReport(question, set)`). The end card (`SetEndCard`) is the plain score (a tick or a cross for each first asking, one image labelled "8 of 10 right"), the line (shown and said once: "10 of 10.", "8 of 10. Two to look at.", "These are hard right now. That is how learning starts.", the path's solid and open sentences for the tables the set moved, read as the keep after the set less the keep before it, and on the third set of a sitting "That is 30 today. A good place to stop."), one primary button and the quiet ones, chosen by `endCardOf` from the table under How a set ends. "10 more" and "A gentler set" start the next set at once (no start card); "Practice the x7 table" is offered only for an open table and opens Drill with the fact's row ringed; "See the tables" opens the list; "Done" goes back. The sitting (`SET_RULES.aSitting` sets) is counted in the screen's own state and kept nowhere. Under the line the end card draws the square of his facts (see "The square of his facts"). Leaving a set in its middle loses nothing: each answer was written as it was given, and coming back shows the start card. `set-words.ts`, `set-cards.tsx` and `focus-switch.tsx` are in `american-math.test.tsx`'s `SHOWN` list.

## The square of his facts (mw-g2cslw4.74)

`fact-square.tsx` draws all 91 facts in one picture (design: `docs/times-tables-path.md`, How it feeds the progress picture), from the fact store's records by `factLevel`: 13 rows by 13 columns, 0 to 12, under two headings, both halves drawn, so the cell of 4 × 7 and the cell of 7 × 4 are one fact (`factKey`) and carry the same `data-state`. A cell is `new`, `look-again`, `know-it` or `fast`, told by sign and shape as well as colour (`data-sign`: an empty dashed cell, a cross, a full cell, a full cell with a bolt) and it holds no product. The words under it count facts, not cells (`squareWords` in `fact-square-words.ts`: "You know 34 of the 91. 21 are fast.", the second sentence left out when none is fast, 0 for an empty store); the whole picture is one `role="img"` whose label says the same in words (`squareLabel`) and its cells are `aria-hidden`.

The cells are about 23 px at a phone's width, under what a finger needs, so they are not buttons: the facts at look again are listed under the words as buttons of full size ("Look again" group, `MAX_LOOK_AT` = 6, in the order of the 91). Each opens its table in Drill with the row ringed through `onLook({ table, ring })`: the table is the larger factor when it is open, else the smaller, and a fact with neither table open (or no `onLook`) is not listed. The facts that changed in a set (`changed`, fact keys) carry `data-changed="true"` and a ring, and arrive one fact after another (`animate-sf-arrive` in `index.css` on `--sf-duration-base`, a delay of at most `instant` for each fact so that all are in within `second`); under the phone's reduced motion they carry the mark and no delay.

Two places draw it. The Times tables list has a quiet "All my facts" in its heading's row beside "Playground": it opens the square (the held place's mode `facts`, `FACTS_PLACE`; the tutor is told "Looking at all his facts") and Back returns to the list; a fact to look at opens Drill, and leaving that goes to the list. A set's end card (`SetEndCard`'s `square`) draws it under the line: `MathsWorld` keeps the fact store's records as the set starts (`facts`, its own prop, the flow's store; the child's own on the phone when absent) and reads them again when the set is over, and a fact has changed when its record is not what it was. `fact-square.tsx` and `fact-square-words.ts` are in `american-math.test.tsx`'s `SHOWN` list.

## "Make ×4 solid": the aimed round on the Math screen (mw-g2cslw4.43)

The screen side of the aimed round. The Times tables list shows a quiet "Make ×4 solid" button (`TimesTables`' `onMakeSolid`; the shell screen passes it, a bare `TimesTables` draws none) on every open table that is not solid. A tap holds an aim (`solid-round.ts`: `holdAim`, `peekAim`, `clearAim`, after `times-tables-place.ts`, one slot, never kept over a reload) and opens Math through `openSolidRound`; `MathsHome` in `src/shell/screens/maths.tsx` is drawn anew each time Math opens, peeks the aim once and clears it, so a Math opened by hand is the Math it always was (and has the Times tables button, or the focus selector when a table is open; an aimed one has none in its heading).

`MathsWorld`'s `aim` prop makes its own flow with that aim (a given `flow` carries its own). With an aim: the heading is "Make ×4 solid"; under it the steps to solid (`solid-round-view.tsx`: `right` marks, `right` less `toGo` filled, a tick in a green disc against an empty ring, one image with one label); and until the first answer the promise, "5 questions. 4 right makes ×4 solid.", shown and said once. Every number is read from `flow.round()`, so a rule of 3 of 4 changes them. A counted right says "Right. One step closer." (the last one "Right. That is the last step."). The round ends where `question()` is null: at solid the panel says "×4 is solid! You earned that. ×6 is open now." with "Go to the ×6 table" (Learn on that table), short it says "3 right. 2 more will do it." with "Practice the x4 table" as before (the row of the last miss, else of the last fact asked; Story 10 turns it into the missed rows). A table that is not open says so. The end is said once. The words are `solid-round.ts`'s, and both new files are in `american-math.test.tsx`'s `SHOWN` list.

## The table family (mw-9m54psq.3)

The design is `docs/kestrel-home.md`, section 2 (What a table family is; How today's times code maps onto it; What is kept, and why nothing moves). `src/learn/table-family/` is an operation as data and the pure functions that take any family; it imports `learn-kit` and nothing of the app, which `tests/unit/table-family.test.ts` holds by reading every file's imports.

- `family.ts`: `TableFamily` (`id`, `sign`, `code`, `tables`, `rows`, `order`, `commutes`, `fact(table, row)` giving `{ left, right, answer }`, `hint(table)`, `rules.fast`, `words`, `picture`), `FamilyWords` and `FactRules`. `RoundsFamily` adds what the rounds read: `bites` (the small pieces a table is learned in) and `rules.path`, `rules.sets` and `rules.timed` beside `rules.fast`; `MathsFamily` extends it.
- `facts.ts`: `factKey(family, table, row)` (the fact as its table writes it, with the family's code between: `4x7`, smaller first when the family commutes; `28d4` for 28 ÷ 4), `allFacts`, `factsOfTable`, `tablesOfFact`, `tableKey` (`'4'`), `fastTime` (think, and a tap for each digit of the family's answer and for Check), `noteFact`, `factLevel`, `tableFast`, `tableFastCount`, `levelCounts`, `dueCount`, `FAST_RULES` and `FACT_KEEP`. A record's shape (`FactKnown`) is the one the times tables have always kept.
- `open.ts`: `tidyTables`, `newestTable`, `nextTable`, `recordTableTry`, `openNext`, `allTablesSolid`, each taking a family and its `order`; the node's rule comes in as `isSolid`.
- `grid.ts`: `tableOf` (a `learn-kit/table` `Table`, id `<family>-table-<n>`), `needOf` (`x4`), `levelsOf(family, kept, isSolid)` and `readFact` (the two numbers of a problem the family writes, or null).
- `path.ts` (mw-9m54psq.4): a table's path to solid for any family. `ladderOf(bites)` makes the ladder from the family's own bites, whose last step is the whole table; `nextStep(family, state)`, `holdFromRound(family, first, held)` and `markCounts(family, state)` read the family's ladder and `rules.path`; `raiseMark`, `pieceSize`, `allowanceFor` and `isStruggling` are the same for all; `BITES` and `PATH_RULES` are the times family's numbers.
- `sets.ts`: the set of 10 for any family. `pickSet(family, options)` draws from `allFacts(family)` by the levels of the family's tables (each under `needOf`), asks a fact of one of its tables (the later in the family's `order` when both fit) and writes it as the table does (`4 × 7 = ?` either way round where the family commutes, `28 ÷ 4 = ?` where it does not); `poolOf`, `factItem`, `SET_RULES`. Its `generator` (mulberry32) and `shuffled` are the one seeded generator of the folder: the same seed gives the same set and the same round.
- `timed.ts`: the timed round for any family. `startTimed(family, table, seed)` asks each fact of the table once, never in its own order; `answered`, `shown`, `paused`, `resultOf`, `betterRun` and `TIMED_RULES` need no family.

`src/learn/maths/times-table-path.ts`, `times-sets.ts` and `timed-round.ts` keep every name and signature they had, each a binding of these to `TIMES`; `tests/unit/table-family-rounds.test.ts` holds the times family's sets, rounds and steps as they were before (written into the test by hand from origin/main's code) and the same rules for a made-up family of 11 rows that does not commute.

`src/learn/maths/families/` binds a family to Math: `MathsFamily` adds `nodeId` (`times-tables`) and `view` (`times-tables`, a plain string so that `src/learn` imports nothing of `src/shell`; the test holds that it is a view). `TIMES` is the first and only family; `MATHS_FAMILIES` lists it. Every name the app imported from `times-tables.ts`, `times-table-grid.ts` and `times-facts.ts` is kept with its signature, now a one-line binding of the generic function to `TIMES`, so no caller changed.

Nothing stored moved. The times family reads and writes `sf-maths-keep:<id>`, `sf-maths-facts:<id>` and `sf-maths-graph:<id>` at the same keys and in the same shapes, with no migration. `tests/fixtures/maths/kept-0-2-71.json` is one child's three values as 0.2.71's own writers made them, and `tests/unit/table-family-kept.test.ts` reads it through the old names and through the family and finds the values 0.2.71 read, written into the test by hand: each table's level, marks and held pieces, the level of each of the 91 facts, each record's schedule field for field, its times and fast mark, the count due at fixed clocks and each table's best. Never regenerate that fixture with newer code: it is what was stored.

## The family's screen and the lens over the keep (mw-9m54psq.25)

The design is `docs/kestrel-home.md`, section 2 (What is kept, and why nothing moves; One screen for any family) and section 5.

- `family-store.ts` is the lens: `familyPartOf(kept, family)` and `withFamilyPart(kept, family, part)` read and replace a family's `FamilyPart` (`tables`, `tableTries`, `tablePath`, the shapes of `maths-store.ts`). For `times` the part is the keep's own top-level fields, where 0.2.71 kept them; for any other family it is `MathsKept.families.<id>`. `familyKeep(keep, family)` loads the whole keep, replaces the part and saves; `familyFactsKey`/`familyFactStore` give `sf-maths-facts:<id>` for times (the old store itself) and `sf-maths-facts.<family>:<id>` for any other. A write to one family leaves every other family's part and every other field of the keep deep-equal (`tests/unit/family-store.test.ts`).
- `table-path-store.ts`'s readers and writers, and `fact-store.ts`'s `noteAnswers`, take a family as a last argument (times when none is given) and go through the lens.
- `TimesTables.tsx` exports `TableFamilyScreen` (`family: MathsFamily` and `TimesTables`' props); `TimesTables` is it bound to `TIMES`. The list, Learn, the strip (`TableStrip`'s `family`), the square (`FactSquare`'s `family`) and the fact sheet read the family: its tables, rows and bites, a row as `rowLabel(family, table, row)` writes it (`times-tables-list.ts`), its name, its short and long names of a table, and a row said in its words. Its levels are `levelsOf(family, part, …)` under the rule of `family.nodeId` (`familyRule`). The Playground door shows only for a family whose `picture` is `array`.
- The square draws a row for each of the family's tables and a column for each of its rows; a cell is `factKey(family, table, row)`, so the two halves fill together only where the family commutes, and in a family that does not each cell is its own fact. Its words count `allFacts(family)`, and its label names the family's kind (the first word of its name) and its ranges.
- A held place (`times-tables-place.ts`) names its `family`; absent is times. `peekPlace(family)` and `tidyPlace(place, family)` read a place against the family whose screen asks, and a place of another family is the list.
- No `×`, `times` or `91` is written in `TimesTables.tsx`, `fact-square.tsx`, `fact-square-words.ts` or `times-tables-list.ts` outside a comment: `tests/unit/family-screen.test.tsx` reads their string literals and JSX text with the TypeScript parser. Drill, Fill and Time me take a family: see the next section.

## Drill, Fill and Time me take a family (mw-9m54psq.26)

The design is `docs/kestrel-home.md`, section 2 (How today's times code maps onto it) and section 5 (`FamilyDrill`, `FamilyFill`, `FamilyTimed`). `TableDrill`, `TableFill` and `TableTimed` take an optional `family` (a `MathsFamily`, times when absent) and `TableFamilyScreen` hands them its own; nothing a times child sees changes (`tests/unit/times-table-practice.test.tsx`, `times-table-timed.test.tsx`, `table-round.test.ts` and `practice-table.test.ts` are unchanged).

- A row is the family's fact as it writes it: `tableOf(family, table)` gives Drill's and Fill's rows (label, answer), `drillItem(table, row, family)` the question (`14 − 2 = ?`), the answer and the family's hint; Fill's tiles are the family's answers; Time me asks `factItem(family, fact, table, swapped)` for each fact of `startTimed(family, table, seed)` and its row is `rowOf(table, fact, family)`. The lists are named from `family.words.table` ("Drill the 4 times table", "Fill the 4 times table").
- Marks, held pieces and facts go through the lens: Time me's marks are `markRows(keep, table, answers, family)`, every answer is `noteAnswers(facts, answers, now, family)` (so the fast time counts the digits of the family's answer, `fastTime`), and a round's result is `noteRun`, in the facts the screen is given (a family's own, `familyFactStore`). A fact's key is `factKey(family, table, row)`.
- A run's first miss (Drill) or slip (Fill) writes one uncounted try through `recordFamilyMiss(keep, table, family)` (`table-round.ts`; `recordTableMiss` of `maths-flow.ts` is the same for the flow's own keep): under `families.<id>.tableTries` for another family, the keep's top-level `tableTries` for times, never both.
- Never the answer: Drill's banner after a miss names the row and the family's hint ("Not quite: 8 − 2 is missed. A nudge: Count back. ...") and Time me's nudge is the hint; the away card says only how many to look at. `tests/unit/family-practice.test.tsx` holds it for a made-up family and for times.
- "Visualize it" (the array board) is drawn only for a family whose `picture` is `array`.
- The labels: `practiceLabel(table, family)` and `lookupLabel(table, family)` ('Practice the x4 table', `needOf`: the family's code and the table), `makeSolidLabel`, `promiseLine`, `stepsLabel`, `solidLine`, `openedLine`, `openedLabel`, `notOpenLine` and `endLineOf` (`solid-round.ts`) name a table by `family.words.short`. `practiceFor(problem, asked, family)` reads the fact with `readFact`; `openTablesOf(levels, family)`; `openPractice` and `openLookup` hold a place naming the family and open `family.view`. The aim of an aimed round names its family since mw-9m54psq.27 (next section).
- A family other than times pays no rewards from its practice yet: `earn` is not passed on (the earnings are worded and kept once for times); the story that gives a family its earnings gives it back.

## Math's focus, sets and aimed rounds take a family; a family's route and Grown-ups row (mw-9m54psq.27)

The design is `docs/kestrel-home.md`, section 2 (What a table family is: `nodeId` and `view`; How today's times code maps onto it: `maths-flow.ts`, `focus-switch.tsx`, the Grown-ups row; What is kept). Nothing a times child sees changes (`maths-flow.test.ts`, `maths-red-round.test.ts`, `maths-times-tables.test.ts` and `grown-ups-times-tables.test.tsx` are unchanged); `tests/unit/family-flow.test.ts` and `tests/unit/grown-ups-families.test.tsx` hold the rest with a made-up family that does not commute, bound to the node `subtract-within-20`.

- **The flow reads a family wherever it read the times tables.** `createMathsFlow` takes `families` (the registry, `MATHS_FAMILIES` when absent) and `familyFacts` (the store of a family other than times; `facts` is times'). The node of a question names its family by `nodeId`; a counted try is the table's own in that family's part of the keep (`familyPartOf`/`withFamilyPart`), the next table opens by the family's `order`, the node is solid when every table of the order is, a row's mark and a fact's record are the family's (`readFact`, `withMarks(…, family)`, `noteAnswers(…, family)`). A problem of a node that is no family's is read as a times fact, as before.
- **An aim has a family:** `aim: { table } | { set, size? } | { red }` with `family?: MathsFamily` (times when absent). The aimed round asks the table's own problems through the family's rows (the times node keeps its own `openItem`), the set is `pickSet(family, …)` over its levels and its facts, the red round reads and marks its part.
- **The focus is a family's node** (`MathsKept.focus?: string`; `'times-tables'` is the times tables, as before). `focusedFamily(kept, families)` is the family whose node it names, when it has a table open; `familiesOpen(kept, families)` lists the families with a table open, which `FocusSwitch` (`families`) draws after "All math", each by its name. `setFocus(keep, nodeId | null)`; `setOpenTables(keep, tables, family)`. `sets` and `timing` stay one setting for every family: they are the child's.
- **A family's screen is a route of the registry:** `src/shell/screens/maths.tsx` draws `TableFamilyScreen` for the family whose `view` is the view (its `MathsWorld` takes `families`, the registry when absent); no line there names a family. "Make −2 solid" and "Math on my red rows" hold an aim with the family's id (`openSolidRound(table, open, familyId)`, `solid-round.ts`), and Math draws `MathsWorld` with `family`, the aim's or the one in focus.
- **Grown-ups draws one `FamilyRow` for each family** of the registry (`ParentScreen`'s `families`): its ticks open its tables under its own part, its switch is "Only <family name> in Math" (its node), and the set's pool and Time me write the one setting. `TimesTablesRow` is the times row, with every id and word as it was; another family's ids start with its id. The report under it (`TimesTablesReport`'s `family`) counts and names its own facts.

## What Math earns (mw-9m54psq.6)

The design is `docs/kestrel-home.md`, section 1 (Rewards are shared; What Math earns, beside Spelling). Math says what happened and `earn` (`src/rewards`) says what it is worth; nothing under `src/worlds/maths` or in `src/shell/screens/maths.tsx` names a coin, the streak, the tracker or a session repository (a test greps for it).

- `maths-earnings.ts` is pure: `answerEarnings(happened)` gives the Earnings of one answer. A right answer from memory with no hint is a `right` (a times fact only when it was due or had no record, the fact record's own rule "right today counts once"); a `chosen` or `helped` answer, and a wrong one, is nothing; a fact whose level became fast is `mastered` with once `maths:times:<key>:fast` (label "7 × 8 made fast"); a table that became solid is a `set` with once `maths:times:x<n>:solid` (label "×4 made solid"). A label names the fact or the table, never the product. `sittingEarning` is one `sitting` for what a round held, none when nothing was answered; `payEarnings` is the one place Math calls the `earn` it is given.
- `noteAnswers` (`fact-store.ts`) returns the facts it changed as `FactChange` (record before, record after, and whether the fact was due or new when answered), so the caller can see a fact become fast.
- The flow puts `earnings` on each `MathsAnswer` (placement answers included): its `how` is `recalled`, or `helped` for a right after a hint or on the second asking of a problem; a table made solid is read from the table's own tries before and after the answer. A flow stand-in with no `earnings` earns nothing.
- `MathsWorld` is given `earn` (a prop; `src/shell/screens/maths.tsx` makes it from the open child and the rewards) and calls it at each answer in Math, in a set, an aimed round and a round of red rows. It holds the first askings answered and says one `sitting` when a set of 10, an aimed round or a round of red rows ends, or when Math is left with answers given. `TimesTables` passes `earn` to Drill, Fill and Time me: Time me says each timed answer (`how: 'timed'`) and one sitting when its round ends; Drill says a first answer in a full round (a round of missed rows earns no right) and a sitting when the round ends; Fill's answers earn nothing (choosing a tile is not recall) and its round that ends is one sitting.
- Drill writes its fact now, when it is given `facts` (`TimesTables` gives it): a first answer in a full round is from memory, a round of missed rows writes a fact only for a miss (the times-tables path's Story 24), and a fact must have a record for the rewards to tell it is due.

## What the maths loop handles today

`src/worlds/maths/homework.tsx` (the homework picture, moved from the Tutor's `math-loop.tsx`, which re-exports it) sends the child's typed
answer or a photo of his work to the mill (`sendMath`), which answers with a probe, a confirmation or a close. The turn names the node of
the graph it is about (`node` in `grinds/tutor-turn.request.schema.json`): the one the caller gives, else `nodeForProblem`'s from the
problems below, else none; `sendMath` names only an id the graph holds, and `homeworkNode(turn)` reads it back checked against the graph.
The check of an answer is still the tutor's. Without a licence the picture shows the gate's one line and sends nothing. The graph's
`checkAnswer` is the local check for a drill on a node with no network.

## The SAT Math domains

The 9-12 nodes (and the 6-8 ones that lead to them) are tagged with the content domain of the SAT Math section they prepare for, by name
only: no problem is copied from any test, every problem is written here. A node's `tags` hold `maths`, its band, and its domain:

- `sat:heart-of-algebra` (`HEART_OF_ALGEBRA` in `nodes-algebra.ts`): **Heart of Algebra**, linear equations and inequalities in one and
  two variables, systems, and linear functions and models.
- `sat:passport-to-advanced-math` (`PASSPORT_TO_ADVANCED_MATH`): **Passport to Advanced Math**, quadratics and factoring, powers
  and exponential growth, function notation and the shape of a non-linear function.
- `sat:problem-solving-and-data-analysis` (`PROBLEM_SOLVING_AND_DATA_ANALYSIS` in `nodes-operations.ts`): **Problem Solving and Data
  Analysis**, rates and percent from the operations, and the mean, median and mode, probability, counting and a line of fit from the
  data strand (`nodes-data.ts`).
- `sat:additional-topics-in-math` (`ADDITIONAL_TOPICS_IN_MATH` in `nodes-geometry.ts`): **Additional Topics in Math**, geometry and
  trigonometry: similar triangles, circles and arcs, special right triangles, sine, cosine and tangent, radians, the equation of a
  circle. (The digital SAT calls this domain Geometry and Trigonometry.)

Every 9-12 node of the graph cites one of the four, and a test holds it.

## The competition tier

The `competition` band is the tier above 9-12: the kind of problem the AMC 8 and AMC 10 ask, by the four topic lists those contests
are written from, named here and nothing else taken from them: **Number Theory** (`amc:number-theory`), **Algebra** (`amc:algebra`),
**Geometry** (`amc:geometry`) and **Counting and Probability** (`amc:counting-and-probability`). The tags and `AMC_TOPICS` are in
`nodes-competition.ts`; each competition node carries one. A competition node rests on the 9-12 nodes (and below) it builds on, so
the tier is reached from the roots like every other.

## The goals

`goals.ts` holds the two goals the tutor offers for maths, in `@learn-kit/learner`'s `Goal` shape (an id, a title, the nodes it aims
at). His words: "I want to get an 800 on the math SAT"; "competitive ... at the ... math competitions".

- `sat-maths-800`: every 9-12 node that cites a SAT Math content domain (`SAT_DOMAINS`: Heart of Algebra, Problem Solving and Data
  Analysis, Passport to Advanced Math, Additional Topics in Math), so every domain is aimed at and everything they rest on is on the path.
- `competition`: the whole competition tier, so the four AMC topic lists are all aimed at.

`mathsScaffold(goal, solid)` is learner's `scaffold` over `mathsGraph`: the path still to go, in teaching order from the roots up. For
a child with nothing solid it is the whole goal, starting at the nodes that rest on nothing; a node leaves the path, and its hints and
slower pace with it, as it goes solid. Pass the child's solid node ids.

## The sweep of problem kinds

`PROBLEM_KIND_NODES` in `goals.ts` maps every kind of problem the maths loop and the tutor-turn grind handle today to a node. The
loop (`src/worlds/maths/homework.tsx`) checks whatever answer comes back and takes its node from this table; the kinds are the ones the grind is
shown, in `grinds/examples/tutor-turn/` and `grinds/tutor-turn.eval/`: `problem_kind` is `word` (a story) or `plain` (a bare sum), and
every problem sent today is a whole-number story over one of the four operations. A test reads those files, so a new problem there
that has no row fails by name.

| Kind | Operation | Node | Problems sent today |
| --- | --- | --- | --- |
| `word` | subtract | `subtract-within-20` | 12 stickers give away 5; 15 stickers give away 6 |
| `word` | subtract | `subtract-two-digit` | 24 marbles give away 9; 52 library books, 25 borrowed (the photo of working) |
| `word` | divide | `divide-equal-groups` | 24 pencils shared between 4 tables (also the problem in the photo example) |
| `word` | add | `add-within-20` | 8 shells and 6 more |
| `word` | multiply | `multiply-equal-groups` | 6 rows of 5 carrots |
| `plain` | add, subtract, multiply, divide | `add-two-digit`, `subtract-two-digit`, `times-tables`, `divide-equal-groups` | none yet |

A problem beyond these (a fraction, an equation, a shape) has no kind yet; the maths world names the node it is about and passes it to the homework picture as `node`.

## The nodes

| Node | Band | Rests on |
| --- | --- | --- |
| `count-to-5` | `preK` | nothing |
| `count-to-10` | `preK` | `count-to-5` |
| `compare-groups` | `preK` | `count-to-5` |
| `numbers-to-20` | `K` | `count-to-10` |
| `one-more-one-less` | `K` | `count-to-10` |
| `compare-numbers` | `K` | `compare-groups`, `count-to-10` |
| `ten-and-ones` | `K` | `numbers-to-20` |
| `fair-shares` | `K` | `count-to-10` |
| `place-value-two-digit` | `1-2` | `ten-and-ones` |
| `place-value-hundreds` | `1-2` | `place-value-two-digit` |
| `skip-counting` | `1-2` | `numbers-to-20` |
| `compare-two-digit` | `1-2` | `place-value-two-digit`, `compare-numbers` |
| `halves-and-quarters` | `1-2` | `fair-shares` |
| `place-value-thousands` | `3-5` | `place-value-hundreds` |
| `round-numbers` | `3-5` | `place-value-thousands` |
| `fractions-equivalent` | `3-5` | `halves-and-quarters` |
| `fractions-compare` | `3-5` | `fractions-equivalent` |
| `fractions-add-same-bottom` | `3-5` | `halves-and-quarters` |
| `fraction-of-a-set` | `3-5` | `fair-shares`, `halves-and-quarters` |
| `decimals-tenths` | `3-5` | `halves-and-quarters`, `place-value-hundreds` |
| `ratio-language` | `3-5` | `fair-shares`, `halves-and-quarters` |
| `ratio-equivalent` | `3-5` | `ratio-language`, `fractions-equivalent` |
| `ratio-recipes` | `3-5` | `ratio-equivalent` |
| `add-within-10` | `K` | `count-to-10`, `one-more-one-less` |
| `subtract-within-10` | `K` | `add-within-10` |
| `add-within-20` | `1-2` | `add-within-10`, `ten-and-ones` |
| `subtract-within-20` | `1-2` | `subtract-within-10`, `add-within-20` |
| `missing-number-within-20` | `1-2` | `subtract-within-20` |
| `add-two-digit` | `1-2` | `add-within-20`, `place-value-two-digit` |
| `subtract-two-digit` | `1-2` | `subtract-within-20`, `add-two-digit` |
| `add-subtract-within-1000` | `1-2` | `subtract-two-digit`, `place-value-hundreds` |
| `multiply-equal-groups` | `3-5` | `skip-counting`, `add-within-20` |
| `times-tables` | `3-5` | `multiply-equal-groups` |
| `divide-equal-groups` | `3-5` | `times-tables`, `fair-shares` |
| `add-subtract-big` | `3-5` | `add-subtract-within-1000`, `place-value-thousands` |
| `multiply-multi-digit` | `3-5` | `times-tables`, `add-two-digit`, `place-value-thousands` |
| `divide-with-remainders` | `3-5` | `divide-equal-groups`, `multiply-multi-digit` |
| `order-of-operations` | `3-5` | `times-tables`, `subtract-two-digit` |
| `decimals-add-subtract` | `3-5` | `decimals-tenths`, `add-subtract-within-1000` |
| `fractions-add-different-bottom` | `3-5` | `fractions-add-same-bottom`, `fractions-equivalent`, `times-tables` |
| `fractions-multiply` | `3-5` | `fraction-of-a-set`, `multiply-multi-digit` |
| `fractions-divide` | `6-8` | `fractions-multiply`, `divide-equal-groups` |
| `decimals-multiply-divide` | `6-8` | `decimals-add-subtract`, `multiply-multi-digit`, `divide-equal-groups` |
| `integers-add-subtract` | `6-8` | `subtract-two-digit`, `compare-two-digit` |
| `integers-multiply-divide` | `6-8` | `integers-add-subtract`, `times-tables`, `divide-equal-groups` |
| `exponents` | `6-8` | `times-tables`, `multiply-multi-digit` |
| `percent-of` | `6-8` | `fraction-of-a-set`, `decimals-multiply-divide`, `ratio-equivalent` |
| `evaluate-expression` | `6-8` | `order-of-operations`, `missing-number-within-20` |
| `combine-like-terms` | `6-8` | `evaluate-expression` |
| `distributive-property` | `6-8` | `combine-like-terms`, `multiply-multi-digit` |
| `one-step-equations` | `6-8` | `evaluate-expression`, `missing-number-within-20`, `divide-equal-groups` |
| `two-step-equations` | `6-8` | `one-step-equations` |
| `multi-step-equations` | `6-8` | `two-step-equations`, `distributive-property`, `integers-add-subtract` |
| `equations-both-sides` | `6-8` | `multi-step-equations`, `integers-multiply-divide` |
| `inequalities-one-step` | `6-8` | `one-step-equations`, `compare-two-digit` |
| `unit-rate` | `6-8` | `ratio-recipes`, `divide-equal-groups` |
| `proportional-equations` | `6-8` | `unit-rate`, `evaluate-expression` |
| `coordinate-plane` | `6-8` | `integers-add-subtract` |
| `square-roots` | `6-8` | `exponents` |
| `slope` | `6-8` | `proportional-equations`, `coordinate-plane`, `integers-multiply-divide` |
| `function-machines` | `6-8` | `evaluate-expression`, `coordinate-plane` |
| `slope-intercept` | `9-12` | `slope`, `function-machines`, `two-step-equations` |
| `systems-of-equations` | `9-12` | `equations-both-sides`, `slope-intercept` |
| `inequalities-two-step` | `9-12` | `inequalities-one-step`, `two-step-equations` |
| `linear-models` | `9-12` | `slope-intercept`, `two-step-equations` |
| `absolute-value-equations` | `9-12` | `two-step-equations`, `integers-add-subtract` |
| `multiply-binomials` | `9-12` | `distributive-property`, `combine-like-terms`, `integers-multiply-divide` |
| `factoring-quadratics` | `9-12` | `multiply-binomials` |
| `zero-product` | `9-12` | `factoring-quadratics`, `one-step-equations` |
| `quadratic-by-square-roots` | `9-12` | `square-roots`, `one-step-equations`, `integers-add-subtract` |
| `exponent-rules` | `9-12` | `exponents`, `integers-add-subtract` |
| `exponential-growth` | `9-12` | `exponent-rules`, `linear-models` |
| `function-notation` | `9-12` | `function-machines`, `exponents`, `integers-multiply-divide` |
| `quadratic-vertex` | `9-12` | `function-notation`, `quadratic-by-square-roots` |
| `shape-sides` | `K` | `count-to-10` |
| `solid-faces` | `1-2` | `shape-sides`, `add-within-20` |
| `measure-length` | `1-2` | `subtract-within-20`, `add-within-20` |
| `perimeter` | `3-5` | `add-two-digit`, `shape-sides` |
| `area-rectangles` | `3-5` | `times-tables`, `perimeter` |
| `angles-on-a-line` | `3-5` | `add-subtract-within-1000`, `shape-sides` |
| `volume-boxes` | `3-5` | `area-rectangles`, `multiply-multi-digit` |
| `area-triangles` | `6-8` | `area-rectangles`, `divide-equal-groups` |
| `angles-in-polygons` | `6-8` | `angles-on-a-line`, `multiply-multi-digit` |
| `circles` | `6-8` | `area-rectangles`, `decimals-multiply-divide`, `exponents` |
| `pythagorean-theorem` | `6-8` | `square-roots`, `area-rectangles`, `evaluate-expression` |
| `similar-triangles` | `9-12` | `proportional-equations`, `pythagorean-theorem` |
| `circle-arcs` | `9-12` | `circles`, `fraction-of-a-set`, `angles-in-polygons` |
| `special-right-triangles` | `9-12` | `pythagorean-theorem`, `square-roots` |
| `trig-ratios` | `9-12` | `pythagorean-theorem`, `fractions-equivalent` |
| `radians-and-degrees` | `9-12` | `trig-ratios`, `circle-arcs` |
| `circle-equation` | `9-12` | `circles`, `quadratic-by-square-roots`, `coordinate-plane` |
| `midpoint-distance` | `9-12` | `coordinate-plane`, `pythagorean-theorem` |
| `scaling-areas` | `competition` | `similar-triangles` |
| `circle-angles` | `competition` | `circle-arcs`, `angles-in-polygons` |
| `triangle-inequality` | `competition` | `angles-in-polygons`, `absolute-value-equations`, `pythagorean-theorem` |
| `polygon-diagonals` | `competition` | `angles-in-polygons`, `shape-sides` |
| `picture-graph` | `K` | `compare-numbers`, `subtract-within-10` |
| `bar-graph` | `1-2` | `picture-graph`, `add-within-20`, `subtract-within-20` |
| `mean-fair-share` | `3-5` | `bar-graph`, `divide-equal-groups`, `add-two-digit` |
| `outfit-counting` | `3-5` | `times-tables` |
| `mean-median-mode` | `6-8` | `mean-fair-share`, `compare-two-digit` |
| `probability-simple` | `6-8` | `fraction-of-a-set`, `fractions-equivalent` |
| `overlapping-groups` | `6-8` | `subtract-two-digit`, `probability-simple` |
| `counting-arrangements` | `9-12` | `outfit-counting`, `multiply-multi-digit`, `divide-equal-groups` |
| `probability-compound` | `9-12` | `probability-simple`, `fractions-multiply` |
| `mean-with-new-value` | `9-12` | `mean-median-mode`, `one-step-equations` |
| `line-of-fit` | `9-12` | `linear-models`, `mean-median-mode` |
| `inclusion-exclusion` | `competition` | `overlapping-groups`, `gcd-lcm` |
| `arrangements-with-repeats` | `competition` | `counting-arrangements` |
| `complement-probability` | `competition` | `probability-compound`, `counting-arrangements` |
| `pigeonhole` | `competition` | `outfit-counting`, `overlapping-groups` |
| `count-factors` | `competition` | `divide-with-remainders`, `exponents` |
| `prime-factors` | `competition` | `count-factors` |
| `gcd-lcm` | `competition` | `prime-factors` |
| `remainders-and-last-digits` | `competition` | `exponents`, `divide-with-remainders`, `prime-factors` |
| `arithmetic-sequences` | `competition` | `linear-models`, `multiply-multi-digit` |
| `sum-and-product-of-roots` | `competition` | `factoring-quadratics`, `zero-product` |
| `difference-of-squares` | `competition` | `multiply-binomials`, `exponents` |
| `work-and-rates` | `competition` | `unit-rate`, `fractions-add-different-bottom`, `proportional-equations` |

## How to add a node

1. Pick the band. Open the node file for it, or start `nodes-<strand>.ts` for a new strand.
2. Add `mathsNode({ id, band, name, needs, item })`. `item(i)` returns `[problem, answer, hint]` from the index alone, no random
   numbers and no clock, so the same index is the same item. Make the first five indexes five different problems, and keep the
   hint to a nudge: no number or word in it may be the answer. Name every node it rests on in `needs` (no cycle, nothing from a
   later band).
3. For a new file, export its list and add it to `MATHS_NODES` in `graph.ts`. A node that prepares for a SAT Math domain passes
   `tags: [HEART_OF_ALGEBRA]` (or the Passport tag) to `mathsNode`.
4. Run `TZ=UTC npx vitest run tests/unit/maths-graph.test.ts`. It names the node and the problem: a cycle or unknown need
   (learn-kit's `GraphError`), fewer than 3 items, no name, a bad solid rule, an item that does not check its own answer or accepts a
   wrong one, a hint that is or says the answer, the same problem twice.
5. Keep the doc true: a node is added to the table above, and a band that gains nodes changes the band table.
