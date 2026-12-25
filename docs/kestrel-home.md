# Kestrel's home: Spelling, Math, Tutor

The design of Kestrel's home and of what sits behind it (story mw-9m54psq.1 of epic mw-9m54psq, written 2026-12-17 against
0.2.71, commit 7488921). It changes no code. The build stories are `docs/kestrel-home.plan.json`, and
[Build stories](#build-stories) lists them.

His words (Postern general, 2026-12-17, with two pictures of today's home):

> "[Kestrel] should open to here and all the spelling apps should be essentially I should see spelling I should see math and I
> should see tutor and anything spelling related should be in spelling anything math related should be in math and quite frankly
> the times table ... option should be within math and you know maybe we add you know division table and addition table
> subtraction table right and so build it in a way where it can be expanded ... really make everything elegant"

> "so my son would love to see the games component with the coins and the monsters and and all that ... he'd love to see all of
> that mechanism which currently is attached to spelling he'd love to see that somehow attached to the math as well anything
> else that we add into this system"

And his tone for anything that shows progress (mw-g2cslw4.107): "the stats should be for motivation and they should be true but
they should be for motivation and direction ... it should be something that anybody could digest and get the right thing out
of it".

<!-- toc -->

- [The design on one page](#the-design-on-one-page)
- [1. The home: three doors](#1-the-home-three-doors)
  - [What Home shows](#what-home-shows)
  - [What each door says](#what-each-door-says)
  - [Where every tile, card and row of today's home goes](#where-every-tile-card-and-row-of-todays-home-goes)
  - [What is shared, and where it lives](#what-is-shared-and-where-it-lives)
  - [Rewards are shared: one small interface](#rewards-are-shared-one-small-interface)
- [2. Math: a family of tables](#2-math-a-family-of-tables)
  - [The Math door](#the-math-door)
  - [What a table family is](#what-a-table-family-is)
  - [The four families, as data](#the-four-families-as-data)
  - [How today's times code maps onto it](#how-todays-times-code-maps-onto-it)
  - [What is kept, and why nothing moves](#what-is-kept-and-why-nothing-moves)
  - [One screen for any family](#one-screen-for-any-family)
- [3. Tutor: one door](#3-tutor-one-door)
- [4. Navigation and the back path, the first open, a screen reader, 360 px](#4-navigation-and-the-back-path-the-first-open-a-screen-reader-360-px)
  - [Where everything is](#where-everything-is)
  - [Back](#back)
  - [The first open after the update](#the-first-open-after-the-update)
  - [A screen reader](#a-screen-reader)
  - [A phone 360 px wide](#a-phone-360-px-wide)
- [5. Components](#5-components)
- [6. Pictures](#6-pictures)
  - [The home at 360 px](#the-home-at-360-px)
  - [The Spelling door at 360 px](#the-spelling-door-at-360-px)
  - [The Math door at 360 px](#the-math-door-at-360-px)
  - [A family's screen at 360 px](#a-familys-screen-at-360-px)
- [Build stories](#build-stories)
- [Still to be confirmed by the Governor](#still-to-be-confirmed-by-the-governor)
- [Not in this design](#not-in-this-design)
- [Found on the way](#found-on-the-way)
- [Sources](#sources)

<!-- /toc -->

## The design on one page

- **Kestrel opens on Home, and Home is three doors:** Spelling, Math, Tutor. Each door says two short, true lines: what he has
  done, and the one next step. Nothing else is a door.
- **Under the doors is one shelf of rewards,** shared by every subject: the creature he is growing, his streak, his coins, Games
  and his collection. Spelling and Math both fill it, through one small interface (`earn`), and a later subject plugs in there.
- **Everything spelling is behind the Spelling door** (Start Practice, Learn, Quiz, My Words, Progress). **Everything math is
  behind the Math door** (Math itself, and the tables). Times tables is the first row of a list of table families; division,
  addition and subtraction are later rows of the same list.
- **A table family is data.** One model (`TableFamily`: an operation, its tables, its facts, its rules) and one set of screens
  (the list, Learn, Fill, Drill, Time me, the square) that take a family. A new table is a data file and a route, not a screen.
- **His son's progress does not move.** The times family reads and writes the same three stored values, with the same keys and
  shapes, as today. There is no migration. A test holds it, written before the code changes.
- **The Tutor is one door.** Home's door and the Ask button on every subject screen open the same tutor, and Ask carries where
  he came from, so the tutor knows the subject and Back returns him there.
- **Nothing he knows is lost on the first open.** Every screen keeps its id, Math and Times tables keep their routes, a reopen
  still lands where he left off, and the Math door says once that the times tables are inside it.

## 1. The home: three doors

### What Home shows

Home is the view `home`, as today, and the screen Kestrel opens on when nothing says otherwise (see
[The first open after the update](#the-first-open-after-the-update)). From top to bottom
([the picture](#the-home-at-360-px)):

1. **The greeting row:** his avatar, "Hey, Rowan!" (the heading tests and steps wait for, unchanged), the `Switch` or
   `Profiles` button and the `Settings` gear. These three are today's, in today's places.
2. **The three doors,** one under the other, each the full width: Spelling, Math, Tutor. A door is one button. All three are
   above the fold at 360 x 740.
3. **The rewards shelf,** under the heading "Rewards": the creature card (today's Monster Lab card, by the child's theme) and
   four tiles in two rows: streak, coins, Games, and the collection (Monster Stable, Dragon Lair or Star Atlas, by theme).

There is no grid of sibling tiles any more. Seven tiles and a row become three doors; what was a tile is one tap further in,
inside the door it belongs to.

### What each door says

A door carries its name and two lines, and the lines are the point: **done** (what he has done, said first) and **next** (one
step, and only one). They are read from what the phone keeps each time Home is drawn. They are never a guess and never a goal
he was not given.

The rules of a door line, which a unit test holds (`door-lines.test.ts`):

- True: every number is counted from the stores at that moment. A line with nothing true to say is left out.
- Short: one sentence, 48 characters at most, so it wraps to two lines at worst at 360 px and never ends in an ellipsis.
- One count a line at most ("12 of your 18 words" is one count). No percent sign, no decimal, no time in ms.
- Kind: no line says slow, wrong, behind, only or still. A miss is "to look at again", as the square says it.
- The next line names a thing he can tap to do, in the words of the button that does it.

| Door | Done line | Next line |
| --- | --- | --- |
| **Spelling**, no words yet | (none) | "Add your first spelling words." |
| Spelling, words due | "You know 12 of your 18 words." | "3 are due today." |
| Spelling, words ready | "You know 12 of your 18 words." | "8 words are ready to practice." |
| Spelling, only new words left | "You know 12 of your 18 words." | "4 new words to learn." |
| Spelling, every word mastered | "You know all 18 of your words." | "Games are free. Go play!" |
| **Math**, never opened | (none) | "Let's find out what you know." |
| Math, a table open and not solid | "You know 34 of the 91 times facts." | "Next: make ×6 solid." (or "Next: Learn ×6.", "Next: Fill ×6.", "Next: Drill ×6.", by `nextStep`) |
| Math, rows to mend on a solid table | "You know 34 of the 91 times facts." | "Next: 2 rows of ×4 to look at again." |
| Math, every open table solid | "×10 is solid!" | "Next: Time me on ×10." (when Time me is on; else the graph's next skill) |
| Math, no table open | "3 skills are solid." | "Next: Add within 20." (the first skill of his frontier, by its child-facing name) |
| **Tutor** | (none) | "Stuck? Show me your homework." |
| Tutor, no licence | (none) | the licence gate's own line (`NO_LICENCE_LINE`), and the door still opens |

"Known" for Spelling is `countMasteredWords` over the active words, the count Games already reads; the due and ready counts
are `getWordsDueCount` and today's `practiceReady`. For Math the counts are `levelCounts` (the square's own, so the door and
the square can never disagree) and the next step is `nextStep` of the newest open table. One source for each fact shown.

### Where every tile, card and row of today's home goes

Every thing on today's home (0.2.71, `src/features/dashboard/home-screen.tsx`), in the order it is drawn, and its new place.
Nothing is dropped. A view's id never changes, so the tutor's "go", a kept place and the tests still find it.

| Today on Home | Its label today | Its new place | Opens |
| --- | --- | --- | --- |
| Profiles button | `Switch`, or `Profiles` with one child | Home, the greeting row: unchanged | `profile-select` |
| Settings gear | aria-label `Settings` | Home, the greeting row: unchanged | `settings` (Grown-ups) |
| Avatar and greeting | "Hey, {name}!" | Home, the greeting row: unchanged | (not a button) |
| Progress pill | "{n}% Progress" | Gone as a pill. The Spelling door's done line says it in words; the screen is the Spelling door's `Progress` row | `progress` |
| Due pill | "{n} Due" | The Spelling door's next line on Home, and the "due today" button behind the door | `practice` (the due words) |
| Streak pill | the flame and the count | Rewards shelf: the streak tile | `practice-calendar` |
| Coins pill | the coin and the count | Rewards shelf: the coins tile | `coin-history` |
| Start Practice banner | `Start Practice`, or `Start Learning` | Behind the Spelling door: the first, large button, same words, same rule | `practice` or `learning` |
| Monster Lab card | the theme's name, the milestone, the bar | Rewards shelf: the creature card, now fed by every subject | (not a button) |
| Monster Stable bar | `Monster Stable`, `Dragon Lair` or `Star Atlas` | Rewards shelf: the collection tile | `monster-stable` |
| Progress tile | `Progress` | Behind the Spelling door: the `Progress` row | `progress` |
| Learn tile | `Learn` | Behind the Spelling door: the `Learn` row | `learning` |
| Games tile | `Games` | Rewards shelf: the Games tile. Also the last row behind the Spelling door and behind the Math door | `practice-games` |
| Quiz tile | `Quiz` | Behind the Spelling door: the `Quiz` row | `quiz` |
| Math tile | `Math` | Home: the Math door | `maths-door` (new); its first button opens `maths-home` |
| Tutor tile | `Tutor` | Home: the Tutor door | `door` (the tutor he talks to); "Help with a problem" is inside it |
| Times tables tile | `Times tables` | Behind the Math door: the first row under "Tables" | `times-tables` |
| My Words row | `My Words` | Behind the Spelling door: the `My Words` row | `word-lists` |
| Empty-state button | `Get Started!` | Behind the Spelling door: the first button when he has no words, same words | `list-editor` |

And the tutor's own screen, which is today's landing: its `Home` button becomes Back (Home is where Back goes), and its
`Conversations` button stays.

### What is shared, and where it lives

| Shared by every subject | Where he finds it | Where the code lives |
| --- | --- | --- |
| Who is learning, and Settings (Grown-ups) | Home's greeting row | `src/worlds/grown-ups`, unchanged |
| The Tutor | Home's Tutor door, and the Ask button on every subject screen | `src/features/front-door`, `src/shell/report-screen.ts` |
| Rewards: the creature, streak, coins, Games, the collection | Home's rewards shelf; Games also from each subject's door | the engine `src/rewards/` (new), the pieces `src/features/rewards/`, the screens `src/shell/screens/rewards.tsx` (new: a world of their own) |
| What a sitting earned | the end of a sitting, in any subject | `EarnedLine`, `src/features/rewards/` |
| The voice, the look, the update bar, the tap guard | everywhere | the Shell, unchanged |
| The screen's heading row, a door, a row, a tile | every new screen | `src/kit/` (new, self-contained) |

The four reward screens (`practice-games`, `monster-stable`, `coin-history`, `practice-calendar`) are in the spelling world
today (`src/shell/worlds.ts`, drawn by `src/shell/screens/spelling.tsx`). They move to a fifth world, `rewards`, with their
ids kept. Their routes change (`/spelling/monster-stable` becomes `/rewards/monster-stable`): a kept place with an old route
is let go by `last-route.ts` as any vanished route is, and he lands on Home, where the tile is.

### Rewards are shared: one small interface

**Today** (read from the code, 0.2.71): every reward is paid from the old Spelling screens through `src/shell/use-learner.ts`
and the event bus, and nothing in Math, or in the new Spelling world, earns anything.

- The creature grows by the theme's unit (energy in Monster Lab, scales in Dragon Forge, stars in Star Trail): a right word in
  Practice gives the theme's `progressPerCorrect` (2 in Monster Lab), a session's end gives `progressPerSession` (5) and the
  streak's length. At 50 a creature is done and a pack of three joins the collection (`reward-tracker.ts`).
- A coin is paid for a word mastered (1), and once each for every word learning and every word familiar (1 and 1)
  (`coin-service.ts`). A coin buys one game; with every word mastered, games are free.
- A day counts for the streak when a session had 2 or more words attempted (`streak-repo.ts`), and the calendar is rebuilt
  from the session logs.

**The interface.** A subject never pays a coin and never touches a table. It says what happened, in terms any subject has,
and the rewards decide what that is worth:

```ts
// src/rewards/index.ts
export type Subject = 'spelling' | 'maths'; // a later subject adds its name here, and nothing else in rewards changes

/** One thing a subject says happened. It never says what it is worth. */
export type Earning =
  /** An answer right from memory that counted. */
  | { kind: 'right'; subject: Subject }
  /** A sitting ended: how many he answered and how many were right. */
  | { kind: 'sitting'; subject: Subject; answered: number; right: number; startedAt: number; endedAt: number }
  /** One item proved for good: a word mastered, a fact made fast. `once` is paid one time only. */
  | { kind: 'mastered'; subject: Subject; label: string; once?: string }
  /** A step of a whole set: every word learning, every word familiar. */
  | { kind: 'step'; subject: Subject; label: string; once: string }
  /** A whole set proved: a table made solid. */
  | { kind: 'set'; subject: Subject; label: string; once: string };

/** What an earning paid, for the line at the end of a sitting. */
export interface Earned {
  units: number; // the theme's unit: energy, scales or stars
  coins: number;
  streakDay: boolean;
  reward?: RewardEvent; // a milestone reached, a creature done and its pack
}

export interface Rewards {
  earn(profileId: string, earning: Earning, now?: number): Promise<Earned>;
}
```

`earn` is the only way in. Inside, it is today's machinery and nothing new: `rewardTracker` for the creature,
`coin-service` and the coin repositories for coins, `sessionRepo` and `streakRepo` for the day. It then says so on the bus
(`coins:earned`, `streak:updated`, `reward:earned`), and the shell refreshes the balance and the streak it shows. Spelling
moves onto it first, with no change in what it earns (a test replays a practice session through the old path and the new and
compares every balance). Then Math calls it.

**The price list** is one constant, and no screen writes a number of it:

```ts
// src/rewards/prices.ts
export const PRICES = {
  /** An answer right from memory: the theme's progressPerCorrect (2 in Monster Lab). */
  right: { units: 'perCorrect' },
  /** A sitting ended: the theme's progressPerSession (5 in Monster Lab). The day counts for the streak at `streakAt` answered. */
  sitting: { units: 'perSession', streakAt: 2 },
  /** One item proved for good. */
  mastered: { coins: 1 },
  /** A step of a whole set. */
  step: { coins: 1 },
  /** A whole set proved. */
  set: { coins: 3 },
} as const;
```

**What Math earns, beside Spelling.** The rule in one line: *effort feeds the creature, proof pays coins.*

| What he did | In Spelling (today, unchanged) | In Math (new) | Pays |
| --- | --- | --- | --- |
| An answer right from memory | a word spelled right in Practice | a right answer with no hint that counted: in Math, in a set, in a first answer of Drill, in Time me. A times fact counts when it is due or new, which is the fact record's own rule ("right today counts once") | `right`: 2 energy in Monster Lab |
| A sitting ended | a Practice, Quiz or Games session | a set of 10, an aimed round, a round of red rows, a Drill or Fill round, a Time me round, a Math sitting left with answers | `sitting`: 5 energy, and the day counts at 2 answered |
| One item proved for good | a word mastered | **a fact made fast**, the first time (`once`: `maths:times:4x7:fast`) | `mastered`: 1 coin |
| A step of a set | every word learning; every word familiar | (none) | `step`: 1 coin, once |
| A whole set proved | (none today) | **a table made solid**, the first time (`once`: `maths:times:x4:solid`) | `set`: 3 coins |

So the three things the story asks for: **a right Math answer** feeds the creature exactly what a right spelling word feeds
it; **a fact made fast** pays 1 coin, as a word mastered does; **a table made solid** pays 3 coins.

Why this is fair:

- A right answer is worth the same in both subjects, by the same theme numbers. Neither subject is the cheap way to a creature.
- A coin is never paid for one answer. In both subjects it is paid for something proved over time: a word that reached
  mastered, a fact answered right twice running against the clock, a table that reached solid.
- A table taken all the way pays about what a week's word list pays. A table has 13 facts, about 7 of them new to it (the
  rest are twins he met in an earlier table), so solid and then fast is 3 + 7, about 10 coins. A list of 12 words mastered is
  12. The whole times family is 91 + 39 = 130 coins, over many months.
- It cannot be farmed. Fill and Learn pay nothing for an answer (choosing a tile is not recall, as the fact record already
  says). A fact he knows feeds the creature again only when its review is due, so the thing that pays is coming back on the
  right day, not tapping ×1 forty times. `once` means a fact lost and made fast again, or a table that slipped and came back,
  is not paid twice.
- What he already holds is paid, once. On the first open after the update, the tables already solid and the facts already
  fast are put through `earn` with their `once` ids (as `awardPendingMilestones` does for Spelling today), so his son's coins
  jump by what he has truly done, and each shows in the coin history by name ("×10 made solid").

**What is kept.** No Dexie version. Three optional fields, un-indexed, absent in every row there is:

- `CoinTransaction.subject` (absent is spelling), `CoinTransaction.source` (the `once` id), and the reasons `mastered`, `step`
  and `set` beside today's four. The ledger reads a row from before (`word-mastered` with its `wordId`, `all-learning`,
  `all-familiar`) as already paid, so nobody is paid twice for the past.
- `SessionLog.subject` (absent is spelling). A Math sitting writes a session log like any other, which is what keeps the
  streak and the calendar true; the day's detail says "Math: 10 answers" where it says words for Spelling.
- A closed app unmounts nothing, so while the page is hidden a sitting's count is copied to `sf-maths-sittings:<profile id>`
  (localStorage, not in the backup). The page back takes the copy away; if it never comes back, the next opening of Math or
  a times-table screen pays it, once. Hiding pays nothing. The streak counts it on the day it is paid.

**Where he sees it.** The shelf on Home. And at the end of a sitting, in either subject, one line (`EarnedLine`): "You fed
your monster 12 energy. 1 coin!" A creature that is done shows its pack opening wherever he is: the Shell listens for
`reward:earned` and draws `PackOpening`, which exists and is drawn nowhere today (see
[Found on the way](#found-on-the-way)). Nothing is shown in the middle of a round: a round is never interrupted.

**Games** stay what they are (five word games, a coin each, free with every word mastered). They sit on the shelf because
coins from any subject pay for them, and their gate's words change from "Master more words to earn coins!" to words that
name both subjects. A game made of math facts is a later entry in the same hub, not in this design.

## 2. Math: a family of tables

### The Math door

Behind Home's Math door is the view `maths-door` ([the picture](#the-math-door-at-360-px)):

1. **Start Math,** large, with the Math door's next line under it. It opens `maths-home`: Math as it is today (the placement,
   his frontier, sets of 10 when the focus is on).
2. **Tables:** one row for each table family, in the order of a registry (`MATHS_FAMILIES`). Today that is one row,
   **Times tables**, with its own done and next lines, opening `times-tables` as the home tile did. Division tables, Addition
   tables and Subtraction tables are later rows of the same list: a family that exists and has no table open yet says what
   opens it ("A grown-up can open it", or "Opens when ×2 is solid").
3. **Games,** with his coins.

Math's own heading keeps what it has (the "Times tables" button, or the focus selector once a table is open). Nothing inside
Math or Times tables changes in the stories before the families.

### What a table family is

A family is an operation and everything that follows from it. It is data and a few pure functions, with no screen and no
storage:

```ts
// src/learn/table-family/family.ts
export interface TableFamily {
  /** 'times', 'divide', 'add', 'subtract': what its progress is kept under. */
  readonly id: string;
  /** The sign between the numbers: '×'. */
  readonly sign: string;
  /** The letter between the numbers of a fact's key: 'x' gives '4x7'. */
  readonly code: string;
  /** The tables there are: 0 to 12. */
  readonly tables: readonly number[];
  /** The rows of every table: 0 to 12. */
  readonly rows: readonly number[];
  /** The order the tables open in. A table not in it (×0) is opened by a grown-up and is not needed for solid. */
  readonly order: readonly number[];
  /** 4 × 7 and 7 × 4 are one fact, in two tables. False for divide and subtract: each fact is in one table. */
  readonly commutes: boolean;
  /** A row of a table as it is written, and its answer: (4, 7) of times is 4 × 7 = 28; of divide, 28 ÷ 4 = 7. */
  fact(table: number, row: number): { left: number; right: number; answer: number };
  /** The nudge of a table. Never the answer. */
  hint(table: number): string;
  /** The small pieces a table is learned in; the ladder is made from them (ladderOf). */
  readonly bites: readonly Piece[];
  /** The numbers: the fast rule, the path's thresholds, the set of 10, the timed round. */
  readonly rules: { fast: FactRules; path: PathRules; sets: SetRules; timed: TimedRules };
  /** Every word that names the family, a table or a fact: 'Times tables', 'The 4 times table', '×4', '4 times 7 is 28'. */
  readonly words: FamilyWords;
  /** The picture that explains a fact: the array board for times. None: no "Visualize it", no "Playground". */
  readonly picture?: 'array';
}
```

Everything else is derived, by functions that take a family and are the same for all four: a fact's key, every fact once
(91 for times), the facts of a table, the tables a fact is a row of, the fast time (time to think and a tap for each digit
of the answer and for Check), a fact's record and its level (`noteFact`, `factLevel`), the marks, pieces and next step of a
table (`raiseMark`, `holdFromRound`, `nextStep`), which table opens next (`openNext`), the set of 10 (`pickSet`), the timed
round (`startTimed`, `betterRun`), and the table as a `learn-kit/table` `Table`.

The app binds a family to its place in Math, in `src/learn/maths/families/`:

```ts
export interface MathsFamily extends TableFamily {
  /** The graph node whose rule a table goes solid by, and which is solid when every table of `order` is. */
  readonly nodeId: string;
  /** The id of the screen that shows it, a line of VIEWS in src/shell/worlds.ts. A plain string: src/learn imports nothing of the shell, and a test holds that it is a view. */
  readonly view: string;
}
export const TIMES: MathsFamily = { id: 'times', sign: '×', code: 'x', nodeId: 'times-tables', view: 'times-tables', ... };
export const MATHS_FAMILIES: readonly MathsFamily[] = [TIMES];
```

### The four families, as data

| | Times (today) | Division (later) | Addition (later) | Subtraction (later) |
| --- | --- | --- | --- | --- |
| `id`, `sign`, `code` | times, ×, x | divide, ÷, d | add, +, p | subtract, −, m |
| Tables | ×0 to ×12 | ÷1 to ÷12 | +0 to +10 | −0 to −10 |
| Rows | 0 to 12 | 0 to 12 (the answer) | 0 to 10 | 0 to 10 (the answer) |
| A row, as its table writes it | 4 × 7 = 28 | 28 ÷ 4 = 7 | 4 + 7 = 11 | 11 − 4 = 7 |
| Its key | `4x7` | `28d4` | `4p7` | `11m4` |
| Commutes; facts in all | yes; 91 | no; 156 | yes; 66 | no; 121 |
| Opens in the order | 1, 2, 5, 10, 3, 4, 6, 7, 8, 9, 11, 12 | the same, and ÷n waits for ×n to be solid | its story's to say | its story's to say |
| Picture | the array board | the array board, read the other way, later | none at first | none at first |
| Node | `times-tables` | a new node that needs `times-tables` | `add-within-20` | `subtract-within-20` |
| View | `times-tables` | `divide-tables` | `add-tables` | `subtract-tables` |

A new family is therefore: one data file in `src/learn/maths/families/`, one entry in `MATHS_FAMILIES`, one id in `VIEWS`,
and its node. The Math door, the screens, the flow, the square, the Grown-ups row and the rewards all read the registry. Each
of the three later stories has the acceptance line that proves it: no file is added under `src/worlds/maths/`.

### How today's times code maps onto it

The pure code (`src/learn/maths/`) becomes generic code in a folder of its own, `src/learn/table-family/`, which imports
`learn-kit` and nothing of the app. Every name the app imports today stays, bound to `TIMES`, so no caller and no test changes
in the first two stories:

| Today | Becomes | What changes |
| --- | --- | --- |
| `times-tables.ts`: `ALL_TABLES`, `SCHOOL_ORDER`, `FACTS_PER_TABLE`, `timesFact`, the hints | `families/times.ts`: `TIMES.tables`, `.order`, `.rows`, `.fact`, `.hint` | data, in one object |
| `times-tables.ts`: `tidyTables`, `newestTable`, `nextTable`, `recordTableTry`, `openNext`, `allTablesSolid` | `table-family/open.ts` | each takes a family |
| `times-table-grid.ts`: `timesTable`, `tableNeed`, `tableLevels`, `factOf` | `table-family/grid.ts`: `tableOf`, `needOf`, `levelsOf`, `readFact` | the need of ×4 stays `x4` |
| `times-facts.ts`: `factKey`, `ALL_FACTS`, `factsOfTable`, `fastTime`, `noteFact`, `factLevel`, `tableFast`, `levelCounts`, `dueCount`, `FAST_RULES` | `table-family/facts.ts` | `fastTime` counts the digits of the family's answer; the record's shape (`FactKnown`) does not change |
| `times-table-path.ts`: `raiseMark`, `ladderOf`, `holdFromRound`, `nextStep`, `markCounts`, `rightsToSolid`, `PATH_RULES`, `BITES` | `table-family/path.ts` | the bites are the family's |
| `times-sets.ts`: `pickSet`, `poolOf`, `factItem`, `SET_RULES` | `table-family/sets.ts` | reads the family's facts and order |
| `timed-round.ts`: `startTimed`, `answered`, `resultOf`, `betterRun`, `TIMED_RULES` | `table-family/timed.ts` | reads the family's facts of a table |

The screens (`src/worlds/maths/`) keep their files and gain one prop, `family`, in three later stories:

| Today | Becomes | What changes |
| --- | --- | --- |
| `TimesTables.tsx` (the list, Learn) | `TableFamilyScreen`, with `TimesTables` its binding to `TIMES` | names and labels from `family.words` |
| `times-tables-list.ts`, `fact-square-words.ts`, `set-words.ts`, `solid-round.ts` (words) | the same files | "×", "times" and "91" come from the family |
| `fact-square.tsx` (and the fact sheet of mw-g2cslw4.107) | `FactSquare` with `family` | rows and columns from the family; both halves fill together only when it commutes |
| `times-table-drill.tsx`, `-fill.tsx`, `-timed.tsx`, `table-round.ts` | `FamilyDrill`, `FamilyFill`, `FamilyTimed` | a row's question is `family.fact(table, row)` |
| `table-strip.tsx`, `table-marks.tsx` | unchanged | already about one table |
| `times-tables-place.ts`, `practice-table.ts` | the same files | a place names its family; absent is times |
| `maths-flow.ts` (focus, sets, the aimed and red rounds), `focus-switch.tsx` | the same files | the focus is a family's node; the selector lists the families with a table open |
| `playground/` | unchanged | the times family's picture |
| `src/worlds/grown-ups/times-tables-row.tsx` | `FamilyRow`, one for each family | ticks, focus, the set's pool and Time me, per family |

### What is kept, and why nothing moves

His son's progress is three values in localStorage. The times family reads and writes exactly these, at these keys, in these
shapes. There is no migration, no Dexie version, and no moment at which a value is copied.

| Key | What it holds for the times tables | After |
| --- | --- | --- |
| `sf-maths-keep:<profileId>` | `tables` (open), `tableTries` (by `'4'`), `tablePath` (marks and held pieces, by `'4'` and row `'7'`), `focus: 'times-tables'`, `sets`, `timing`, `focusSince` | The same key and fields. A later family's go beside them under `families.<id>`, in the same three shapes |
| `sf-maths-facts:<profileId>` | `facts` by key `'4x7'`: `last`, `review` (the schedule: step, due, lastWhen, lapses, rights), `ms`, `fast`; `times` by table `'4'`: `best`, `runs` | The same key and shape. A later family has a value of its own, `sf-maths-facts.<id>:<profileId>` |
| `sf-maths-graph:<profileId>` | the node `times-tables` among the others | Untouched |

Why keep them and not move them under one tidy `families.times`:

- A migration is the one place his son's progress could be lost, and it buys nothing a child sees.
- An older build still running (a phone whose worker has not updated, a second tab) reads and writes the old places. With
  the old places still the true ones, old and new builds cannot disagree.
- The price is one small lens, in one file (`src/worlds/maths/family-store.ts`): for `times` it reads the keep's top-level
  fields and the old facts key; for any other family it reads `families.<id>` and the family's own facts key.

**The test** (the first build story writes it before it changes any code): a fixture of the three values as 0.2.71 writes
them (`tests/fixtures/maths/kept-0-2-71.json`: a keep with open and solid tables, tries, marks and held pieces, a focus; a
facts value with records at every level, with schedules, times and fast marks, and a table's best; a graph). Read through the
family, it gives the same level for each table, the same marks and held pieces, the same level for each of the 91 facts, the
same `review` for each record field for field, the same `fast` marks, the same count due at a fixed clock and the same best
times as today's functions give. Then one answer is written through the family, and every record it did not name is equal to
what it was, under the same keys.

### One screen for any family

A family's screen is today's Times tables screen, unchanged for a child, drawn from the family: the list of its tables with
each table's strip, words and buttons (`Learn`, `Drill`, `Fill`, `Time me`, "Make ×4 solid", "Math on my red rows"), "All my
facts" (the square), and "Playground" when the family has a picture. The square of a family that does not commute is the
whole grid with each cell its own fact (12 by 13 for division); the words under it count its own facts ("You know 20 of the
156.").

## 3. Tutor: one door

Today there are two tutor screens and two ways in. The tutor he talks to (`door`: voice, the camera, the talk kept) is the
landing; the older homework screen (`tutor`: a photo of a problem, then the math or reading loop) is Home's Tutor tile and
what the Ask button opens. The screen he asked from is carried for the tutor's next request (`report-screen.ts`), but only
the tutor he talks to ever reads it (see [Found on the way](#found-on-the-way)).

The design:

1. **One door.** Home's Tutor door opens `door`, the tutor he talks to. Its top row is Back, `Conversations`, and one button
   more, "Help with a problem" (the old tile's own words), which opens the homework screen (`tutor`) until the Land Rush
   sweep folds it into the talk. Nothing else opens the homework screen.
2. **Ask opens the same door.** The Shell's Ask button, on every screen that reports itself, opens `door`, not `tutor`.
   Today only Times tables and the unlinked Spelling world report; Math itself has the report ready (`maths-report.ts`) and
   the shell does not pass it on. The story gives Math its report, and the two subject doors report as they are built.
3. **How it knows where he came from.** Each subject screen already tells the tutor its name and a few facts
   (`useReportScreen`: "Times tables", "Drilling the 4 times table"; never a word, a product or an answer). Ask keeps that
   report, and now also the subject: the world of the view he was on (`viewWorld(view)`, so no screen has to say it). The
   tutor's next request carries it in the part it already has (`screen`: the name, and "Subject: Math" as its first fact), so
   the grind's request schema and its examples do not change.
4. **He sees that it knows,** and how to get back: under the tutor's top row, one quiet line and button, "You came from
   Math" and "Back to Math". Back (the button, the phone's own) returns him to the very screen, mid-drill if it was one: the
   trail already holds it.
5. **From Home there is no subject,** and none is made up. The tutor greets as today, and its answer opens a subject as today
   (`world`, or `times_table` straight into Drill with the row ringed).
6. **A later family.** The tutor's answer names a times table by number (`times_table`). Linking into a division table needs
   that field to name a family, which is a change to the grind's answer schema, its instructions and its examples: it is
   said in the division story, not done before.

## 4. Navigation and the back path, the first open, a screen reader, 360 px

### Where everything is

```
Home ('home')
├─ Spelling ('spelling-door')
│   ├─ Start Practice ('practice') · Learn ('learning') · Quiz ('quiz')
│   ├─ My Words ('word-lists' → a list, its editor, tests, trouble words)
│   ├─ Progress ('progress' → a word)
│   └─ Games ('practice-games')
├─ Math ('maths-door')
│   ├─ Start Math ('maths-home')
│   ├─ Times tables ('times-tables' → Learn, Fill, Drill, Time me, All my facts, Playground)
│   ├─ later: Division, Addition, Subtraction tables (the same screen, another family)
│   └─ Games ('practice-games')
├─ Tutor ('door' → Conversations, Help with a problem ('tutor'))
├─ Rewards: streak ('practice-calendar') · coins ('coin-history') · Games · the collection ('monster-stable')
└─ the greeting row: Switch ('profile-select') · Settings ('settings' → About, Share, Requests)
```

Three taps at most from Home to any question: Home, Math, Times tables, Drill.

### Back

One rule, and it is today's: **Back goes where he came from.** The arrow at the top of a screen and the phone's own Back are
the same thing (`goBack` over the history the shell keeps, `last-route.ts`).

| He is on | He came by | Back goes to |
| --- | --- | --- |
| A subject's door | Home | Home |
| Start Practice, Learn, Quiz, My Words, Progress | the Spelling door | the Spelling door |
| Math, Times tables | the Math door | the Math door |
| Drill on ×4 | the list | the list (the screen's own step back), then the Math door |
| Drill on ×4 | the tutor's link, or "Practice the x4 table" in Math | the tutor, or Math: where he was |
| The tutor | Ask on Times tables | Times tables, as he left it |
| Any reward screen | Home's shelf, or a subject's Games row | where he tapped it |
| Home | anything | stays on Home (the guard under the app, as today) |

After a cold reopen in the middle of something, Back still walks the kept trail, and past its oldest entry it lands on Home.

### The first open after the update

A child who knew where Times tables was must find it.

- **He was last in Times tables, in Math, in a drill.** The reopen lands exactly there, as today: `/maths/times-tables` and
  `/maths/maths-home` are the same routes. Back walks the trail he made before the update, which ends at Home, now the new
  one.
- **He was last on Home, or opens fresh.** He lands on Home (today a cold open puts the tutor's screen over Home; see
  [Still to be confirmed](#still-to-be-confirmed-by-the-governor)). The tile he used to tap is gone, so the Math door says
  so, once: a third line on the door, "Times tables are in here now." It shows only to a child who has a table open, and it
  goes for good when he has opened the Math door. The Spelling door says "Your words and games are in here now." the same
  way. The notes are `pwa-kit/tips` (one-time, kept per child), not a new mechanism.
- **Behind the Math door, Times tables is the first row under Tables,** with the same name it had on the tile.
- **A grown-up** reads one line in What's new, written by the landing as for every story.
- **A kept place that no longer exists** (a reward screen's old route) is let go and he lands on Home. No screen is ever
  blank for it: that is `last-route.ts`'s rule today, and a test of the reward world's story walks it.

### A screen reader

- Home is one page with one `h1` (the greeting). The doors are a list of three buttons under a hidden heading "Subjects". A
  door's name is its title and its lines read in order ("Math. You know 34 of the 91 times facts. Next: make ×6 solid."), so
  one swipe says the whole door. Its icon is decoration (`aria-hidden`).
- The shelf is a region labelled by its heading "Rewards". A tile's name is its words and its count ("Streak: 3 days",
  "Coins: 7"). The creature card keeps its own text, and its bar has the text beside it (no meaning in a bar alone).
- A door's screen has one `h1` (Spelling, Math) and its rows are buttons named by their title and their line. The arrow is
  "Go back", the label every screen uses today.
- When one of the three new screens opens, its heading takes the focus (`focus({ preventScroll: true })`), so the new screen
  is announced. The older screens keep what they do.
- The one-time note is plain text inside the door's name. What a sitting earned is a `role="status"` line, said once.
- Nothing is told by color alone: the doors differ by name and icon, the square by shape and sign, as today.

### A phone 360 px wide

- One column. Nothing sits side by side on Home but the greeting row and the shelf's tiles, two to a row (each 160 px wide
  at 360).
- A door is at least 88 px tall, a row and a tile at least 56 px; every tap target is at least the child's own tap size
  (`--sf-tap-target-size`, 48 px), with 8 px between.
- Text wraps and never ends in an ellipsis. At 130 % and 200 % text the doors and tiles grow taller and the page scrolls in
  the Shell's one scroll box; nothing scrolls sideways. Flex children carry `min-w-0`.
- The three doors fit above the fold at 360 x 740 with the Shell's bars in place (64 + 3 x 96 + 3 x 12 = 388 px). The shelf
  may begin under it.
- Nothing new is pinned. The Shell's bars carry the safe areas as today, and the new screens use `min-h-full`, never
  `min-h-screen`, inside the scroll box.
- A Playwright spec in `tests/e2e/phone/` walks Home, both doors, the tutor and back at 360 x 740, 390 x 844 and 412 x 892,
  and at 130 % and 200 % text, from one list of sizes, and ends in `shot(page, name)`.

## 5. Components

**Generic UI** (Lego pieces, candidates for `pwa-kit`). They live in `src/kit/`, a folder that imports React and the theme's
CSS tokens and nothing else of the app; a test reads its imports. Neither kit ships a heading row, a card or a list row
today, and the app has four hand-made copies of the heading row.

| Component | Props | What it is |
| --- | --- | --- |
| `ScreenHeader` | `title: string; onBack?: () => void; backLabel?: string` (default "Go back")`; action?: ReactNode; focusOnOpen?: boolean` | The arrow, the `h1` and one slot at the row's end. The row SpellingWorld, MathsWorld, TimesTables and the Grown-ups home each make by hand |
| `DoorCard` | `title: string; icon?: ReactNode; done?: string; next?: string; note?: string; onOpen: () => void` | One large button: a name and up to three lines. Home's doors, and "Start Math" and "Start Practice" behind them |
| `RowLink` | `title: string; detail?: string; icon?: ReactNode; trailing?: string; onOpen: () => void` | One row that opens a screen: the rows behind a door, a family's row |
| `StatTile` | `label: string; value: string; icon?: ReactNode; onOpen?: () => void` | A small count that may be a button: the shelf's tiles |

**Generic learning code** (a candidate for `learn-kit`, beside `learn-kit/table`). It lives in `src/learn/table-family/`,
which imports `learn-kit` and nothing of the app; a test reads its imports.

| Piece | What it is |
| --- | --- |
| `TableFamily`, `FamilyWords`, `Piece`, `RowMark`, `FactKnown`, `FactAnswer`, `FactLevel` | the model |
| `keyOf`, `factsOf`, `factsOfTable`, `tablesOfFact`, `fastTime`, `noteFact`, `factLevel`, `levelCounts`, `tableFast`, `dueCount` | a fact and its record |
| `raiseMark`, `ladderOf`, `holdFromRound`, `nextStep`, `markCounts`, `rightsToSolid` | a table's path |
| `tidyTables`, `newestTable`, `nextTable`, `openNext`, `allTablesSolid`, `levelsOf`, `tableOf` | which tables are open, and the `learn-kit/table` view of one |
| `pickSet`, `startTimed`, `answered`, `resultOf`, `betterRun` | the set of 10 and the timed round |

**Family screens** (generic over a family, app-only for now: they use the app's keep, voice and look; `src/worlds/maths/`).
They become a React entry of `learn-kit` when a second app wants a table, not before.

| Component | Props | What it is |
| --- | --- | --- |
| `TableFamilyScreen` | `family: MathsFamily; profileId?: string; keep?: MathsKeep; facts?: FactStore; clock?: () => number; speak?: (text: string) => Promise<void>; onMakeSolid?: (table: number) => void; onRedRows?: (table: number) => void; onBack?: () => void` | The list of a family's tables, and Learn, Drill, Fill, Time me and the square on one. Today's `TimesTables` with a family |
| `FamilyDrill`, `FamilyFill` | `family; table: number; keep: MathsKeep; onDone: () => void` (Drill: `ringed?: string; only?: string[]`; Fill: `onDrilling?: (on: boolean) => void`) | Today's Drill and Fill of a table |
| `FamilyTimed` | `family; table: number; keep; facts; clock?; speak; onDrillMissed: (rows: string[]) => void; onDone: () => void` | Today's Time me |
| `FactSquare` | `family; facts: FactRecords; openTables?: readonly number[]; onLook?: (place) => void; changed?: readonly string[]` | The square of a family's facts |
| `TableStrip` | `table; path; tries; rule` (as today) | A table's strip |
| `FamilyRow` | `family; profileId: string` | Grown-ups: a family's ticks and its three settings |

**App-only.**

| Component | Props | Where |
| --- | --- | --- |
| `Home` | `profile: Profile; lines: { spelling: DoorLine; maths: DoorLine; tutor: DoorLine }; notes: { spelling?: string; maths?: string }; onOpen: (view: ViewId) => void; onSwitchProfile: () => void; hasMultipleProfiles: boolean; shelf: ReactNode` | `src/features/home/` |
| `spellingDoorLine`, `mathsDoorLine`, `tutorDoorLine` | pure: counts in, `DoorLine` (`{ done?: string; next: string }`) out | `src/features/home/door-lines.ts` |
| `RewardShelf` | `profileId: string; themeId: string; streak: number; coins: number; freePlay: boolean; creatures: number; onOpen: (view: ViewId) => void` | `src/features/rewards/` |
| `EarnedLine` | `earned: Earned; unitName: string` | `src/features/rewards/` |
| `SpellingDoor` | `line: DoorLine; practiceReady: number; wordsDue: number; wordsToLearn: number; activeWords: number; activeLists: number; coins: number; freePlay: boolean; onOpen: (view: ViewId, words?: Set<string>) => void; onBack: () => void` | `src/worlds/spelling/` |
| `MathsDoor` | `profileId: string; families: readonly MathsFamily[]; coins: number; freePlay: boolean; onOpen: (view: ViewId) => void; onBack: () => void` | `src/worlds/maths/` |
| `CameFrom` | `from: { world: WorldId; title: string }; onBack: () => void` | `src/features/front-door/` |
| the rewards engine | `createRewards(deps): Rewards`, `PRICES`, `Earning`, `Earned` | `src/rewards/` |

## 6. Pictures

Each frame is a phone 360 px wide, drawn 40 characters across (one character is 9 px). The Shell's top and bottom bars are
outside the frames.

### The home at 360 px

```
┌──────────────────────────────────────┐
│ (R)  Hey, Rowan!       [Switch] [⚙]  │  64  greeting row
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ [Aa]  Spelling                 › │ │  96  a door: one button
│ │ You know 12 of your 18 words.    │ │      done
│ │ 3 are due today.                 │ │      next
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ [×÷]  Math                     › │ │  96
│ │ You know 34 of the 91 times      │ │      (a line may wrap; it is
│ │ facts. Next: make ×6 solid.      │ │       never cut)
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ [··]  Tutor                    › │ │  96
│ │ Stuck? Show me your homework.    │ │
│ └──────────────────────────────────┘ │
│ ─ ─ ─ ─ ─ ─ the fold at 360 x 740 ─ ─│
│ Rewards                              │
│ ┌──────────────────────────────────┐ │
│ │ Monster Lab          Egg Warming │ │  96  the creature card
│ │ ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░  32%  │ │      (today's, by theme)
│ │ 4 energy to Egg Cracking         │ │
│ └──────────────────────────────────┘ │
│ ┌───────────────┐ ┌────────────────┐ │
│ │ Streak        │ │ Coins          │ │  56  tiles, two to a row
│ │ 3 days        │ │ 7              │ │
│ └───────────────┘ └────────────────┘ │
│ ┌───────────────┐ ┌────────────────┐ │
│ │ Games         │ │ Monster Stable │ │  56
│ │ 7 coins       │ │ 6 creatures    │ │
│ └───────────────┘ └────────────────┘ │
└──────────────────────────────────────┘
```

On the first open after the update, a child with a table open sees the Math door with its note:

```
│ ┌──────────────────────────────────┐ │
│ │ [×÷]  Math                     › │ │
│ │ You know 34 of the 91 times      │ │
│ │ facts. Next: make ×6 solid.      │ │
│ │ Times tables are in here now.    │ │  the note, once
│ └──────────────────────────────────┘ │
```

### The Spelling door at 360 px

```
┌──────────────────────────────────────┐
│ ←  Spelling                          │  56  ScreenHeader
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ Start Practice                 › │ │  88  the banner Home had,
│ │ 8 words ready to practice        │ │      same words, same rule
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ 3 due today                    › │ │  56  only when words are due
│ └──────────────────────────────────┘ │
│ ┌───────────────┐ ┌────────────────┐ │
│ │ Learn         │ │ Quiz           │ │  72  today's tiles, with
│ │ 4 new words   │ │ Test yourself  │ │      today's lines
│ └───────────────┘ └────────────────┘ │
│ ┌───────────────┐ ┌────────────────┐ │
│ │ My Words      │ │ Progress       │ │  72
│ │ 2 active lists│ │ 8/18 practiced │ │
│ └───────────────┘ └────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ Games                  7 coins › │ │  56  the shared hub
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

With no words yet, the first button is today's empty state, "Get Started!" over "Add your first spelling words", and the
tiles under it stay (My Words is how a grown-up adds a list).

### The Math door at 360 px

```
┌──────────────────────────────────────┐
│ ←  Math                              │  56  ScreenHeader
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ Start Math                     › │ │  88  opens Math, as the
│ │ Next: make ×6 solid.             │ │      Math tile did
│ └──────────────────────────────────┘ │
│                                      │
│ Tables                               │
│ ┌──────────────────────────────────┐ │
│ │ [×]  Times tables              › │ │  88  the first family: the
│ │ You know 34 of the 91.           │ │      Times tables tile's
│ │ Next: Drill ×6.                  │ │      new place
│ └──────────────────────────────────┘ │
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┐ │
│   [÷]  Division tables           ›   │  later: a family is a row,
│ │ Opens when ×2 is solid.          │ │  from its data
│ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┘ │
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┐ │
│   [+]  Addition tables           ›   │  later
│ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┘ │
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┐ │
│   [−]  Subtraction tables        ›   │  later
│ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┘ │
│ ┌──────────────────────────────────┐ │
│ │ Games                  7 coins › │ │  56
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

### A family's screen at 360 px

Behind "Times tables" is the screen he knows, unchanged. A later family is the same screen from other data:

```
┌──────────────────────────────────────┐   ┌──────────────────────────────────────┐
│ ← Times tables [Playground][All my…] │   │ ← Division tables      [All my facts]│
│ [Any][Solid and frontier][Solid only]│   │ [Any][Solid and frontier][Solid only]│
│ ┌──────────────────────────────────┐ │   │ ┌──────────────────────────────────┐ │
│ │ ×4            [Learn][Drill][Fill]│ │   │ │ ÷4            [Learn][Drill][Fill]│ │
│ │ Learning                         │ │   │ │ Learning                         │ │
│ │ ■■■■■■■■▨▨□□□ ·· the strip       │ │   │ │ ■■■□□□□□□□□□□ ·· the strip       │ │
│ │ You know 8 of 13. 2 more right   │ │   │ │ You know 3 of 13. 4 more right   │ │
│ │ in Math.                         │ │   │ │ in Math.                         │ │
│ │ [Make ×4 solid]                  │ │   │ │ [Make ÷4 solid]                  │ │
│ └──────────────────────────────────┘ │   │ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │   │ ┌──────────────────────────────────┐ │
│ │ ×6   Not yet: Opens when x4 is   │ │   │ │ ÷6   Not yet: Opens when ×6 is   │ │
│ │      solid                       │ │   │ │      solid                       │ │
│ └──────────────────────────────────┘ │   │ └──────────────────────────────────┘ │
└──────────────────────────────────────┘   └──────────────────────────────────────┘
      today, and after the refactor               later: divide.ts, and no new screen
```

## Build stories

The plan is `docs/kestrel-home.plan.json` (`mw file --check` passes it). The Mayor files it; nothing here is a bead yet. In
build order:

| Key | What it builds | Size | Needs |
| --- | --- | --- | --- |
| `family-model` | The table family as pure code, the times tables its first family, every old name kept, and the test that his son's stored progress still reads. No change a child sees | L | |
| `family-rounds` | The path, the set of 10 and the timed round take a family. No change a child sees | M | `family-model` |
| `rewards-interface` | `src/rewards/`: `earn`, the price list, the ledger. Spelling earns through it, with every balance the same | M | |
| `math-earns` | Math feeds `earn`: a right answer, a sitting, a fact made fast, a table made solid | M | `rewards-interface` |
| `math-earns-seen` | What he already holds is paid once; the calendar and the coin history name Math; the Games gate names both subjects | M | `math-earns` |
| `rewards-world` | The four reward screens move to a world of their own | S | |
| `kit-pieces` | `src/kit/`: `ScreenHeader`, `DoorCard`, `RowLink`, `StatTile`, proved at 360 px and 200 % text | M | |
| `door-lines` | The doors' lines as pure code, with the tone held by a test | S | `family-model` |
| `walks-vitest`, `walks-e2e`, `walks-phone` | Tests only: every test that leaves Home by a tile goes through one helper, so the swap of Home changes two files and not thirty | M, L, M | (`walks-phone`: `walks-e2e`) |
| `spelling-door` | The Spelling door's screen (not linked yet) | M | `kit-pieces`, `door-lines`, `rewards-world` |
| `maths-door` | The Math door's screen with the list of families (not linked yet) | M | `spelling-door`, `family-model` |
| `home-doors` | Home becomes three doors and the rewards shelf | L | `maths-door`, `math-earns`, `walks-vitest`, `walks-phone` |
| `old-home-sweep` | The old home component and its tests go | S | `home-doors` |
| `landing-home` | Kestrel opens on Home | M | `home-doors` |
| `tutor-door` | One Tutor door: Back, "Help with a problem", Ask opens it with where he came from | M | `landing-home` |
| `first-open` | The one-time notes on the doors | S | `home-doors` |
| `earned-line` | What a sitting earned at its end, and the pack opening when a creature is done | M | `math-earns-seen` |
| `phone-walk` | The whole of it walked at 360, 390 and 412 px and at large text, with a child's stored progress all there | M | `landing-home`, `tutor-door`, `first-open`, `earned-line`, `old-home-sweep` |
| `family-screens` | The list, Learn, the strip and the square take a family; the lens over the keep | L | `family-rounds` |
| `family-practice` | Drill, Fill and Time me take a family | M | `family-screens` |
| `family-flow` | Math's focus, sets and aimed rounds, the family's route and the Grown-ups row take a family | L | `family-practice` |
| `divide-tables` | Later, held: division tables, as data | M | `family-flow`, `maths-door` |
| `add-tables` | Later, held: addition tables, as data | M | `divide-tables` |
| `subtract-tables` | Later, held: subtraction tables, as data | M | `add-tables` |
| `demo-new-tables` | Later, held: the new tables shown on his son's phone | S | `subtract-tables`, `phone-walk` |

The epic's own demo (mw-9m54psq.2: Kestrel opens to Spelling, Math, Tutor; Times tables inside Math; his progress all there)
is the demo of the first slice and waits on `phone-walk`. The three family refactors after it change nothing a child sees and
may land before or after that demo; the new tables wait for his word.

Three things keep the first visible change whole and each story one session's work: the two door screens land unlinked
(reachable by id only, as `spelling-home` is today); `home-doors` is the one story that swaps Home, so a child never sees a
home half moved; and the 38 test files that start from Home or from the tutor reach their screen through one helper first
(the three `walks` stories), so the swap of Home and of the landing each change two helper files.

## Still to be confirmed by the Governor

1. **Kestrel opens on Home.** Today it opens on the tutor he talks to, and a phone last left on Home opens on the tutor too
   (mw-79en7t.82 and .84). "Should open to here", said over pictures of Home, is read as: Home is the landing. A reopen in
   the middle of something still lands where he left off.
2. **The Tutor door opens the tutor he talks to,** with "Help with a problem" inside it, and the Ask button opens the same
   tutor instead of the homework screen.
3. **The prices:** a right Math answer feeds the creature as a right spelling word does; a fact made fast is 1 coin; a table
   made solid is 3 coins; and what his son already holds is paid once on the first open. All three numbers are one constant.
4. **Games sit on the shared shelf,** and each subject's door has a row to them.
5. **The words of the door lines and of the two one-time notes** ("Times tables are in here now.").
6. **The later families' ranges:** division ÷1 to ÷12, addition and subtraction to 10 and 10; the node each proves; and
   whether a division table waits for its times table.
7. **The new Spelling world** (`spelling-home`, the pattern drills) is reachable from no button today and this design leaves
   it so. If it should be a row behind the Spelling door, that is one line.

## Not in this design

- A third subject (reading). The doors are a list and the rewards take a `Subject`; adding one is a door, a line and a name.
- A game made of math facts. Games is one hub; such a game is an entry in it.
- Lifting `src/kit/` to `pwa-kit` and `src/learn/table-family/` to `learn-kit`. Both folders are built to be lifted (no app
  import, a test holds it). The second family is the proof the model is general; the lift is a story in those kits' own rigs
  after division lands.
- The tutor linking into a table that is not a times table (the grind's answer schema, said in the division story).
- The backup of a child's maths progress (the held bug mw-g2cslw4.35), which should name a family's facts key beside the
  three keys above.
- Any change to what Spelling teaches, to Practice, Learn, Quiz or the word lists, or to the grown-ups' screens beyond the
  family row.

## Found on the way

Four things read in the code while designing, none of them fixed here (they are in the story's closing comment for the Mayor):

- A creature that is done is never shown: `PackOpening` is exported from `src/features/rewards/index.ts` and drawn by no
  screen, and nothing listens for `reward:earned` (`src/shell/services.ts:22`). The story `earned-line` shows it.
- The Ask button opens the homework screen (`src/shell/report-screen.ts:52`), which never reads the screen Ask carried; only
  the tutor he talks to does (`src/shell/screens/front-door.tsx:33`). The story `tutor-door` makes Ask open that tutor.
- Math does not tell the tutor where he is, so Math has no Ask button: `src/shell/screens/maths.tsx:75` gives `MathsWorld`
  no `report`, and only `TimesTables.tsx` and `SpellingWorld.tsx` call `useReportScreen`. The story `tutor-door` wires it.
- `src/worlds/spelling/drill-forms.ts:2` says "the coins are still paid by the practice screen", and the Spelling world pays
  none. The world earns nothing today; once it is a row (point 7 above) it should feed `earn` like any subject.

## Sources

- His words: Postern general, 2026-12-17 (the epic mw-9m54psq's description), and mw-g2cslw4.107 for the tone.
- The code at 7488921: `src/features/dashboard/home-screen.tsx`, `src/shell/` (worlds, landing, last-route, report-screen,
  use-learner, services, screens), `src/worlds/maths/`, `src/worlds/spelling/`, `src/learn/maths/`, `src/features/rewards/`,
  `src/themes/`, `src/core/spaced-rep/coin-service.ts`, `src/data/repositories/`.
- `docs/times-tables-path.md` (the path, Part 2 and what each keeps), `docs/maths-graph.md`, `docs/module-map.md`,
  `docs/what-the-tutor-is-told.md`, `VISION.md`.
- The kits at their pinned commits: `learn-kit` 0.1.12 (`graph`, `drill`, `fresh`, `learner`, `table`; no React) and
  `pwa-kit` 0.14.0 (`tips`, `tap`, `settings`, `whats-new`, `test-preset`; no heading row, card or list row).
- The owner's sheets: pwa-best-practices 05 to 08, 21 and 27, and library-best-practices 01.
