# The times-table playground

The design mw-g2cslw4.33 asked for (2026-12-04; Fable 5.2 at xhigh, by the Governor's word): a button, "Visualize it", after a wrong times fact, that opens a picture of the fact which the child can drag to make other facts, watching the picture and the answer change. This page is a design and its build stories; it changes no app code. The code was read at `4a8bbd3`, and a rule that is cited names its file. Nothing here was run against a child: the sizes and the words are starting points, each in one constant, to be tuned by watching him use it.

It is the third part of the times tables' design. The first two are `docs/times-tables-path.md` (mw-g2cslw4.31 and .32: the path to solid). That page was not on main when this one was written; it was read in mw-g2cslw4.31's branch at `388e955`, and this page keeps to it and says where it leans on it ("the path" below).

His words (Postern general, 2026-12-04 about 00:34Z, with a picture of Math saying "Not quite yet" to an answer of 5 for 1 × 1), cut to the asks and left as dictated:

- "in addition to offering to take somebody to the times table that fits what they missed ... a button that would say like visualize it or something like that"
- "use webgl make it look really nice you know if appropriate ... or if you really wanted to you could use Nano banana ... but you know only if you think that that would actually help"
- "if they get it wrong you know they're going to be some people who just need to visualize it"
- "a way visualizing it and then letting them look it up"
- "can you make the visualization really interactive ... 1 * 5 or whatever but let them see it but then let them be able to drag it so they can make it two times five and they could make it two times for and they can they can drag it around and see how it changes visually and how the answer changes"
- "really really slick I think this could help people it's like a times table playground"

<!-- toc -->

- [The playground on one page](#the-playground-on-one-page)
- [The button](#the-button)
  - [Where it shows](#where-it-shows)
  - [What it looks like](#what-it-looks-like)
  - [The second door](#the-second-door)
- [The playground](#the-playground)
  - [The screen at 390 × 844](#the-screen-at-390--844)
  - [The parts](#the-parts)
  - [One picture, and why this one](#one-picture-and-why-this-one)
  - [Moving it](#moving-it)
  - [What changes as he moves](#what-changes-as-he-moves)
  - [Turn it](#turn-it)
  - [Hear it](#hear-it)
  - [From the picture to the table](#from-the-picture-to-the-table)
  - [What Done does](#what-done-does)
  - [Interaction states](#interaction-states)
- [How it is drawn](#how-it-is-drawn)
  - [What the picture has to do](#what-the-picture-has-to-do)
  - [The verdict](#the-verdict)
  - [What makes it slick](#what-makes-it-slick)
  - [Where WebGL would be right, later](#where-webgl-would-be-right-later)
- [Phone first](#phone-first)
- [Encouragement](#encouragement)
- [What counts, what is kept, what the tutor is told](#what-counts-what-is-kept-what-the-tutor-is-told)
- [Where the code lives](#where-the-code-lives)
- [Build stories](#build-stories)
  - [Story 1: The array board: its rules, its picture and its drag](#story-1-the-array-board-its-rules-its-picture-and-its-drag)
  - [Story 2: The playground screen](#story-2-the-playground-screen)
  - [Story 3: "Visualize it" after a wrong times fact in Math, and the drag proved at phone size](#story-3-visualize-it-after-a-wrong-times-fact-in-math-and-the-drag-proved-at-phone-size)
  - [Story 4: "Visualize it" in Drill and in Fill](#story-4-visualize-it-in-drill-and-in-fill)
  - [Story 5: From the picture to the table: "Find it in the x4 table"](#story-5-from-the-picture-to-the-table-find-it-in-the-x4-table)
  - [Story 6: The second door: "Playground" on the Times tables screen](#story-6-the-second-door-playground-on-the-times-tables-screen)
  - [Story 7: A look is help: a round he looked in marks its later rights nearly](#story-7-a-look-is-help-a-round-he-looked-in-marks-its-later-rights-nearly)
  - [Story 8: The playground in the demo walk](#story-8-the-playground-in-the-demo-walk)
- [Still to be confirmed by the Governor](#still-to-be-confirmed-by-the-governor)
- [Not in this design](#not-in-this-design)
- [Sources](#sources)

<!-- /toc -->

## The playground on one page

After a wrong times fact the child has three ways on, side by side: see why ("Visualize it"), practise ("Practice the x4 table", as today) and go on ("Next", as today). "Visualize it" opens the playground: one full screen with the fact he missed drawn as rows of dots, the fact written large above it, and nothing else to read. He puts a finger on the dots and pulls: more rows, fewer rows, longer rows, shorter rows. The picture, the count at the end of each row and the answer follow his finger. Done puts him back exactly where he was.

Eight ideas carry the design:

1. **A look is one tap from the miss, never on the question's own screen.** Math and Drill go on showing no product, as the Governor's decision 1 and the path have it. The playground is a screen of its own, like Learn, and it opens only from an answer that has already been graded.
2. **One picture: rows of dots.** `a × b` is drawn as `a` rows of `b` dots, each row a group. It is the one picture that shows what multiplying is, why the answer is what it is, how the next fact of a table follows from this one, and that 4 × 7 and 7 × 4 are the same dots turned.
3. **He moves it, and it moves at once.** Any touch on the board puts the picture's corner under his finger. There is no handle to hit, no mode, no button to press first. Every number on the screen is live while he drags.
4. **It is not a test.** No score, no clock, no right or wrong, no trace of the answer he gave. Nothing he does there is written anywhere.
5. **A look is help, and it is honest about that.** Looking can never make a table solid. Where the path keeps marks, a row answered right after a look is "nearly", not "know it".
6. **Missing is not the only way in.** The same playground opens from the Times tables screen, so a child never has to get something wrong to reach the thing that is fun.
7. **Plain drawing, done well.** The picture is SVG and CSS. WebGL and generated images were weighed, as he asked, and neither helps here; the reasons and the places they could come later are below.
8. **From the picture to the table.** One button finds the fact in its times table (Learn, the row lit): "a way visualizing it and then letting them look it up".

## The button

### Where it shows

| Where | When | The fact it opens | Beside |
|---|---|---|---|
| Math (`MathsWorld.tsx`) | the feedback of a wrong answer or a Not sure, when the problem reads as a times fact (`factOf`, `src/learn/maths/times-table-grid.ts`) | the problem as written: 2 × 4 | "Practice the x4 table" and Next |
| Drill (`times-table-drill.tsx`) | the banner of a missed row | the row: 4 × 7 | the nudge |
| Fill (`times-table-fill.tsx`) | the note of a wrong placement | the row he put the tile on: 4 × 7 | the note |
| Times tables, the list (`TimesTables.tsx`) | always, as "Playground" in the heading's row | 2 rows of his newest open table | the heading |

It is offered for every times fact, whether or not the fact's table is open for him and whether or not there is a licence: the playground needs neither. That is one way it differs from "Practice the x4 table", which leads into a table (and which the held bug mw-g2cslw4.16 is about when that table is locked).

It is not offered:

- **while a question is open.** It is drawn only in the feedback of a graded answer. This is the line the Governor drew for Learn ("no answer is handed over mid-question"), kept.
- **after a right answer.** He asked for it at the miss, and a right answer needs no detour. The list is the way in for a child who just wants to play.
- **in homework** (`homework.tsx`), although "Practice the x4 table" is there after a probe. A homework fact's product is the answer to his homework, and the playground would draw it. VISION.md's line stands: never the answer. Story 3 holds this with a test.
- **from a tutor link.** A tutor's `times_table` still lands in Drill. No grind changes.

### What it looks like

- The words are **"Visualize it"**, his own, held in one constant (`VISUALIZE_LABEL`). A small picture of six dots (two rows of three, drawn in SVG, hidden from a screen reader) sits before the words, so a child who does not read the word finds the button by its shape. "See it" is the shorter choice if the word proves hard for him; it is one constant to change (Still to be confirmed, 2).
- It is a quiet button (the surface style of "Practice the x4 table"), never the primary one: Next stays primary in Math, so the way on is never the detour.
- In Math the two quiet buttons share one row that wraps: "Visualize it" first, "Practice the x4 table" second, each growing to fill the row. They sit side by side where both fit and stack where they do not (a narrow phone, large text); Next is under them at full width. Seeing comes before practising, so it is first.
- The button and the screen it opens are one component (`VisualizeIt`), so each host gains one line and no state of its own.

### The second door

"Playground" sits at the end of the heading's row of the Times tables list (the place Math keeps its Times tables button, for the reason the bug mw-g2cslw4.13 found: a strip above a screen makes the Shell's box scroll). It opens the same screen on 2 rows of his newest open table, or 2 × 3 when none is open.

It is there for a reason of its own. If the one way into something delightful is to get an answer wrong, the app pays a child for missing. With a door that asks nothing of him, the button after a miss is help and not a prize.

## The playground

### The screen at 390 × 844

```
 390 px
┌────────────────────────────────────────┐
│  ←   Playground                   (♪)  │  48  Go back, the name, Hear it
│                                        │
│              2 × 4 = 8                 │  64  the fact, large; each number in its colour
│              2 rows of 4               │  28  the words for the picture
│                                        │
│   0   1  2  3 [4] 5  6  7  8  9 . . 12 │  20  top ruler: how many in a row
│   1   ●  ●  ●  ●  ·  ·  ·  ·  ·      4 │
│  [2]  ●  ●  ●  ●◢ ·  ·  ·  ·  ·      8 │ 288  the board: 12 × 12 pegs, 24 px apart
│   3   ·  ·  ·  ·  ·  ·  ·  ·  ·        │      left ruler: how many rows
│   :   ·  ·  ·  ·  ·  ·  ·  ·  ·        │      right gutter: the count so far, row by row
│  12   ·  ·  ·  ·  ·  ·  ·  ·  ·        │
│                                        │
│  Rows  [−] 2 [+]    In a row  [−] 4 [+]│  68  the steppers: every drag without dragging
│                                        │
│ [ Turn it ] [ Find it in the x4 table ]│  48  quiet buttons; they wrap when they must
│  [               Done                 ]│  52  the primary button, at the foot
└────────────────────────────────────────┘
   and under it the same floor the Shell keeps for Android's bar (48 px)
```

Across: 16 (edge) + 24 (left ruler) + 288 (board) + 40 (right gutter) + 16 (edge) = 384 of 390. Down: the parts above come to 616 (the top ruler and the board are one block), six gaps of 12 between the seven blocks make 72, and 16 of padding at the top and at the foot make 32: 720 of the 796 that are left above the floor. So at 390 × 844 the whole playground is in the window with nothing to scroll. These are sums on paper; Story 3 measures them in a browser.

The board's size comes from one rule, so it fits other phones: the distance between pegs is the smaller of what the width allows, `floor((width − 96) / 12)`, and what the height leaves once the other parts are laid out, and never under 18 px.

| Window | Pegs apart | Board |
|---|---|---|
| 360 × 740 | 22 px | 264 px square; the gaps close from 12 to 8 px and it still fits |
| 390 × 844 | 24 px | 288 px square |
| 412 × 892 | 26 px | 312 px square |

At 200 % text, or sideways, the parts under the board no longer fit and the page scrolls there; the board itself never scrolls and is never cut. The fact and the words above the board are real text in rem and follow his text size. The small numbers on the rulers and in the gutter are part of the picture and scale with the board.

### The parts

- **The header.** Go back (the same arrow and label as every screen), the name "Playground", and Hear it.
- **The fact.** `2 × 4 = 8`, as large as a problem in Math. The first number wears the colour of the left ruler, the second the colour of the top ruler, and the product the heading colour, like the last number in the gutter. Colour is never the only link: the same digits stand on the rulers. A tap on the fact says it, as Hear it does.
- **The words.** One short line under the fact that says the picture: "2 rows of 4".
- **The board.** 144 pegs, 12 by 12, drawn once as faint rings. The lit ones are dots. Each lit row lies on a pale band: the band is the group, so "2 rows of 4" is seen as two bands of four dots. A faint line after the fifth and the tenth peg, both ways, lets him see 7 as 5 and 2 without counting (Clements 1999).
- **The rulers.** Along the top, 0 to 12: how many in a row, the present number bold in its colour. Down the left, 0 to 12: how many rows. The 0 on each ruler is a place the finger can go.
- **The gutter.** At the right-hand end of each lit row, the count so far: 4, 8. The last one is bold: it is the product. Reading down the gutter is skip counting, the nudge Math already gives ("Skip count by either number, as many jumps as the other number says"), now drawn.
- **The corner.** A small grip at the far corner of the dots. It is only a sign of where to pull; the whole board takes the touch.
- **The outline of where he started.** Once the picture is no longer the fact he came with, that fact stays on the board as a dashed outline with its name ("2 × 4"), so he can see how his new picture differs from it and can find his way back.
- **The steppers.** "Rows" and "In a row", each with a minus, the number and a plus, every button the app's tap size. They do everything a drag does, for a child who cannot drag, for a switch or a keyboard, and for exact steps.
- **Turn it**, **Find it in the x4 table** and **Done**: below.

### One picture, and why this one

`a × b` is `a` rows of `b`: the reading American schools teach first (Common Core 3.OA.A.1: 5 × 7 is 5 groups of 7), and the one that keeps the picture and the written fact in step, left to right. The fact on the screen is always the one he was asked, as it was written.

Why rows of dots, and not bags of things, a number line or a drawn scene:

- **It is the picture that explains.** Equal groups show what multiplying is; an array shows the same groups lined up, so the total can be counted by rows. It is the picture in which children can see and reason about multiplication's own rules, turning it round and splitting it (Barmby and others 2009).
- **Each drag is a table.** Pull sideways and the rows grow by one dot each: with 4 rows that is 4 × 1, 4 × 2, 4 × 3, the 4 times table itself, each step 4 more. Pull down and whole rows arrive: with 7 in a row that is the 7 times table, each step 7 more. "Start from a fact you know and add a group", Math's own nudge, is something he does with a finger.
- **A turn is free.** The same dots turned a quarter are `b` rows of `a`: 4 × 7 and 7 × 4 are seen to be one thing, which halves what there is to learn.
- **It can be pulled.** A rectangle has a corner, and a corner can be dragged. Bags of things and scenes cannot be dragged into another fact.
- **Plain dots beat pretty things.** Children counting with rich, lifelike objects make more mistakes and carry less over to the sums than children using plain ones (McNeil and others 2009; Kaminski, Sloutsky and Heckler 2008). The dots are plain on purpose.

### Moving it

- **Any touch on the board moves the corner there.** A finger down on a peg makes the picture end at that peg: its row is the number of rows, its place in the row is how many in a row. The finger need not start on the corner. While the finger is down the corner follows it, peg by peg.
- **Zero is on the board.** A finger on the top ruler makes no rows; on the left ruler, none in a row. Past the far edges it stays at 12.
- **It snaps.** The picture is only ever a whole fact. The corner moves when the finger crosses the middle between two pegs, with a few pixels of give so that a finger at rest on a line does not make it flicker (one constant).
- **Each snap is felt.** A 15 ms tick through `hapticTap` (`src/core/haptics.ts`; phones without it lose nothing), the new dots arriving, the numbers changing.
- **One finger.** The first finger down holds the corner until it lifts; other fingers are ignored. If the phone takes the touch away (a call, a gesture), the picture stays at the last fact it showed.
- **A tap is a drag that did not move.** There is nothing to learn twice.
- **The steppers** change one number by one, stop at 0 and at 12, and say so to a screen reader ("One more row", "One row fewer", "One more in each row", "One fewer in each row").

### What changes as he moves

Everything that says the fact changes together, on the same snap: the lit dots and their bands, the bold number on each ruler, the gutter's counts, the fact and its product, the words, the label of the way to the table. His own example, as Story 2's test and Story 3's spec walk it:

| He does | The fact | The words | The gutter |
|---|---|---|---|
| opens 1 × 5 | 1 × 5 = 5 | 1 row of 5 | 5 |
| pulls down one row | 2 × 5 = 10 | 2 rows of 5 | 5, 10 |
| pulls left one dot | 2 × 4 = 8 | 2 rows of 4 | 4, 8 |

The words for each kind of picture (`playground-words.ts`; the path's rules for words hold: short, true, about what is there, no exclamation mark, American spelling):

| The picture | The words |
|---|---|
| 3 rows of 4 | "3 rows of 4" |
| 1 row | "1 row of 4" |
| 1 in a row | "3 rows of 1" |
| as many rows as in a row | "4 rows of 4. A square." |
| no rows | "No rows. No dots." |
| rows with nothing in them | "3 empty rows. No dots." |
| just turned | "Turned. Still 12." (until he next moves it) |

No sentence has more letters than that of 12 × 12, "12 rows of 12. A square.", so that the board does not move under his finger. The line keeps the height of that sentence and of "12 empty rows. No dots.", which has fewer letters but is drawn wider in some faces (Dyslexia Friendly at 412 wide takes two lines for it, and there the line is two lines high for every picture).

Zero is drawn, not skipped, because ×0 is a table he is asked. With no rows the board shows one dashed, empty row of `b` rings where a first row would go, so 0 × 5 still looks different from 0 × 3. With none in a row it shows `a` empty bands, each with 0 in the gutter.

### Turn it

One quiet button. The dots turn a quarter turn as one card (`base`), the bands fade and come back along the new rows, the fact reads `4 × 2 = 8`, and the words say "Turned. Still 8." The product does not move, and that is the point. Under reduced motion the picture is redrawn at once. If the quarter turn proves fiddly to build, a plain change with the usual arriving dots is enough: the words carry the lesson.

### Hear it

The fact is said the way a row of Learn is said, "2 times 4 is 8" (`say`, `src/worlds/maths/times-tables-list.ts`), through the one speech engine (`sayWord`, `src/audio/speech.ts`). Only on his tap, of the button or of the fact: a voice that spoke on every snap would chatter. Hearing and seeing together cost less effort than reading alone (Mousavi, Low and Sweller 1995), and he reads little.

### From the picture to the table

"Find it in the x4 table" opens Learn on that table with the fact's row lit and scrolled into view. It is how he looks it up: the picture says why, the table says where it lives.

- **Which table.** The one the fact was asked of while that number is still in the picture, else the larger of the two numbers (the rule of `practiceFor`, `practice-table.ts`), and then only a table that is open for him; if that one is locked, the other number's table; if neither is open there is no button. The label follows the picture as he drags.
- **Where it lands.** Learn, not Drill. This is not a tutor link and no question is open: the playground has already shown the product, and he has asked to look it up. The row is lit with the field the path's Story 10 gives Learn (`lit`); whichever story lands first adds it.
- **Where it is offered.** From Math and from the list. Leaving Math this way costs what "Practice the x4 table" costs today (the sitting starts again when he comes back). In Drill and Fill there is no such button: he is in the table already, and leaving would throw away his round.

### What Done does

Done, Go back and the phone's own Back all close the playground and change nothing else. In Math the feedback, "Practice the x4 table" and Next are as they were; Next asks the missed fact once more wherever Math does so today (a first asking, outside the placement), and now he has seen it. In Drill and Fill the round is as it was, row for row. Opened again, the playground starts from the missed fact again: it keeps nothing.

### Interaction states

| State | When | What he sees and feels |
|---|---|---|
| Opening | his tap on "Visualize it" | The screen rises (`base`). The rows arrive one at a time, top to bottom, each with its count in the gutter; then the product arrives in the fact. In all no longer than `second`, however many rows. Any touch ends it at once. It is the answer to his tap, so it is not motion he did not ask for. |
| At rest | nothing touching | The dots, the fact, the words, the corner's grip. The outline of where he started, when the picture is another fact. |
| Held | a finger down on the board | The corner is under the finger. The grip grows a little. The page cannot scroll or zoom from the board (`touch-action: none` on the board alone). |
| Dragging | the finger moves | Each snap: a tick, dots arriving (`quick`) or leaving (`instant`), every number changed. Nothing lags behind the finger: no dot is made or removed while he drags, only lit and unlit. |
| At an edge | 0 or 12 | The corner stops. The stepper's button on that side is disabled. Nothing bounces and nothing is said. |
| Zero | no rows, or none in a row | The empty picture above, and its words. |
| A square | rows and in a row are equal | The words add "A square." |
| Turned | Turn it | The quarter turn; "Turned. Still 8." |
| Speaking | Hear it, or a tap on the fact | The fact is said once. Another tap while it speaks stops it. |
| Less motion | the phone's setting, or the app's own | No rise, no one-by-one arrival, no turn: each change is simply there. The tick stays. |
| Interrupted | a second finger, a lost touch, the page hidden | The picture stays at the last fact shown. Nothing is lost and nothing jumps. |
| Closing | Done, Go back, Back | The screen goes (`quick`); the button he came from has the focus again; the screen underneath is as he left it. |

## How it is drawn

He asked for WebGL "if appropriate" and generated images "only if you think that that would actually help". Both were weighed against what the picture has to do.

### What the picture has to do

Be countable: at most 144 dots, each one crisp, still and separate. Follow a finger with no lag. Wear all of the app's themes, the high-contrast one included. Honour less motion. Be read by a screen reader and worked without dragging. Work with no network and no licence. Be tested in jsdom and at phone size.

### The verdict

| | SVG and CSS | WebGL (OGL, as the door's scene) | Generated images (Nano Banana) |
|---|---|---|---|
| 144 crisp, countable dots | yes, at any pixel density | yes | no: a picture model cannot be trusted to draw exactly 56 of anything, and each picture would need a person to count it |
| Follows a finger | yes: 144 nodes drawn once, lit and unlit by an attribute | yes | no: a picture cannot be dragged into another fact |
| Themes | free: the dots are `--sf-color-*` | the colours must be parsed and passed in, as `FrontDoorScene.tsx` does | one set of pictures a theme |
| Less motion | free: `index.css` already shortens every transition | a second, still path must be built | n/a |
| Screen reader, steppers, text size | real elements and real text | a canvas is blank to a screen reader; all of it built again beside it | alt text at best |
| Offline, no licence | in the app's own code, precached with it | a lazy chunk, and a fallback for when WebGL will not start or is lost | 169 pictures a theme to precache, or the mill, which needs both a licence and the network |
| Tests | jsdom reads it; Playwright drags it | jsdom has no WebGL (`tests/unit/scene-fallback.test.tsx` draws OGL by hand) | a person looks |
| Battery | draws only when a dot changes | a frame loop while it moves, to be paused when hidden | none |

**No WebGL in the playground.** WebGL earns its cost when there are thousands of things moving, or the picture is made pixel by pixel, as the ink behind the front door is. Here there are at most 144 things, and they are still unless he moves them. Because WebGL can fail, or be switched off by less motion, a complete drawing without it would have to exist anyway (`src/look/scene/fallback.tsx` is that pattern); so WebGL would be a second drawing of the same dots, to be kept in step with the first for ever, that a child could not tell from it. The door's moving scene is not put behind the board either: decoration that moves beside the thing to be learned takes attention from it (Harp and Mayer 1998). The playground sits on the app's plain surface.

**No generated images in the playground.** The picture must be exactly right and must move; a generated picture is neither. The one place a made picture could come later is a single small counter for each theme (a dragon's egg in place of a dot), made once, checked by a person once, kept as one small file and laid out `a × b` times by the code, so the count is always the code's. It is left out now because plain dots teach better (above), and because a new file under `public/` brings a credit with it (`CLAUDE.md`, Code Conventions). It would be a setting, off at first.

### What makes it slick

Slick here is how it answers the hand, not how many effects it has:

- The corner is under the finger from the first touch, with no handle to hit and no delay.
- It snaps, and each snap can be felt and seen at once.
- Dots arrive with a small rise in size over `quick` and leave over `instant`; a row's dots arrive together, so a pull of three rows reads as three beats, not thirty-six.
- Nothing is made or removed while he drags. The 144 pegs are drawn once and each is lit by an attribute, so a fast drag costs the phone almost nothing. Story 1 holds this with a test, and Story 3 counts it in a real browser.
- No loop runs. The corner moves on the phone's own pointer events and the tweening is CSS, so there is no `requestAnimationFrame` here at all (if one is ever wanted it goes through `animate()` in `src/look/scene/clock.ts`, as `docs/motion.md` rules).
- Every duration is a named one from `src/look/motion.ts`. No new token is needed.
- The dots have a soft edge and a small highlight from one gradient defined once. No filter and no blur: both are slow on a phone.

### Where WebGL would be right, later

A third number: `a × b × c` as layers of the same array that he can tilt, for volume. That is a picture a flat drawing cannot give and a finger can turn. It is not this story.

## Phone first

- **It fits.** Nothing to scroll at 390 × 844 or at 360 × 740; the primary button is at the foot, under the thumb (the vault's topic 08).
- **It is a modal in the top layer.** A `<dialog>` opened with `showModal()` (topic 08: popups go in the top layer, not a portal with a hand-picked z-index), with the attribute `role="dialog"` so the Shell's tap guard sees it open and close (`src/shell/tap-guard.ts` looks for the attribute). The screen underneath is inert while it is open and untouched when it closes, which is why the playground is not a view of its own: a view would unmount Math's sitting or Drill's round.
- **Back closes it.** A modal dialog takes the browser's close request: Escape on a keyboard and, on Android Chrome, the phone's Back. Story 3 proves Escape in Playwright. The phone's own Back is checked by hand in the demo; if it leaves the screen instead, the cure is a history entry while the playground is open, after the model of `src/hooks/use-back-button.ts`.
- **Safe areas.** The dialog covers the whole window, so it keeps the same insets as the Shell's bars, the 48 px floor for Android's bar included (`src/index.css`), read from the one place they are set.
- **Touch.** Pointer events with the pointer captured, as the number tiles of `DoForm` do it. `touch-action: none` on the board and nowhere else, so a drag is never taken for a scroll and the rest of the screen still scrolls when it has to. The long-press menu and text selection are off on the board. The board starts 40 px in from the left edge and ends at least 56 px from the right, clear of Android's edge swipe for Back.
- **Without dragging.** The steppers do everything a drag does (WCAG 2.2, 2.5.7). The board is one image whose label says the picture, "2 rows of 4 dots, 8 in all", and a polite live line says the fact when the picture comes to rest, not on every snap.
- **Less motion.** `index.css` already shortens every transition under the phone's setting. The one-by-one arrival is done with transition delays, which that rule does not shorten, so the playground sets no delay when `reducedMotion()` is true or the app's own switch (`--sf-reduced-motion`) is on.
- **Offline.** Plain React, SVG and CSS in the app's own bundle, precached with it. No network call, no chunk fetched on the tap (a lazy chunk that is not in the cache yet would be a dead button offline), no font, no picture file.
- **No licence.** No grind is asked and `gateGrind` is never consulted. VISION.md and the rig's rule: everything but the AI works with no licence.
- **Battery.** Nothing runs while nothing is touched.
- **Themes and contrast.** Dots in `--sf-color-primary` on `--sf-color-surface`, the rings in `--sf-color-border-strong`, the two numbers in `--sf-color-secondary` and `--sf-color-primary`. In the high-contrast theme that is gold on black.

## Encouragement

How the playground treats a child who has just been told "Not quite yet": each choice, what he meets, and the reason in a line. The sources are named at the foot.

| The choice | What he meets | Why |
|---|---|---|
| The way to see it is offered, never forced | Three buttons after a miss; Next is still the primary one | Having the choice is what keeps the work his own (Ryan and Deci 2000). |
| It comes at the moment of the miss | The button is on the feedback itself | A mistake is the best moment to learn from, when the right answer and its reason follow at once (Metcalfe 2017; Pashler and others 2005); feedback that explains teaches more than feedback that only marks (Shute 2008). |
| The picture shows why, not only what | Rows, and the count growing down the gutter | A fact that is understood has more ways back to it than a fact that was only told (Paivio 1986; Barmby and others 2009). |
| His wrong answer is nowhere on the screen | No cross, no red, no "you said 9" | The playground is a fresh start. Worry uses up the working memory arithmetic needs (Ashcraft 2002). |
| He moves it himself | The corner under his finger | Doing comes before picturing, and picturing before symbols (Bruner 1966); children who move their hands while they learn math learn more (Goldin-Meadow, Cook and Mitchell 2009); and pictures a child can move on a screen help him learn, as blocks in the hand do (Moyer-Packenham and Westenskow 2013). |
| Everything he tries works | Any pull makes a true fact | A run of small things that go right is the strongest source of "I can do this" (Bandura 1977), and it comes straight after something that went wrong. |
| It is not a test | No score, no clock, nothing counted | Timed tests are a known cause of math anxiety (Boaler 2014); a place with nothing to lose is where he will try 12 × 12 to see what happens. |
| No coins, no stars, no praise for opening it | The dots are the reward | Paying a child for what he already enjoys can undo the enjoying (Lepper, Greene and Nisbett 1973), and paying him at a miss would pay for missing. |
| The words say what is there | "2 rows of 4", "Turned. Still 8." | True, plain words; praise for being clever backfires after a failure (Mueller and Dweck 1998). The playground praises nothing, because nothing in it is a feat. |
| It ends with a way back to a win | Done, then Next asks the same fact again | An error is mended by seeing the answer and then giving it oneself (Pashler and others 2005); and a sitting is remembered by how it ends. |
| It can be reached with no miss | "Playground" on the Times tables screen | So that the miss is never the price of the fun. |

The whole of it, in order: he misses; the app says "Not quite yet", as it does today; he chooses to look; the fact counts itself out in front of him; he pulls it about and it always works; he closes it; Math asks the same fact once more, and this time he has a picture for it. VISION.md's line, never end a session in frustration, is met with a toy, not a lecture.

What it never does: mark him, time him, show the answer he gave, pay him, speak without being asked, or keep him there. Done is always one tap away.

## What counts, what is kept, what the tutor is told

**Nothing is written.** The playground keeps no state past its closing, writes nothing to the keep, the graph store, the seen ledger or Dexie, and sends nothing. Like Learn in the path's table, "he is looking, not answering".

**A look can never make a table solid.** Solid is made only in Math, by a right answer with no hint on a problem he has not been asked before (`maths-flow.ts`, learn-kit/fresh). The fact he looked at is one Math has just asked him, so the next asking of it is a problem he has seen, and a right answer there counts for nothing: today's rule, untouched. Other facts he pulls the picture to are as Learn's rows are: seen, not answered. For a times fact, remembering the answer is the skill (the path says the same of its aimed round), and Math proves it later, cold, out of order, either way round.

**A look is help, in the path's own marks.** The path gives every row one of four marks and calls a right answer with help "nearly". A look is help of the same kind as a hint. So, once the path's marks are built (its Stories 2, 5 and 6):

- Math: the second asking of a missed fact is already "nearly" by the path's rule. Nothing to add.
- Drill: from the moment the playground is opened in a round, a right answer in that round marks its row "nearly", not "know it", and rows answered after the look pass no piece. The picture shows more than the one fact (the gutter is a run of a table), so the honest unit is the rest of the round, the same one flag the path gives a round of missed rows.
- Fill: a right placement is "nearly" already. Nothing to add.

Until the marks exist there is nothing to mark, and Drill and Fill rights count for nothing as today. Story 7 is this rule, and it waits on the path.

**Never the answer.** The rule in `docs/never-the-answer.md` is about the tutor and his homework, and the playground touches neither: no grind is asked, no tutor answer is drawn, and it is not offered in homework. Inside the app's own practice it follows the Governor's decision 1 (Learn shows products; no answer is handed over mid-question) and the path's rule for help ("it never shows a product in Drill or in Math"): the product is never on Math's or Drill's own screen. It is on a screen of its own, one tap away, that opens only once the answer has been graded and that he has to choose. Because his 00:34Z words put that screen closer to the miss than Learn is, it is the first thing listed for him to confirm.

**What the tutor is told.** Nothing new. The playground makes no screen report of its own (a report made and withdrawn by a dialog would wipe the report of the screen underneath, `src/shell/report-screen.ts`), so the tutor still hears where he is in Math or in the tables, and never a product.

## Where the code lives

One new module, `src/worlds/maths/playground/`, with a barrel, so the playground has one reason to change and the screens that offer it change by a line:

| File | What it is |
|---|---|
| `array-board.ts` | Pure code: a fact as rows and in-a-row, the limits, finger to peg and the snap, the turn, the gutter's counts, the size of the board for a window. No React. |
| `playground-words.ts` | Every shown and spoken word of the playground, as pure functions. In the `SHOWN` list of `tests/unit/american-math.test.tsx`. |
| `ArrayBoard.tsx` | The SVG and the pointer handling. |
| `Playground.tsx` | The dialog: header, fact, words, board, steppers, Turn it, the way to the table, Done. |
| `VisualizeIt.tsx` | The button and the opening of the dialog, for a host to place. |
| `index.ts` | The barrel. |

What the hosts gain: one line in `MathsWorld.tsx`, `times-table-drill.tsx` and `times-table-fill.tsx` (`<VisualizeIt fact={...} />` beside what is there), and a button in the heading's row of `TimesTables.tsx`. Those four files are also worked by mw-g2cslw4.20 to .26 and by most of the path's stories, so the Land Rush overlap guard will make the host stories wait their turn; Stories 1 and 2 below touch none of them and can start at once.

Traps the build stories will meet, found while reading:

- jsdom 28.1.0 has no `showModal` (`grep -rl showModal node_modules/jsdom/lib` finds no file). A test needs a small stand-in on `HTMLDialogElement.prototype` (set and clear `open`, fire `close`), kept in `tests/support/`.
- The Shell's tap guard matches the attribute `role="dialog"`, not the element, so the `<dialog>` carries the attribute.
- jsdom has no layout: the board's place on the screen is given to a test by a stubbed `getBoundingClientRect`, and every claim about fitting the window is Playwright's.
- A new phone spec is a file in `tests/e2e/phone/`: the phone project runs that folder, and `playwright.config.ts` names no spec.
- Playwright's mouse makes pointer events of the mouse kind. A real touch drag is sent through Chromium's own protocol (`Input.dispatchTouchEvent` on a CDP session, with `hasTouch` on), which is what proves `touch-action: none`.
- `tests/unit/motion.test.ts` fails on a raw duration under `src/`; `tests/unit/scene-fallback.test.tsx` fails on a `requestAnimationFrame` outside the scene clock; `tests/unit/no-bare-interval.test.ts` on a `setInterval`.
- Math's first question is random and a tall one scrolls inside the Shell's box (mw-g2cslw4.15): the spec measures the dialog, not the box under it.

## Build stories

Eight stories, each sized for one Sonnet session at high effort with the `tdd-feature` formula, the test or scenario first. Stories 1 to 3 carry the feel of the thing, and the Mayor may want those three at a higher effort. Every story that shows a child new words adds its file to `SHOWN` in `tests/unit/american-math.test.tsx`, and every story updates the section of `docs/maths-graph.md` it makes untrue. "The path's Story N" is a story of `docs/times-tables-path.md`.

| # | Story | Needs | Size |
|---|---|---|---|
| 1 | The array board: its rules, its picture and its drag | nothing | M |
| 2 | The playground screen | 1 | M |
| 3 | "Visualize it" after a wrong times fact in Math, and the drag proved at phone size | 2; whatever is running on `MathsWorld.tsx` (mw-g2cslw4.20) | M |
| 4 | "Visualize it" in Drill and in Fill | 3; mw-g2cslw4.21, .24 and .25 | S |
| 5 | From the picture to the table: "Find it in the x4 table" | 3 | S |
| 6 | The second door: "Playground" on the Times tables screen | 3 | S |
| 7 | A look is help: a round he looked in marks its later rights nearly | 4; the path's Stories 5 and 6 | S |
| 8 | The playground in the demo walk | 3 | XS |

Stories 5, 6 and 8 need only Story 3 and may land in any order. If Story 3 runs long, the part to hand back as a story of its own is the touch drag through CDP.

### Story 1: The array board: its rules, its picture and its drag

`src/worlds/maths/playground/array-board.ts`: a fact as `{ rows, cols }`, the limits 0 to 12, `factFrom(problem)` over `factOf` (`a × b` is `a` rows of `b`), finger to peg and the snap with its give, the turn, the gutter's counts, the board's size for a window. `playground-words.ts`: the words of the table under What changes as he moves, and the image's label. `ArrayBoard.tsx`: the SVG (144 pegs drawn once and lit by an attribute, the bands, the two rulers, the gutter, the grip, the outline of where he started, the lines after 5 and 10) and the pointer handling under Moving it. No dialog, no button: nothing in the app shows it yet.

- Files: `src/worlds/maths/playground/array-board.ts`, `src/worlds/maths/playground/playground-words.ts`, `src/worlds/maths/playground/ArrayBoard.tsx`, `src/worlds/maths/playground/index.ts`, `tests/unit/array-board.test.ts`, `tests/unit/array-board-drag.test.tsx`, `tests/unit/american-math.test.tsx`
- AC 1: `npx vitest run tests/unit/array-board.test.ts` passes, with tests for: a point at the middle of each corner peg gives 1 × 1, 1 × 12, 12 × 1 and 12 × 12; a point on the top ruler gives no rows and one on the left ruler none in a row; a point past the far edges gives 12; every fact from 0 × 0 to 12 × 12 comes back from the middle of its own corner peg; a point within the give of a line leaves the fact as it was; the gutter of 2 × 4 is 4, 8 and of no rows is empty; the turn of 2 × 4 is 4 × 2 and twice is itself; the board is 22, 24 and 26 px a peg at 360 × 740, 390 × 844 and 412 × 892 and never under 18; every line of the words table; `factFrom('2 × 4 = ?')` is 2 rows of 4 and of a problem that is no times fact is null.
- AC 2: `npx vitest run tests/unit/array-board-drag.test.tsx` passes, with tests for: the board draws 144 pegs, and exactly rows × cols of them are lit for 2 × 4, 0 × 5 and 12 × 12; a pointer down on a peg calls `onChange` once with that fact; a move inside the same peg calls nothing; a move across a line calls it once with the new fact; a second pointer is ignored while the first is down; a pointer cancel leaves the last fact; the count of the SVG's nodes is the same before and after a drag across the whole board; the image's label for 2 × 4 is "2 rows of 4 dots, 8 in all"; the board's style holds `touch-action: none`; the outline of where he started shows only when the fact is not the one it was given.
- AC 3: `npx vitest run tests/unit/motion.test.ts tests/unit/scene-fallback.test.tsx tests/unit/american-math.test.tsx` passes, `grep -rlE "requestAnimationFrame|setInterval|from 'ogl'" src/worlds/maths/playground | wc -l` prints 0, and `npm run typecheck` and `npm run lint` pass.
- Size: M. Order: first; needs nothing.

### Story 2: The playground screen

`Playground.tsx`: the modal dialog of the sketch, given a fact, a way to close, a `speak` (the one speech engine's when absent, as `TimesTables` takes it) and the words on its primary button. The fact, the words, the board of Story 1, the steppers, Turn it, Hear it, Done. The arrival on opening is CSS alone (delays by row), with no delay under less motion. It writes nothing and reports no screen.

- Files: `src/worlds/maths/playground/Playground.tsx`, `src/worlds/maths/playground/index.ts`, `tests/unit/playground.test.tsx`, `tests/support/dialog.ts`, `docs/motion.md`
- AC 1: `npx vitest run tests/unit/playground.test.tsx` passes, with tests for: opened on 2 × 4 it is a dialog with the attribute `role="dialog"`, named for the fact, showing "2 × 4 = 8" and "2 rows of 4"; his own example by drags on the board (opened on 1 × 5: down a row reads "2 × 5 = 10", then left a dot reads "2 × 4 = 8"); each stepper changes its number and the product, is disabled at 0 and at 12, and has the label under Moving it; Turn it makes "4 × 2 = 8" and the words say it is still 8; Hear it and a tap on the fact each call `speak` with "2 times 4 is 8"; the words for no rows, for empty rows, for 1 row and for a square; Done, Go back and the dialog's cancel each call the close once.
- AC 2: in the same run: with `matchMedia` saying less motion, no element of the dialog carries a transition delay; after a session of drags, steppers and turns `localStorage` is equal to what it was, `fetch` was not called, and the shell's `reportScreen` was not called.
- AC 3: `npx vitest run tests/unit/motion.test.ts tests/unit/american-math.test.tsx` passes, `docs/motion.md` gains a short section on the playground's motion (what moves, with which named durations, and less motion), and `npm run typecheck` and `npm run lint` pass.
- Size: M. Order: after Story 1.

### Story 3: "Visualize it" after a wrong times fact in Math, and the drag proved at phone size

`VisualizeIt.tsx` (the button with its six dots, `VISUALIZE_LABEL`, and the dialog it opens) and its line in `MathsWorld.tsx`: in the feedback of a wrong answer or a Not sure to a times fact, first in a wrapping row with "Practice the x4 table", Next under them. A new Playwright spec in the phone project walks it in a real browser.

- Files: `src/worlds/maths/playground/VisualizeIt.tsx`, `src/worlds/maths/playground/index.ts`, `src/worlds/maths/MathsWorld.tsx`, `tests/unit/maths-world.test.tsx`, `features/maths-world.feature`, `features/steps/maths-world.steps.ts`, `tests/e2e/phone/times-tables-playground.spec.ts`, `playwright.config.ts`, `docs/testing.md`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/maths-world.test.tsx` passes, the tests already there unedited, with new ones: after a wrong 2 × 4 "Visualize it" shows, before "Practice the x4 table" in the page's order; it shows after Not sure; it shows with no `onPractice` given (a fact needs no open table); it does not show after a right answer, while the question is open, or for a problem that is no times fact; opening it shows "2 × 4 = 8", and after Done the feedback and Next are as they were and Next asks 2 × 4 again.
- AC 2: `npx vitest run features/steps/maths-world.steps.ts` passes with a new scenario, the story's id in its title: a child who answers 2 × 4 wrongly taps "Visualize it", sees 2 rows of 4, and comes back to his question. And `grep -c -i "playground\|VisualizeIt" src/worlds/maths/homework.tsx` prints 0.
- AC 3: `npm run test:phone -- times-tables-playground` passes. At 390 × 844, on the built app, the spec reaches a wrong times fact the way `tests/e2e/phone/times-tables-demo.spec.ts` does, taps "Visualize it", and holds: the dialog is inside the window with nothing to scroll (and again at 360 × 740); the two quiet buttons and Next are each inside the window's width; a mouse drag from the corner down one row and then left one dot changes the fact as his example does; a touch drag sent through a CDP session with `hasTouch` on moves the corner, scrolls nothing and meets no `pointercancel`; no node is added to or taken from the board during the drags; Escape closes it and the button has the focus; no page error. It saves `shots/playground-open.png` and `shots/playground-dragged.png`.
- AC 4: in the same spec, run once more with less motion emulated: no element of the dialog has a transition or an animation longer than 1 ms or any transition delay (the way `tests/e2e/look.spec.ts` reads them). And `npx vitest run tests/unit/e2e-setup.test.ts tests/unit/claude-md.test.ts` passes.
- Size: M. Order: after Story 2, and after mw-g2cslw4.20 if it is still running (it changes `MathsWorld.tsx`).

### Story 4: "Visualize it" in Drill and in Fill

The same component on Drill's banner for a missed row and on Fill's note for a wrong placement, opening the row's fact (4 × 7 is 4 rows of 7). The round underneath is not touched by opening or closing it. Neither screen draws a product of its own for it.

- Files: `src/worlds/maths/times-table-drill.tsx`, `src/worlds/maths/times-table-fill.tsx`, `tests/unit/times-table-practice.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/phone/times-tables-playground.spec.ts`
- AC 1: `npx vitest run tests/unit/times-table-practice.test.tsx` passes, the tests already there unedited, with new ones: after a miss on 4 × 7 in Drill "Visualize it" shows with the nudge and opens "4 × 7 = 28"; after Done every row's state, the open row and the score are what they were; no row of Drill shows a product it did not show before; after a right answer there is no button; in Fill a wrong placement on 4 × 7 shows the button, it opens 4 × 7, and after Done the tiles and rows are what they were; neither screen writes to the keep by opening it.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes, every scenario already there unedited, with a new one for Drill: a missed row, "Visualize it", Done, and the round goes on.
- AC 3: `npm run test:phone -- times-tables-playground` passes with a second test: the playground opened from Drill on ×4 fits the window, and a shot is saved, `shots/playground-drill.png`.
- Size: S. Order: after Story 3, and after mw-g2cslw4.21, .24 and .25, which shape the banner and the note this button sits on.

### Story 5: From the picture to the table: "Find it in the x4 table"

The playground takes a way to look a fact up, and which tables are open; `VisualizeIt` passes them on. The table is chosen by one function beside `practiceFor` (asked table, else the larger number, and only an open one), which the held bug mw-g2cslw4.16 can use for "Practice the x4 table" too. The held place gains Learn's lit rows (`lit`, the field the path's Story 10 names; added here if that story has not landed), and Learn lights the row and brings it into view. Math's screen in the shell passes the way in.

- Files: `src/worlds/maths/playground/Playground.tsx`, `src/worlds/maths/playground/VisualizeIt.tsx`, `src/worlds/maths/playground/playground-words.ts`, `src/worlds/maths/practice-table.ts`, `src/worlds/maths/times-tables-place.ts`, `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/MathsWorld.tsx`, `src/shell/screens/maths.tsx`, `tests/unit/practice-table.test.ts`, `tests/unit/playground.test.tsx`, `tests/unit/times-tables-place.test.tsx`, `tests/e2e/phone/times-tables-playground.spec.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/practice-table.test.ts tests/unit/playground.test.tsx` passes with new tests: for 2 × 4 asked of ×4 with ×4 open the button reads "Find it in the x4 table"; with ×4 locked and ×2 open it reads x2; with neither open there is no button; after a drag to 3 × 6 it names a table of the new fact; with no way to look up given (Drill, Fill) there is no button.
- AC 2: `npx vitest run tests/unit/times-tables-place.test.tsx` passes, the tests already there unedited, with new ones: a held place of Learn on ×4 with row 2 lit opens Learn with that one row marked lit and all 13 drawn; a lit row that is not of the table is dropped; a tap on the button from Math holds that place and opens the Times tables view.
- AC 3: `npm run test:phone -- times-tables-playground` passes with a new test: from a wrong 2 × 4 in Math, "Visualize it", "Find it in the x4 table" lands on The 4 times table with the row 4 × 2 lit and inside the window; a shot is saved, `shots/playground-lookup.png`.
- Size: S. Order: after Story 3.

### Story 6: The second door: "Playground" on the Times tables screen

A button "Playground" at the end of the heading's row of the list, opening the playground on 2 rows of the newest open table (2 × 3 when none is open). Done comes back to the list.

- Files: `src/worlds/maths/TimesTables.tsx`, `src/worlds/maths/times-tables-list.ts`, `tests/unit/times-tables-place.test.tsx`, `features/times-tables.feature`, `features/steps/times-tables.steps.ts`, `tests/e2e/phone/times-tables-playground.spec.ts`
- AC 1: `npx vitest run tests/unit/times-tables-place.test.tsx` passes, the tests already there unedited, with new ones: the list shows "Playground"; with ×1, ×2 and ×5 open it opens "2 × 5 = 10"; with none open it opens "2 × 3 = 6"; Done shows the list again; Learn, Drill and Fill on one table show no such button in their heading.
- AC 2: `npx vitest run features/steps/times-tables.steps.ts` passes, every scenario already there unedited, with a new one: the child opens the playground from the list with no question asked.
- AC 3: `npm run test:phone -- times-tables-playground` passes with a new test: the button's middle is inside the heading's row and the page is the window's height, at 390 × 844.
- Size: S. Order: after Story 3.

### Story 7: A look is help: a round he looked in marks its later rights nearly

Once the path's marks are written by Drill and Fill (the path's Stories 5 and 6): `VisualizeIt` tells its host when it has been opened; Drill keeps one flag for the round, and from then on a right answer in that round marks its row nearly, and the rows answered after the look pass no piece. Fill is nearly already and Math's second asking is nearly already, so each gains only a test that says so. If the path's marks are not built, this story is dropped.

- Files: `src/worlds/maths/playground/VisualizeIt.tsx`, `src/worlds/maths/times-table-drill.tsx`, `tests/unit/times-table-practice.test.tsx`, `tests/unit/maths-flow.test.ts`, `docs/maths-graph.md`
- AC 1: `npx vitest run tests/unit/times-table-practice.test.tsx` passes with new tests: in a Drill round, rows answered right before the look are marked known; after "Visualize it" is opened and closed, a right answer marks its row nearly; a known row stays known; a round of rows 0 to 3 with a look after row 1 holds no piece, and the same round with no look holds `[[0,3]]`; a new round starts with the flag down; in Fill a right placement after a look is nearly, as it is with no look.
- AC 2: `npx vitest run tests/unit/maths-flow.test.ts` passes, the tests already there unedited, with one new one: the second asking of a missed times fact, answered right, marks its row nearly and adds no counted try.
- Size: S. Order: after Story 4 and the path's Stories 5 and 6.

### Story 8: The playground in the demo walk

`tests/e2e/phone/times-tables-demo.spec.ts` gains its steps after the wrong 2 × 4: tap "Visualize it" (a shot), pull to 3 × 4 (a shot), Done, and the walk goes on to "Practice the x4 table" as it does now. `docs/testing.md` lists the same taps for his son's phone, with the two things only a phone shows: the phone's own Back closes the playground, and the tick is felt.

- Files: `tests/e2e/phone/times-tables-demo.spec.ts`, `docs/testing.md`
- AC 1: `npm run test:phone -- times-tables-demo` passes and saves `shots/demo-times-tables-7b-visualize.png` and `shots/demo-times-tables-7c-pulled.png`, with every shot it saved before.
- AC 2: `grep -c "Visualize it" docs/testing.md` prints at least 1, and `npx vitest run tests/unit/claude-md.test.ts` passes.
- Size: XS. Order: after Story 3. If the path's Story 11 has replaced the walk by then, the steps go into that spec.

## Still to be confirmed by the Governor

The design states its choice on each and builds on it. Each is cheap to turn.

1. **The playground shows the answer, one tap from a miss in Math and in Drill.** His 00:34Z words ask for it ("see how it changes visually and how the answer changes"). It sits beside his decision 1 and the path's rule that help never shows a product in Drill or in Math, and the design keeps all three: Math's and Drill's own screens show none; the playground is a screen of its own, opened only from a graded answer, by his own tap; and it can make nothing solid. If he wants it stricter, the playground can open with the product hidden until the child taps "Count them": one constant and one button in Story 2.
2. **The button says "Visualize it".** His word. "See it" is shorter for a child who reads little. One constant.
3. **`a × b` is `a` rows of `b`,** the reading American schools teach first. The other reading is one line in `factFrom`.
4. **No WebGL and no generated images in the playground,** for the reasons under How it is drawn. If he wants the look richer, the first step is the one small counter for each theme, as a setting.
5. **Not in homework.** The playground would draw the answer to his homework.
6. **A look is help:** under the path's marks, a row answered right after a look is "nearly". If he would rather a look cost nothing, Story 7 is not built.
7. **A second door on the Times tables screen,** so missing is not the only way in. Without it, Story 6 is not built.
8. **"Find it in the x4 table" lands on Learn,** where the products are, and only for a table that is open for him.

What the design leaves alone: the rule for solid; where tutor links land (Drill, the row ringed); every grind; "Practice the x4 table"; what Math asks and how it counts; the keep; the tutor's report.

## Not in this design

- A way for the tutor to open the playground (a new place beside `times-table`). It would need a grind change and an example; ask for it once the playground has been used.
- The playground in homework with the product hidden, so that he counts it himself: a drawing is one of the teaching turn's small steps (`docs/never-the-answer.md`). It crosses close to a VISION line, so it is the Governor's to ask for.
- "Try it again" on the playground's primary button in Math. It would be true only when the flow will ask the fact again, and the screen cannot know that today; the path's Story 3 widens what an answer says, and this could ride on it.
- Splitting a picture in two (7 × 8 as 5 × 8 and 2 × 8) by a pull across it. The lines after 5 and 10 already hint at it.
- Games in the playground ("Can you make 12 another way?"). They would make it a test, which is the one thing it is not.
- A third number and WebGL (Where WebGL would be right, later).

## Sources

Named from memory of the literature, so a reader can find each; none was looked up while writing. They give the direction of each choice, not its exact sizes or words, which are this design's starting points.

- Ashcraft, M. H. (2002). Math anxiety: personal, educational, and cognitive consequences. Current Directions in Psychological Science.
- Bandura, A. (1977). Self-efficacy: toward a unifying theory of behavioral change. Psychological Review.
- Barmby, P., Harries, T., Higgins, S., and Suggate, J. (2009). The array representation and primary children's understanding and reasoning in multiplication. Educational Studies in Mathematics.
- Boaler, J. (2014). Research suggests that timed tests cause math anxiety. Teaching Children Mathematics.
- Bruner, J. S. (1966). Toward a Theory of Instruction.
- Clements, D. H. (1999). Subitizing: what is it? Why teach it? Teaching Children Mathematics.
- Common Core State Standards for Mathematics (2010), 3.OA.A.1.
- Goldin-Meadow, S., Cook, S. W., and Mitchell, Z. A. (2009). Gesturing gives children new ideas about math. Psychological Science.
- Harp, S. F., and Mayer, R. E. (1998). How seductive details do their damage. Journal of Educational Psychology.
- Kaminski, J. A., Sloutsky, V. M., and Heckler, A. F. (2008). The advantage of abstract examples in learning math. Science.
- Lepper, M. R., Greene, D., and Nisbett, R. E. (1973). Undermining children's intrinsic interest with extrinsic reward. Journal of Personality and Social Psychology.
- McNeil, N. M., Uttal, D. H., Jarvin, L., and Sternberg, R. J. (2009). Should you show me the money? Concrete objects both hurt and help performance on mathematics problems. Learning and Instruction.
- Metcalfe, J. (2017). Learning from errors. Annual Review of Psychology.
- Mousavi, S. Y., Low, R., and Sweller, J. (1995). Reducing cognitive load by mixing auditory and visual presentation modes. Journal of Educational Psychology.
- Moyer-Packenham, P. S., and Westenskow, A. (2013). Effects of virtual manipulatives on student achievement and mathematics learning. International Journal of Virtual and Personal Learning Environments.
- Mueller, C. M., and Dweck, C. S. (1998). Praise for intelligence can undermine children's motivation and performance. Journal of Personality and Social Psychology.
- Paivio, A. (1986). Mental Representations: A Dual Coding Approach.
- Pashler, H., Cepeda, N. J., Wixted, J. T., and Rohrer, D. (2005). When does feedback facilitate learning of words? Journal of Experimental Psychology: Learning, Memory, and Cognition.
- Ryan, R. M., and Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. American Psychologist.
- Shute, V. J. (2008). Focus on formative feedback. Review of Educational Research.
- W3C (2023). Web Content Accessibility Guidelines 2.2, success criterion 2.5.7, Dragging Movements.
