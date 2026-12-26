# Make it stick: the first meetings with a new fact

The design mw-r3lxnc9.2 asked for (2026-12-23; a design lead on Fable 5.2 at xhigh with a team, by the Governor's word): what happens when a times fact is new to a child, or so rusty that it is new again; the ways he can meet it; the rule for when it has stuck; and how the app finds out what works for him. This page is a design and its build stories (`docs/make-it-stick.plan.json`); it changes no app code. The code was read at `6095d95`. Nothing here was run against a child: every number is a starting point, kept in one constant, to be tuned by watching him use it. It was then challenged by mw-r3lxnc9.3 (Opus 5.6 at xhigh, the same day): what was found wrong is mended in place below, and listed under [What was challenged](#what-was-challenged).

His words (Postern general, 2026-12-23 14:13Z to 14:22Z, six messages), cut to the asks and left as dictated:

- "seeing out just the list of everything is just overwhelming ... I don't think he knows that he can tap on it to hear it ... he just kind of skips past the practice"
- "hearing it seeing it you know doing it some sort of kinetic thing ... you say it to him and then maybe you have him say it to you"
- "having him write it but he sees the answer ... type it having him trace it having him write it with his finger ... put together puzzle pieces that make the answer ... having him Sing it"
- "you reach out to Nano banana ... in advance and you put together different pictures to help him like mnemonics"
- "trying to figure out how much does it take to get it to stick and what Works better than other things for him"
- "could also research best practices in the field as well"
- "something more of like flashcards ... you ask him the question and then he can check ... a flipping process ... and you ask him did you get it right"
- "he is very much into coins he's very much into fantasy books he's very much into 3D printed things"; "it's got to stay in software"

**How far the reading went.** Web pages could be read from this session only through a fetch tool that hands back a small model's reading of the page, not the page itself, and the lead could open no PDF (this host has no PDF renderer). PubMed Central, PubMed, Springer, Wiley and one university repository refused the fetch, and nothing was done to get round a refusal. So every source under [Sources](#sources) says how much of it was read and by whom, and a finding that rests on an abstract or on someone's summary says so where it is used (the challenge could read the open PDFs as text, and the marks it changed are in the table): **[W]** read whole, **[P]** read in part, **[A]** abstract or summary only, **[N]** not readable.

<!-- toc -->

- [For a tired parent](#for-a-tired-parent)
- [The design on one page](#the-design-on-one-page)
- [What the research says](#what-the-research-says)
- [The screens, at phone width](#the-screens-at-phone-width)
- [The ten decisions](#the-ten-decisions)
  - [1. The first meeting, second by second](#1-the-first-meeting-second-by-second)
  - [2. How many at once, which together, and how known facts are mixed in](#2-how-many-at-once-which-together-and-how-known-facts-are-mixed-in)
  - [3. The ways in: keep, later or no](#3-the-ways-in-keep-later-or-no)
  - [4. Who chooses the way](#4-who-chooses-the-way)
  - [5. When has it stuck: the rule in code](#5-when-has-it-stuck-the-rule-in-code)
  - [6. What is measured, and how the ways are compared for one child](#6-what-is-measured-and-how-the-ways-are-compared-for-one-child)
  - [7. A fact that will not stick: the third failure, and the tenth](#7-a-fact-that-will-not-stick-the-third-failure-and-the-tenth)
  - [8. Rusty against new](#8-rusty-against-new)
  - [9. The pictures](#9-the-pictures)
  - [10. The lines it never crosses](#10-the-lines-it-never-crosses)
- [What changes in the first-three cards](#what-changes-in-the-first-three-cards)
- [Lego pieces: learn-kit and Kestrel](#lego-pieces-learn-kit-and-kestrel)
- [The numbers, in one constant](#the-numbers-in-one-constant)
- [Build stories](#build-stories)
  - [What has landed, and what changed on the way](#what-has-landed-and-what-changed-on-the-way)
- [The team, and the argument against](#the-team-and-the-argument-against)
  - [The argument against, and what it changed](#the-argument-against-and-what-it-changed)
- [What was challenged](#what-was-challenged)
- [Decisions for the Governor](#decisions-for-the-governor)
- [Not in this design](#not-in-this-design)
- [Found on the way](#found-on-the-way)
- [Sources](#sources)

<!-- /toc -->

## For a tired parent

**What he will see.**

1. He taps Learn on a table. There is no list. There is one big card: **3 × 4 = 12**. The phone says it. Under it are three rows of four coins on a tray, and each row lights as the phone counts: "4, 8, 12."
2. He taps **My turn**. The answer hides. He says it out loud and flips the card to see whether he was right.
3. A card or two later the phone asks him, with the answer out of sight, and he taps it on big number tiles. This time the phone checks, not him.
4. If he misses, nothing says "wrong". The card turns over, shows it and says it, he taps it in while he can see it, and it comes back a moment later.
5. He gets two or three new facts in a sitting, never the wall of thirteen. Between them come facts he already knows, so most of what he is asked he gets right. A sitting takes two and a half to four minutes if he listens to it all, and ends on one he can do.
6. The next day, before anything is shown, the phone asks: "Yesterday's facts. Are they still there?" Each one that is still there lights up in his table and earns a coin. Each one that is not comes back that day, shown another way.
7. You see, in Grown-ups: how many facts he has met, how many were still there the next day, how many have stuck (still right a week after he was last shown them) and how many sittings that took, and any fact that is taking many. Which way works better for him comes later, if you want it, and will most likely say "no difference to speak of". One thing the phone does not do is hear him: sit by him for a sitting now and then and listen to him say them.

**Why it works.**

- **Few at a time.** Many children who find reading or maths hard can hold less in mind at once, and a fact is already three numbers. The teaching guide for struggling children says one or two new facts a sitting; children of 8 and 9 who were doing fine took about four in one study (read here only in summary).
- **Pulling it out of memory makes it stay better than looking at it or chanting it.** In the one small study that tried it with second graders (48 children; known here from a journalist's account of the paper), flash cards beat chanting the table aloud, and still did a week later.
- **Saying it out loud helps, a little.** Children of 7 to 10 remembered more of what they had said aloud than of what they had read silently (words, tested at once; nobody has tried it with facts the next day). Saying it while the answer is in front of him is the weak half: chanting is what flash cards beat. So he says it with the answer hidden.
- **Look-alikes are kept apart.** 3 × 4 = 12 and 3 × 7 = 21 are made of the same digits and get mixed up. In one small study children learned a week's facts better when the facts in that week were very unlike each other than when they were very alike. Nobody has tested it against simply going down a table.
- **It comes back the next day.** Right in the first sitting is not learned. Right cold on another day is a start, and each such day makes it last longer. The app says "stuck" only when it is right a week after he was last shown it, and even that is not for ever: Math goes on asking.
- **A miss is mended at once and never punished, and there is no clock.** The guide says outright: no timing while a fact is being taught.
- **No "type of learner".** Nobody has shown that teaching to a child's "style" helps. Every child gets every sense. What differs between the ways is measured for him, not guessed.

**What nobody knows.** No study has tried this exact sequence, on a phone, with a child of 8. Tracing the answer, songs and picture stories have little or no evidence for remembering facts. That is why the design measures them instead of promising them.

## The design on one page

Seven ideas carry it:

1. **One fact, one card, one thing to do.** The fact is the biggest thing on the screen. Each step speaks itself and asks one thing of him (one large button; two after the flip; the number pad when he is asked). Nothing scrolls.
2. **The spine is the same for every child and every way.** See it and hear it; say it; pull it out of memory; pull it out again after a gap; and again tomorrow. The ways (coins, build it, and later trace, beat, story) are how the first look is drawn. The ways change. The spine does not.
3. **The phone checks, so he does not have to be the judge.** His own "I got it" steers the help he gets. It never counts as knowing.
4. **Teaching writes nothing against him.** A miss inside a sitting is part of the teaching: it leaves no mark on his table and no entry in his record. Nor does losing a new fact overnight, nor anything he misses when he is worn out (decision 5). Only an answer given cold writes to the record, by the rules that are already there.
5. **Stuck is proved cold, on other days.** "In for today" is not stuck, and "there the next day" is not stuck. A fact has stuck when it was there the next day and he gives it cold again at least a week after he was last shown it.
6. **Unlike facts together, look-alikes apart, known facts in between.**
7. **Measure, and say only what the numbers can bear.** How many sittings a fact took and whether it stuck can be said truly within a few weeks. Which way works better for one child, with about 36 truly new facts in the whole square, most likely never can: the grown-up's screen says so.

The life of a fact, and what each stage writes:

| Stage | How it gets there | What is written | What he sees |
|---|---|---|---|
| new | no answer from memory is kept for it | nothing | an empty cell, as today |
| met | it was taught in a sitting of Learn | the meeting, in the meetings store (new, beside the facts) | the card |
| in for today | in that sitting he gave it right after two other cards and again after three | the row's mark rises to **nearly** (right with help, the path's own word) | "You worked on 3 facts." |
| there the next day | on a later day he gave it right cold, checked by the phone, before anything of it was shown | his fact record, by the rule already there (`noteFact`, a recalled right: **know it**); the row's mark rises to **known**; one coin, once | "Still there!" |
| stuck | there the next day, and right cold again at least seven days after it was last taught | nothing new: it is read from his record and the meeting | the cell stays full |
| fast | as today (Time me) | as today | the bolt |

Where it sits on the path of `docs/times-tables-path.md`: Learn was the step "Look". It becomes "Meet": look, say and pull out. Fill, Drill, Math and Time me are untouched, and so are solid, the pieces and the next step.

## What the research says

Ten findings the design stands on, each with its sources and how far they were read. The full list, with strength, is under [Sources](#sources).

1. **Show it, then have him pull it out at once, and mend an error on the spot.** A meta-analysis of single-case studies found practice with modelling the strongest and practice without it close to nothing [S11, A]. The procedures with the most studies behind them for children who struggle all have that shape: cover, copy, compare [S14, A]; taped problems, where the answer follows about two seconds later [S14, W for one study]; a prompt after four or five seconds so that he is almost never wrong [S14, A]. The single studies are small.
2. **Retrieval beats repetition.** 48 Dutch second graders, five minutes three times in a week: from about 3 facts right to about 8 with flash cards against about 6 with chanting, and the lead held a week later [S9, the paper N, a journalist's account W]. Fourth graders recalled more after retrieving than after restudying, on word lists [S16, P]. Children of 9 to 11 could barely retrieve a text with no cues and did well with them [S16, W]; that an asking should always show the whole question is this design's inference from it.
3. **Saying it aloud helps.** Ages 7 to 10: .84 recognised when said aloud against .68 read silently [S2, W]. It was words, tested at once, not facts tested the next day.
4. **Few new facts at a time, and more practice than one thinks.** The 2009 panel: "one or two new facts", then "practice several recently acquired facts", then review [S6, P, panel opinion], in about ten minutes a session, which was the least any of its seven studies gave. Measured for third and fourth graders on facts with a 6, 7 or 8: about 4 (mean 4.05), and sets sized to the child's own number beat both 2 and 8 [S12, A]. From 15,402 children of grades 3 to 5: the less skilled needed more repetitions, and facts with 4 to 7 needed more than those with 2 and 3 [S35, A; the counts are not in the abstract]. In the study of finding 5 four facts had four sessions of about 20 minutes in their week. A guide to working memory in the classroom: children with weak working memory lose sequences of three or more items and quietly give up [S21, W].
5. **Look-alikes apart, as a preference.** Children of 6 and 7 learned four facts a week; in weeks where the four shared few digits they were 13.7 percentage points more accurate at the week's end, and "the interference arose from the similarity between facts in a given week, not from the similarity to previously learned facts" [S1, W; 17 children finished of 35]. Three limits, in its own words or numbers: the sets compared were the extremes (about 11 shared pairs against under 2 in a set of four); the facts were taught as bare numbers "without explaining what they mean"; and whether it beats going table by table, "our data cannot answer". Weeks later the gain showed in one test of five. Children who are poor at fact retrieval are the most sensitive to it [S15, A].
6. **Mix in what he knows.** Drill with at least half known items gave strong effects, under half small ones [S12, A; the abstract does not say whether that is counted by items or by askings, and this design counts facts]. One new fact among eight or nine known ones (incremental rehearsal) was retained better than plain drill by 29 low-skilled children, for the same yield a minute [S3, A]; its newest meta-analysis calls the evidence mixed [S31, A]. In a thesis with 74 children plain interleaving kept as much for less time, and for the weakest quarter incremental rehearsal did worst of the three [S13, P].
7. **A strategy adds meaning, and perhaps memory.** Taught with doubling and "one more group" beside timed drill, fourth graders ended level on the hard facts with drill alone (64 % both), from a lower start (30 % against 41 %; the difference in gain just missed significance), and did far better at using them [S10, P]. The 2009 panel reads the evidence as favouring strategies over rote [S6, P]. Training children of 9 to derive facts from known ones raised addition fluency, held five months later [S25, P].
8. **Once is not learned; come back on other days.** Successive relearning: recall it until right once, then relearn it in two or more later sessions [S7, W; mostly adults]. More repetitions in one sitting win on a test given at once and lose later [S30, W; adults]. No source read gives a tested rule for "three in a row" in children: the rule in decision 5 is this design's choice. So are gaps that grow: with children of 4 and 5 growing gaps gave more right answers on the way and no more a week later than equal ones [S36, P].
9. **A child's "I got it" is a weak signal.** At 6 to 8 confidence tracked performance only modestly (r = .36 and .42), on a game of holding back and a memory-span game, not on learned facts [S20, W]; primary children were overconfident [S20, P]; and "if a student is overconfident and scores incorrect responses as correct, then the student may drop items from practice too early" [S7, W; about older students].
10. **No learning styles, a little choice, no clock.** Matching teaching to a style has no good evidence [S8, P and A]; the newest meta-analysis finds a small, very inconsistent effect and advises against it [S8, P]. Choice raises a child's willingness (more with three to five options than with two), not his learning, and a reward tied to the choice cancels the gain [S17, W]. "Do not use timed activities to introduce and teach mathematics concepts and operations" [S5, P].

What has little or no evidence for remembering facts: tracing the digits of an answer (none found; tracing helped with worked geometry examples [S19, N], and handwriting beat typing for learning letters at age 5 [S19, W]); songs (sung lists beat spoken ones a little at 9 to 11 [S24, P], and chanting lost to flash cards above); picture mnemonics (small studies, mostly of children with learning disabilities, none read at its source [S34, N]; the trial of 90 the Mayor found could not be read [S4, N], and no claim here rests on it). None of them was shown to harm.

## The screens, at phone width

Drawn at 360 px. Every line of words on a screen is also spoken; the words in quotes after each drawing are what the phone says. Words that the first-three cards already have (mw-r3lxnc9.1) are kept as they are: "My turn", "Flip", "I got it", "Not yet", "Now you say it.", "You worked on 3 facts.", "Done", "See the whole table". The rest are new.

**1. Look** (a new fact; the way is coins)

```
┌──────────────────────────────────┐
│ ‹ ×3                      ● ○ ○  │
│                                  │
│          3 × 4 = 12         🔊   │
│                                  │
│  ┌────────────────────────┐      │
│  │ ◉ ◉ ◉ ◉                │   4  │
│  │ ◉ ◉ ◉ ◉                │   8  │
│  │ ◉ ◉ ◉ ◉                │  12  │
│  └────────────────────────┘      │
│  3 rows of 4                     │
│                                  │
│ ┌──────────────────────────────┐ │
│ │           My turn            │ │
│ └──────────────────────────────┘ │
│        See the whole table       │
└──────────────────────────────────┘
```

Said: "3 times 4 is 12." "3 rows of 4." Then, as each row lights and its count appears: "4. 8. 12." Then the tray turns once: "4 rows of 3. Still 12." Then: "Now you say it." The three dots at the top are today's new facts, and one fills when its fact is in for today. The speaker says the card again: he does not have to find out that a tap speaks.

**2. Say** (the flip card)

```
┌──────────────────────────────────┐
│ ‹ ×3                      ● ○ ○  │
│                                  │
│                                  │
│           3 × 4 = ?         🔊   │
│                                  │
│                                  │
│  Say it. Then flip.              │
│                                  │
│ ┌──────────────────────────────┐ │
│ │             Flip             │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Said: "Say it out loud. Then flip." A tap on the card or on Flip turns it over: "3 × 4 = 12", said, and two large buttons, **I got it** and **Not yet**. I got it goes on to the next card. Not yet goes to screen 4.

**3. Do** (a card or two later: the phone checks)

```
┌──────────────────────────────────┐
│ ‹ ×3                      ● ○ ○  │
│                                  │
│           3 × 4 = ?         🔊   │
│            ┌──────┐              │
│            │      │              │
│            └──────┘              │
│   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐  │
│   │ 1 │ │ 2 │ │ 3 │ │ 4 │ │ 5 │  │
│   └───┘ └───┘ └───┘ └───┘ └───┘  │
│   ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐  │
│   │ 6 │ │ 7 │ │ 8 │ │ 9 │ │ 0 │  │
│   └───┘ └───┘ └───┘ └───┘ └───┘  │
│   Undo                   Check   │
└──────────────────────────────────┘
```

Said: "3 times 4?" The pad is the card's own: the ten digits, Undo and Check, in the look of Drill's tiles but without its signs, its dragging and its hold-to-talk bar (decision 3). Right: a tick on the card and "Yes. 3 times 4 is 12." (for a fact he knows, only "Yes.", or he hears eleven whole facts in a sitting). The next card comes by itself when the line is over, or at once at a tap; there is no Next. While the box is empty the button says **Show me** in place of Check: a child who has no idea has an honest way out that is quicker than guessing. It is a miss like any other, and goes to screen 4. Every asking of a fact in a sitting is this screen.

**4. A miss** (never called wrong)

```
┌──────────────────────────────────┐
│ ‹ ×3                      ● ○ ○  │
│          3 × 4 = 12         🔊   │
│  ┌────────────────────────┐      │
│  │ ◉ ◉ ◉ ◉                │   4  │
│  │ ◉ ◉ ◉ ◉                │   8  │
│  │ ◉ ◉ ◉ ◉                │  12  │
│  └────────────────────────┘      │
│  Tap it in.                      │
│            ┌──────┐              │
│            │      │              │
│            └──────┘              │
│   1    2    3    4    5          │
│   6    7    8    9    0          │
│   Undo                   Check   │
└──────────────────────────────────┘
```

Said: "3 times 4 is 12. Tap it in." No cross, no shake, no red, no sound. He taps it in while he can see it, and the card comes back after the next one. The same screen follows **Not yet**.

**5. Still there?** (the next day, before anything is shown)

```
┌──────────────────────────────────┐
│ ‹ ×3                             │
│  Yesterday's facts               │
│                                  │
│           3 × 4 = ?         🔊   │
│            ┌──────┐              │
│            │      │              │
│            └──────┘              │
│   1    2    3    4    5          │
│   6    7    8    9    0          │
│   Undo                   Check   │
└──────────────────────────────────┘
```

The sitting opens on one fact he knows well, so that the first thing he does is get one right. Then, said once: "Yesterday's facts. Are they still there?" (after a longer gap: "Last time's facts."). Three at most, with a fact he knows between each. Right: "Still there!" A miss: "It slipped. Here it is.", then screen 4, and the fact is taught again today. Nothing calls it a test and nothing is counted on the screen.

**6. The end of a sitting**

```
┌──────────────────────────────────┐
│                                  │
│  You worked on 3 facts.          │
│                                  │
│   ┌───────┐ ┌───────┐ ┌───────┐  │
│   │ 3 × 4 │ │ 3 × 6 │ │ 3 × 9 │  │
│   │   ✓   │ │   ✓   │ │   ✓   │  │
│   └───────┘ └───────┘ └───────┘  │
│                                  │
│  See if they are still there     │
│  tomorrow.                       │
│                                  │
│ ┌──────────────────────────────┐ │
│ │             Done             │ │
│ └──────────────────────────────┘ │
│  More facts   See the whole table│
└──────────────────────────────────┘
```

Said: the line, and "See if they are still there tomorrow." After a check the first line is "2 are still there. 1 came back today." A fact put down today has its small card with no tick, and no number of misses is shown anywhere. The line he earned (`EarnedLine`) stands under the cards, as at the end of any round. After the second sitting of new facts in a day, More facts is gone and the line is "That is all the new facts for today." After a sitting that ended early (decision 7) the line is "Good work. That is enough for now." and there is no More facts.

**7. Another way** was a sheet over the Look card with two picture buttons, Coins and Build it. The challenge cut it from the build: two small unspoken words he would not tap, a choice of two is the weakest kind (finding 10), and each pick takes a fact out of the comparison. It comes back when there is a third way to choose. The app still changes the way by itself when one is not working (decision 7).

**8. Build it** (the Look card drawn the second way)

```
┌──────────────────────────────────┐
│ ‹ ×4                      ● ○    │
│          4 × 6 = 24         🔊   │
│  ┌────────────────────────┐      │
│  │ ◉ ◉ ◉ ◉ ◉ ◉            │      │
│  │ ◉ ◉ ◉ ◉ ◉ ◉            │  12  │
│  │                        │      │
│  │ ◉ ◉ ◉ ◉ ◉ ◉            │      │
│  │ ◉ ◉ ◉ ◉ ◉ ◉            │  24  │
│  └────────────────────────┘      │
│  2 × 6 is 12. Double it.         │
│ ┌──────────────────────────────┐ │
│ │           My turn            │ │
│ └──────────────────────────────┘ │
│        See the whole table       │
└──────────────────────────────────┘
```

Said: "You know 2 times 6. 12. Double it. 4 times 6 is 24." The first block is the fact his record says he knows; the second arrives and joins it.

**9. Grown-ups, under the times tables report** (new section)

```
New facts
14 met. 11 were still there the next day.
6 have stuck: right a week after he was
last shown them. Most took 1 sitting.
7 × 8 has had 4.

Which way works for him
Coins: 5 of 7 still there the next day.
Build it: 6 of 7.
Too early to say. Each way needs 10 facts
first, and then it is a lean, not a proof.
```

The first half is built first (step 11); "Which way works for him" only with the second way (step 15).

## The ten decisions

### 1. The first meeting, second by second

One screen at a time, one thing to do on each. The times are what a child who is with it takes; nothing waits on a clock and nothing counts down.

| Second | Step | He sees | He hears | He does |
|---|---|---|---|---|
| 0 | Look | the card: 3 × 4 = 12, very large; an empty tray; My turn is already there | "3 times 4 is 12." | may tap My turn at once |
| 2 | | three rows of four coins arrive, a row at a time; each lights with its running count | "3 rows of 4." "4. 8. 12." | watches |
| 7 | | the tray turns once | "4 rows of 3. Still 12." | |
| 10 | | the whole card, still | "Now you say it." | taps My turn |
| 11 | Say | 3 × 4 = ?, the coins and the answer gone | "Say it out loud. Then flip." | says it; taps the card or Flip |
| 14 | | the card turns: 3 × 4 = 12 | "3 times 4 is 12." | taps I got it (the next card), or Not yet (it is shown again and he taps it in) |
| | then | a fact he knows, asked cold | "2 times 5?" | answers it |
| | 1st asking, after that 1 card | 3 × 4 = ? and the number pad | "3 times 4?" | taps 1, 2, Check: a tick, "Yes. 3 times 4 is 12." |
| | 2nd asking, after 2 more | the same | | |
| | 3rd asking, after 3 more | the same; right here and at the 2nd: in for today | | |
| next day | Still there? | 3 × 4 = ? cold | "Yesterday's facts. Are they still there?" | taps it: there the next day |
| the days after | | asked cold again whenever it is due | | right a week or more after it was last taught: stuck |

So from "never seen it" to "said it cold" is four answers the phone checks: three on the first day, one, two and three cards after he last saw the answer, and one cold on the next. About 16 seconds for the first look at a fact. Counted card by card by the challenge, a sitting of two (13 cards) is about 37 taps and a minute of speech: two and a half minutes for a child who listens. Three new facts (17 cards) are a little over three, and about four with the day's checks. He is asked something in the first 13 seconds, and by the phone in the first 20.

Why this order:

- **Shown before asked** (finding 1): the first thing that happens to him is not a question he cannot answer.
- **The coins before the saying**: he sees what 3 × 4 is before he is asked to remember what it makes.
- **Said aloud, the whole fact** (finding 3), and checked by the flip (finding 2: the Governor's flash card).
- **Then the phone checks** (finding 9), but not at once. A tap two seconds after the answer was on the screen would be copying, not remembering, so the first asking comes after one other card. That card is a fact he knows, so the first thing the phone marks is a success.
- **A miss is mended by copying** (cover, copy, compare; finding 1), and the fact returns after one card.
- **Gaps that grow**: 1, 2, 3 cards. The exact spacing is this design's choice: growing gaps give more right answers on the way, which is why they are here, and no source shows that they make a fact last longer than equal ones (finding 8). These are short gaps, a few seconds each with another fact in between, and what they prove is small: that is why right here is only "in for today" and raises a row only to nearly.
- **Not yet** goes to screen 4: the fact again with its picture, and he taps the answer in while he sees it. It asks for help; it costs him nothing.
- **I got it buys nothing.** It moves him on; it shortens nothing and pays nothing, so there is no reason to tap it untruly. A child who taps My turn, Flip and I got it without a thought meets the fact one card later with its answer gone, misses it, and is shown it again. The askings are what notice him, not his own word.

### 2. How many at once, which together, and how known facts are mixed in

**How many.** Two to start. Three once his last next-day check held every fact it asked. Back to two after a check that lost half or more, or after a sitting that put two facts down. Never more than three, and at most two sittings of new facts in a day (the checks do not count as a sitting). Reasons: the panel's "one or two", the measured four for children who are not struggling, and the finding that the right number is the child's own (finding 4). The number counts every fact being taught, so a fact that was lost, put down or left yesterday takes one of today's places, before any new one. That alone keeps the pile small: in the challenge's model a slow child on one sitting a day never had more than about five facts taught and not yet there. Whether to start at two or hold at three is the Governor's first decision below.

**Which.** First the facts already begun and not there yet (lost, put down or left), whatever their mark; a fact put down is not taught again that day, and comes first on another day. Look-alikes (the rule below) are kept apart among these too: one too like a begun fact already taken waits for the next sitting, and its place goes to the next begun one that is unlike, then to a new one (mw-r3lxnc9.88). Then, from the table he opened, its facts that are new or rusty (decision 8) and whose row has no mark or look again (or is look again on the fact's other table), rusty first. A fact that is in for today and waits for its check is not taught again. A fact that is probably known is not taught: one with a record at know it or fast, or with no record and no 'missed' mark on its row in either of its tables, but a twin in a table that is solid (3 × 2 when ×2 is solid) or in a table outside the order the tables open in (3 × 0: a rule, not a memory). Those become the known facts mixed in, and asking them cold settles what they are: one he misses is mended on the spot and taught from then on. Nothing goes into his record for it, having none: when the sitting ends it is kept with the meetings as a fact to teach, and it comes before any new one in the next sitting (mw-r3lxnc9.61).

Among the candidates the sitting takes the ones least like each other and least like the facts still being learned (met in the last seven days, not yet stuck). The measure is the one of finding 5, `alike(a, b)`: the number of digit pairs the two facts share over their factors and answer.

| Pair | Shared digit pairs | Together? |
|---|---|---|
| 3 × 4 = 12 and 3 × 7 = 21 | 3 | never in one sitting; apart by days where the table allows |
| 3 × 4 = 12 and 3 × 8 = 24 | 3 | the same |
| 4 × 7 = 28 and 4 × 8 = 32 | 3 | the same |
| 3 × 4 = 12 and 3 × 6 = 18 | 1 | yes |
| 3 × 6 = 18 and 3 × 9 = 27 | 0 | yes |
| 6 × 7 = 42, 6 × 8 = 48, 7 × 8 = 56 | 1 each | one in a sitting: these three are the hardest in the square |

So with ×1, ×2, ×5 and ×10 solid, the first sitting of ×3 is 3 × 3 and 3 × 4 (and 3 × 6 when he is on three), not 3 × 0, 3 × 1, 3 × 2 as the first-three cards choose today. With those three still being learned, the next day's are 3 × 9 and 3 × 11 and no third: 3 × 7, 3 × 8 and 3 × 12 each share three digit pairs with 3 × 4, and wait until 3 × 4 has stuck or a week has gone by. The rule: a candidate's score is the digit pairs it shares with the facts still being learned and with those already picked for this sitting, added up; the lowest score is picked, the earlier row on a tie. A candidate that shares more than two pairs with any one of them is passed over, so a sitting takes fewer facts sooner than a look-alike; only when that would leave it with no fact at all does it take the lowest score, alone. A row whose mark is already known is not a candidate. The picker is pure code with these examples as its tests.

4 × 7 and 7 × 4 are one fact with one record, as everywhere in Kestrel. It is taught the way round its table writes it; the coins way ends by turning the tray once ("4 rows of 3. Still 12."), but not for 3 × 3 and its like, where a turn shows nothing; and from the next day it may be asked either way round, as Math asks it.

**Known facts mixed in.** The cards between two askings of a new fact are, in this order: another new fact's card when one is waiting; a fact he knows, asked cold; a fact of this sitting that is already in for today. The known facts are taken first from this table's probably-known facts that have no record yet, each once, so that none of them is left as a hole; then from every table he has, the ones due for review first and after them the ones not asked for longest, so that it is the review they were owed and not the same five cards every day. This table's rows marked known or nearly with no record are asked after the first two of those from records; one whose fact Learn has met is still being taught, and is not asked so (mw-r3lxnc9.36). When all these are fewer than three (one known for each of the most facts a sitting teaches), the probably-known facts of the other open tables follow (0 × 1, 0 × 2 …), so that one fact is not asked again and again. A miss of a marked or a probably-known one does not count toward worn out, since his record holds nothing of it, and it starts that count again. Each known fact is asked once before any comes round again; after that a fact in for today goes first, and the same known one is not asked twice running unless no other card can stand there (mw-r3lxnc9.34). A right one is written to its record at once, like any cold answer; a miss is written when the sitting ends (decision 5). A sitting holds at least as many known facts as facts being taught: in the sitting below five to two, which by facts is well over the half of finding 6 and by askings about four in ten. With the returns that should put him near eight right in ten [S22]. A known fact he misses cold gets screen 4 at once and is a rusty fact from then on, unless he was worn out: two such misses running end the sitting early and are not written (decision 7). Where nothing can stand between (no known fact is left and none is yet in for today, as when a new child has missed his only one), a fact is in for today after three right answers running, whatever the cards between: "in" only earns the next day's cold check, which is the proof. Once a fact is in it can stand between, and the others keep the rule of two, each after two other cards (mw-r3lxnc9.30).

A worked sitting of two new facts, A and B, with known facts k:

| Card | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| What | A: look, say | k | A? | B: look, say | k | B? | A? | k | B? | k | A? | k | B? |
| | | | after 1 | | | after 1 | after 3 | | after 2 | | after 3: in | | after 3: in |

Thirteen cards, about two and a half minutes, the last one right. When two askings fall due together, the one on the smaller gap comes first (here the newer fact's). Three new facts make seventeen cards.

### 3. The ways in: keep, later or no

| Way | Verdict | What it is for | Evidence | To build | To run |
|---|---|---|---|---|---|
| Hearing | **Keep**, in the spine | every card says itself, and a speaker button is always in sight | finding 1 | XS: `speak` and the family's `words.said` exist | free; offline where the phone has a voice |
| Saying it aloud | **Keep**, in the spine | the Say step: he says the whole fact, then flips | finding 3 | none: the flip card | free |
| Being heard by the phone | **Later**, as a setting (Being heard, in the later stories) | a spoken answer could count at the Do step; never required; a mishearing never counts against him | a recogniser made 21 % word errors on children against 3 % on adults; on Android Chrome it needs the network [S26] | S: Drill's hold-to-talk bar exists | his voice goes to the browser's speech service; the app keeps only the text |
| Coins on a tray, counted by rows | **Keep**, the first look by default. The still gold coins are on his phone now; the count-along is step 13 | what the fact means; the skip count | concrete pictures are recommended [S5]; nothing read shows they help recall | M: the playground's board has no still mode; the count-along is new | free |
| The playground itself | **Keep as it is**, one tap away | play: turn it, split it | `docs/times-tables-playground.md` | none | free |
| Build it from a fact he knows | **Keep**, the second first look; built after he has been watched with the first (step 14) | meaning, a way back when memory fails, and perhaps memory | finding 7 | M: which known fact, the two blocks, the words | free |
| The flip card | **Keep**, as the Say step | retrieval he checks himself | finding 2 | built by mw-r3lxnc9.1 | free |
| Tapping it from memory | **Keep**, in the spine | retrieval the phone can check | findings 2 and 9 | M: a pad of ten digits of its own, in the look of Drill's tiles | free |
| Typing it while he sees it | **Keep**, as the mend after a miss or a Not yet | a sure success right after a miss | cover, copy, compare [S14] | XS | free |
| Tracing the answer | **Later**: one story, by his choice only | his hand on it; variety | none for facts (finding list) | M: ten digit paths, waypoints, a forgiving tolerance | free |
| A beat | The spoken skip count is **kept** inside coins. A beat he taps along to: **later**. A voice that sings: **no** | the sequence | weak; chanting lost to flash cards | S: the app has no sound code yet; our own words and rhythm, no existing song | free |
| Puzzle pieces | Pieces that fit by shape: **no**. A fact triangle: **later**, with division | | a puzzle he can solve by shape teaches nothing, and choosing among tiles is what Fill already is | | |
| A picture story | **Later**, and only for facts measured as not sticking (the Governor's third decision) | a hook for a stubborn fact | weak and unread [S34] | L: see decision 9 | money: see decision 9 |

Software only: every way is drawn on the phone, and nothing is printed or made off it.

### 4. Who chooses the way

Both, and nobody is given a type.

- **The app sets the spine**, which is not a choice: see, hear, say, pull out, again, tomorrow. Every child gets every sense, because nothing shows that matching a child's "style" helps and the mix is what guides recommend (finding 10).
- **The app picks the first look** of each new fact, and it does so in a way that can be measured: facts for which both coins and build it are possible are taken two at a time, and a toss decides which of the two gets which way, so that neither way is handed the easier facts except by chance.
- **The app changes the way when it is not working**: at the second miss of a fact in a sitting, and at a re-meeting after a lost check.
- **He may not change it yet.** Another way is cut from the first build (screen 7). The meeting record keeps its `chose` field out until it is wanted.
- **Nothing is stored about him as a learner.** The store holds meetings of facts. No screen and no line says "visual", "auditory" or "kinetic".

### 5. When has it stuck: the rule in code

Three words, three rules. They live together in one pure module, with the numbers in one constant (below).

**In for today** (within the sitting). His last two answers to it were right, each checked by the phone, each given with at least two other cards since its answer was last on the screen. In the standard sitting those are the second and third returns. A miss sends it back to screen 4 and to the first gap. The one exception, where nothing can stand between, is in decision 2 under 'Known facts mixed in'.

**There the next day** (cold). His first answer to it on a later day was right, checked by the phone, with nothing of it shown or said in that sitting first. Only a fact that was in for today is asked: "still there?" of a fact he never got is untrue and unkind, so one that was put down or left is simply taught again. "A later day" is a later calendar day on his phone and at least six hours after the sitting. Learn's own check settles it on the spot. An answer from memory that he gave somewhere else first (a full Drill round, Math, Time me) is read from the fact's record when Learn next opens, so that he is not asked twice; where the record cannot tell, Learn asks. Two limits are owned here: the app does not know what he looked at before he opened Learn that morning, and a full Drill round, which Kestrel already counts as memory, can be answered by counting on. No other screen changes.

**Stuck.** It was there the next day, and he has given it right from memory again at least seven days after it was last taught. In code: its last meeting's `next` is 'held', his latest answer from memory is right, and the record's `review.lastWhen` is `stuckAfterDays` or more after that meeting's `at`. A miss on the way means it is taught again, and the week starts again. The first draft read the review's step (`review.step >= 1`); the challenge ran the repo's own `noteFact` over it and found it true after **one** right answer for a fact that had once been well known and was missed (step 3 falls to 1 on a miss, and one right leaves it there). It is a true sentence, not a promise: Math goes on asking a stuck fact when it is due.

```ts
// src/learn/table-family/meet.ts (pure: learn-kit only)
export type Way = 'coins' | 'bridge' | 'trace' | 'beat' | 'story' | 'plain';
/** One sitting in which a fact was taught. */
export interface Meeting {
  at: number;                 // when the sitting ended
  way: Way;                   // how the first look was drawn
  fair?: true;                // the app dealt the way from a pair: it counts in the comparison
  asks: number; misses: number;
  in: boolean;                // in for today; only such a meeting is owed a check
  down?: true;                // put down at its third miss in the sitting
  tired?: true;               // the sitting ended early (decision 7): it counts against nothing
  next?: 'held' | 'lost';     // the cold answer on a later day, once there is one
}
export function inForToday(asks: readonly Ask[], rules = MEET_RULES): boolean;
export function isCold(taughtAt: number, now: number, dayOf: (t: number) => string, rules = MEET_RULES): boolean;
/** Settles the owed checks it can from the facts' own records (an answer given on another screen). */
export function settle(meets: Meets, records: FactRecords, now: number, dayOf: (t: number) => string): Meets;
export function stuck(fact: FactMeets, known: FactKnown | undefined, rules = MEET_RULES): boolean;
```

**How it feeds what exists, with nothing he has earned lost.**

| What exists | What a sitting does to it | What it can never do |
|---|---|---|
| The row's mark (`tablePath`, `markRows`) | in for today raises it to nearly; there the next day raises it to known | lower a mark: a miss in a sitting writes none, and a raise is the only move it makes |
| The fact's record (`noteAnswers`) | an answer inside the teaching is `chosen` and writes nothing, right or wrong. A cold **right** (the check, or a known fact mixed in) is `recalled`, by the rule every screen uses. A cold **miss** is `recalled` only when the record holds a right for that fact, and for the known facts between it is written when the sitting ends, and not at all when the sitting ended early (decision 7) | write a miss for a fact he was being shown, or for one he has never once had (a new fact lost overnight says so in its meeting only: as a record it would be a red cross on his square and would bring the fact forward in Math's sets); touch `ms` or `fast` except as a cold miss does anywhere |
| The review schedule (learn-kit) | starts at the first cold right (due the next day), and from then Math's sets and Learn's check bring the fact back when it is due | move a date by itself |
| A table's tries, and solid | nothing | write a try. (Drill's first miss does write one today; a sitting does not end in Drill, see below) |
| Held pieces, best times | nothing | |
| Coins and the creature | the sitting pays as any Math sitting (`endSitting`); a cold right pays as it does today; a fact first there the next day pays one coin once, with the once id `maths:times:3x4:held` | pay for I got it; pay twice; take a coin back |

One test replays a whole sitting, with every taught fact missed three times, over his stored progress of 0.2.71 (`tests/fixtures/maths/kept-0-2-71.json`) and holds that teaching lowered nothing: no mark lower, no try added, no table less than solid, and no record changed but those of the known facts he was asked cold, which changed exactly as Drill would have changed them. A second one replays a sitting in which every answer is a miss, and holds that it ends early and changes no record at all. What a sitting can still cost him is one thing: a fact he knows, asked cold and missed on a day when he is trying, is marked look again, here as on every screen.

### 6. What is measured, and how the ways are compared for one child

**What is kept.** One small record for each fact that Learn has taught, in a store of its own beside the facts: `sf-maths-meets:<profile id>` (another family's under `sf-maths-meets.<family>:<profile id>`, the pattern the facts use). It holds the fact's last twelve meetings, each as decision 5 draws it: when, which way, how many askings and misses, whether it was in for today, and whether it was there the next day. A known fact with no record that he missed, and that has not been taught yet, is there too with no meeting, only the time he missed it: it is no sitting, way or failure, and Grown-ups does not count it as met. From that the app can say, for any fact, how many meetings it took, through which ways, and whether it was there the next day. It gets a key of its own because the facts' value cannot carry a new field: `noteFact` builds a fresh record at every write and the store's `tidy` drops what it does not know, so a build that is one version behind would erase it. A new key is only ever added to.

**The comparison, and why it is so careful.** His father asked what works better for him. One child gives very little to go on:

- The whole square holds about 36 facts that are truly new to a child who has ×1, ×2, ×5 and ×10: the 21 whose factors are both among 3, 4, 6, 7, 8 and 9, and 15 with an 11 or a 12.
- The outcome is one yes or no for each fact: there the next day, or not.
- Worked two ways, by the research member and by the lead: if two ways are **equally good** (65 % each), then with 10 facts each their counts still differ by 3 or more about 1 time in 4, by 4 or more 1 time in 10, and by 5 or more 1 time in 30. If one way is **truly much better** (80 % against 50 %), then with 10 facts each it leads by 4 or more only 4 times in 10, and 1 time in 9 it does not lead at all. To tell 80 % from 50 % with the confidence a study wants takes about 39 facts for each way, which is more than he has.

So the rules, all in one pure function, `compareWays`:

1. **Two ways at a time.** Coins and build it. A third way in the comparison would leave each about 12 facts and nothing could ever be said.
2. **Only fair meetings count.** A fact's first meeting only; facts for which both ways were possible; given out two at a time by a toss (the alternating design the single-case standards ask for [S18]). A fact put down in its first meeting counts as not there the next day: left out, the harder way would look better than it is. One he walked out of is left out. Nothing measures how hard a fact is, so the toss is all that keeps the two ways' facts alike.
3. **The verdict is worked out twice, and never in between:** on the first 10 facts of each way, and on the first 15. Looked at after every fact from the tenth on, as first drawn, a rule of "1 in 10" calls two **equal** ways different about 1 time in 6 by the time all the facts are in. Ten is five pairs each way round, the standard's floor of five repetitions.
4. **Then at most a lean.** The function works out the chance that two equally good ways would differ by at least what was seen. Over 1 in 20, the screen says there is no difference to speak of. Under it, the screen says "leans", gives both counts, and says how often chance alone does that. Two equal ways are then called different about 1 time in 17, and a way that is truly much better (80 % against 50 %) is found 4 times in 10.
5. **Counts, never per cents, and never a word about what kind of learner he is.** "7 of 10", not "70 %".

What the grown-up reads, in each case:

- "Too early to say. Each way needs 10 facts first, and then it is a lean, not a proof."
- "No difference to speak of: Coins 7 of 10, Build it 6 of 10."
- "It leans toward Build it: 9 of 10 still there the next day, against 4 of 10 for Coins. Two equally good ways would be this far apart about 1 time in 31. A lean, not a proof." (9 of 10 against 5 of 10 would not do: chance alone gives that 1 time in 12.)

Beside it, with no verdict: how many have stuck and how many sittings those took ("6 have stuck ... Most took 1 sitting. 7 × 8 has had 4."), and any fact that is resting (decision 7). The app never tilts toward a lean: that would act on what may be noise, and end the comparison.

**What it cannot do, said plainly.** The two ways differ in a few seconds of one card; the rest of a fact's meeting is the same, and a fact missed twice in a sitting is shown the other way as well. A difference that small will most likely never show in 36 facts, and the honest ending of this comparison is "no difference to speak of". It is built anyway, small, for two reasons: his father asked, and without the rule the raw counts would be read as a verdict. The half of his question that can be answered well is the other half, how much it takes: the sittings each fact needed, what was there the next day and what had stuck. That half is built first, and the comparison comes with the second way (step 15), if the Governor's fourth decision lets it. And one thing the phone cannot measure at all is whether he said it. The section ends with a line for the grown-up: "He says each fact out loud and the phone does not listen. Sit by him for a sitting now and then."

### 7. A fact that will not stick: the third failure, and the tenth

A failure is a sitting that put the fact down, or a next-day check that lost it; never both for one sitting, since a fact that was put down is not checked. A sitting he walked out of, or one that ended early, is neither: it is kept as a meeting and counts against nothing. He never sees a count of failures, the word "failed", or a red mark from being taught. The numbers of the ladder below (3, 6, 10, a week) are this design's choice and no source's.

**Inside one sitting.**

| Miss | What happens |
|---|---|
| 1st | screen 4: it is shown and said, he taps it in, and it comes back after one card |
| 2nd | the same, drawn the other way (coins if it was build it, build it if it was coins) |
| 3rd | it is put down for today: "This one is tricky. It comes back another day." Nothing takes its place, the sitting goes on with the rest and ends on a right answer |

If two facts are put down in one sitting, no further new fact is brought in, and the next sitting teaches two at most.

**When he is worn out.** Two facts his record says he knows, asked cold and missed one after the other, mean he is tired or tapping anything, not that he has forgotten them. The sitting goes straight to its last card, a fact shown with its answer that he taps in, and ends: "Good work. That is enough for now." Nothing he missed in it is written, no fact with no record is kept to be taught for it, and no fact counts it as a failure. Without this rule a child who taps anything had about four of his known facts marked look again in every sitting, and lost their bolts; with it, almost none. A slow child who is trying meets it about once in twenty sittings.

**Over the days.**

| Failure | What happens | Why |
|---|---|---|
| 1st and 2nd | taught again at the next sitting, by the way it has not just had | most facts need more than one day (finding 8) |
| 3rd | it is taught **alone**: one fact being taught and every other card a fact he knows, with both pictures on its Look card, coins and then build it, and gaps of 1, 1, 2, 3 | one hard thing at a time, and everything round it a success. The sources disagree on whether one new among many known helps the weakest children remember (finding 6), so this is for his heart more than his memory |
| 4th and 5th | alone again, the same | |
| 6th, and each one after | it **rests**: Learn does not teach it for seven days, then teaches it alone, once. Math may still ask it, with its nudge and never its answer. Grown-ups says: "7 × 8 has had 6 sittings and is not staying yet. It is resting for a week." | pressing on a stuck fact every day buys frustration, not memory |
| 10th | the same rest, and Grown-ups says it plainly: "7 × 8 has had 10 sittings and is not staying. Try it with him yourself: Kestrel will go on asking once a week." | a grown-up should know. The first draft stopped the fact for a month and gave two buttons; in the challenge's model a slow child has one fact at the sixth failure after four weeks and none at the tenth, so buttons can wait until a fact gets there |

A fact that will not stick never holds a table up: a piece passes with one row missed and solid is four of five in Math, as today.

### 8. Rusty against new

**How the app tells.** From the fact's own record, by one pure function, `standing`:

| Standing | The record |
|---|---|
| new | none; or no right among its kept answers and its review at the first step |
| rusty | his latest answer from memory is a miss, and the record shows he once had it: a right among its last five answers, or a review step above the first |
| known | his latest answer from memory is right |

"So rusty that it is new again" needs no rule of its own: five misses running leave no right in the record and its step at the first, and it reads as new. And the app never guesses rust from the calendar, which is the path's own rule: a fact not met for months is due, it is asked cold (in a set of Math, or as a known fact mixed into Learn), and only his own miss makes it rusty.

**What is different.**

| | A new fact | A rusty fact |
|---|---|---|
| Its first card | Look: shown before it is asked | asked first, cold: "You knew this one. 6 times 7?" |
| If he gets it | | it is back: written as a recalled right, one more asking after three cards, and it took none of today's places |
| If he misses | screen 4 | screen 4, then taught like a new fact but with two returns, after one card and after three, by the way that held for this fact last time |
| Counts toward "how many at once" | yes | only if he missed it |
| In the comparison of the ways | its first meeting | never |

Why: for a fact he once knew, trying to pull it out first is the stronger move and the quicker one (finding 2); for a fact he has never known it would be a guess. That relearning goes faster than first learning is the lead's reading of the relearning literature, not checked at a source here.

### 9. The pictures

This design makes no picture and spends nothing. It has two stages. Only the first is in the build plan.

**Stage 1: drawn in code, free.**

- **The counting coins are coppers.** His son loves coins, so a fact is rows of coins. But Kestrel's coins are also what he earns, so the two are kept visibly apart:

  | | Coins that show a fact | Coins he earns |
  |---|---|---|
  | Metal and face | copper, plain | gold, stamped, as today |
  | Where | on the tray, inside the card | in his purse; on the earned line at a sitting's end |
  | What they do | arrive in rows, light, turn with the tray | are counted, saved and spent |
  | What they never do | leave the tray, fly, show a total in a badge | appear on a card that teaches |
  | The words | "3 rows of 4" | "1 coin!" |

  The earned line is never on the screen with a tray. A test draws every fact of the family and counts the coppers: the number drawn is the product, 91 times out of 91. The first-three cards draw gold coins; the count-along story turns them copper.
- **The look of printed pieces.** The tray is a print bed with a faint grid. Coppers, tiles and cards are chunky pieces: a flat matte fill, a darker copy offset below as the side, one shared pattern of fine layer lines, corners cut at an angle. A press drops a piece two pixels onto its side. No blur and no filter, only transform and opacity, so an old phone keeps up. It is a look, for comfort and liking; no claim is made that it helps memory.
- **His monsters stay what they are**: creatures he hatches and collects, fed by his answers. Nothing in Learn is collected, hatched or bought.

**Stage 2: picture stories, later, on the Governor's word.**

- **The world is ours.** A valley of small printed figures, copied from no book. Working name: the Makers. There is one Maker for each number from 2 to 9, each a creature of folk tale printed in its own colour of plastic, each tied to its number by the sound of its name. A draft, for the Governor and his son to change as they like: Two the Troll, Three the Treant, Four the Boar, Five the Wyvern, Six the Sphinx, Seven the Raven, Eight the Ape, Nine the Knight. The rule matters more than the list: one creature for each number, one colour each, a name that sounds like the number.
- **The style, said once in the prompt.** A photo of small 3D-printed miniatures on a dark print bed: matte plastic of one colour each, fine layer lines, chunky shapes, soft even light, a plain background, no words, no numerals, no coins, no groups of like objects.
- **The model never draws a number.** An image model miscounts and garbles digits, so nothing a child must count or read is in its part of the picture. Code stamps a Maker's numeral on its base. Code draws the product: as a numeral on a sign in a fixed place, and as the fact's exact tray of coppers under the picture.
- **A fact's story** is its two Makers doing one thing together, one short spoken sentence that says the fact ("Raven and Ape print fifty-six coppers."), the product on the sign and the tray below. That is a weaker hook than a scheme in which the picture itself holds the product. It is the price of never trusting the model with a number, and one reason picture stories come last.
- **How each picture is checked before a child sees it.**
  1. It is made ahead, on the maker's machine, by a script. Never on a child's phone, and never from anything of a child's: the prompt holds the style and the Makers and nothing else.
  2. A machine looks first, as a tripwire only: the file's type and size; a text-reading pass; a second model asked to list any digit, letter or group of like objects. Any hit throws the candidate out. Neither may pass a picture.
  3. A person looks at every picture, beside its fact and its sentence, on one review sheet, and keeps it or has it drawn again: the Governor, or whom he names. Nothing else can pass a picture.
  4. Kept pictures are listed with their hashes in a manifest in the repo. The app draws a picture only when its hash is in the manifest, and a test holds the manifest to the files.
- **How many, and what a set costs.** Eight Makers, and a story only for a fact he has shown will not stick (the sixth failure of decision 7), twelve stories at most to begin: 20 pictures. The full set would be the eight and the 21 hard facts: 29. At the list prices read on 2026-12-23 [S27], for a 1K picture with four candidates each:

  | | Images | Gemini 3.1 Flash Lite Image, $0.0336 | Gemini 3.1 Flash Image, $0.067 | Gemini 3 Pro Image, $0.134 |
  |---|---|---|---|---|
  | 20 pictures | 80 | $2.69 | $5.36 | $10.72 |
  | 29 pictures | 116 | $3.90 | $7.77 | $15.54 |

  Allow three times that for redraws, for the reference pictures that keep a Maker looking the same from scene to scene, and for the tokens of the prompts: at most about $30 for the first 20 and $50 for the full set at the dearest model. The first "Nano Banana" (Gemini 2.5 Flash Image) is to be shut down on 2027-03-15 and should not be built on. The larger cost is his time: a look at every picture.
- **To keep and to run.** Each kept picture shrunk to 512 px, 80 KB at most: about 2.5 MB for the full set, fetched and cached the first time a story is needed and not part of the app's first download.

### 10. The lines it never crosses

| The line | How it is held |
|---|---|
| It never ends in frustration | No "wrong", no red, no shake, no buzzer, no clock. A miss is shown and mended. The third miss of a fact puts it down. A sitting asks 24 times at most, ends early when he is worn out, and ends on something he can do; the way out (‹) is always in sight and keeps what he did. Teaching lowers nothing he has. A test plays a sitting in which every answer is a miss and holds that it still ends, quietly, on a card he can do |
| He reads almost nothing | Every line is spoken. A teaching card holds the fact, one short line (six words at most) and its buttons; the end holds two lines. The speaker is always in sight. A test holds that every line the cards draw, buttons aside, is also handed to `speak` |
| He is not expected to type | Number tiles only. No keyboard opens |
| It works offline | Everything is drawn in code. Learn makes no network call (a test stubs `fetch` and fails on any). The voice is the phone's own; where a phone has none, the cards still work, silent, with their few words |
| It keeps no recording of his voice | Learn opens no microphone. If the Governor ever wants listening (Being heard, in the later stories), it is Drill's bar: the app keeps the text and no sound, and the browser's speech service hears it, which the setting's own words will say |
| It sends no child's name anywhere | Learn sends nothing anywhere. The tutor is told "Studying the 3 times table", as today, and never a product. The meetings are on the phone under his profile id. Pictures are made ahead from no child's data |
| Never the answer | Learn is the screen the Governor chose for products (2026-12-03). The tutor, every tutor link, Drill and Math are unchanged and show none |
| Nothing he has earned is lost | Decision 5, and its test over his stored progress |
| Software only | Nothing is printed and nothing is made off the phone |

## What changes in the first-three cards

Story mw-r3lxnc9.1 is being built beside this design: three facts, one big card at a time, show, My turn, flip, I got it or Not yet, each twice, then "Try them for real". It is right to ship as it is, and nothing here needs it changed first. This design keeps its card, its words, its flip, "See the whole table", the chart for lit rows and what the tutor is told. It changes seven things, each in a build story:

1. **Which facts.** Not the first three rows with no mark (3 × 0, 3 × 1, 3 × 2 for a child who has ×1 and ×2), but the facts he does not know, look-alikes apart (decision 2).
2. **How many.** Two or three by the rule, not always three (the Governor's first decision).
3. **After the flip, the phone checks**, a card later: the second round of self-marked cards becomes askings on a number pad, after growing gaps.
4. **Not yet leads to help**: the fact again, and the answer tapped in while he sees it (screen 4).
5. **The cards write.** Today they write nothing. A sitting writes its meetings and raises marks, and a cold answer writes the record (decision 5).
6. **The end.** "Try them for real" goes. It opens Drill on those rows, where a right answer counts as helped and writes nothing, and the round's first miss writes a try against the table (`recordFamilyMiss`). The sitting has already tried them for real, and tomorrow's check is the proof. "3 more" becomes "More facts", twice a day at most.
7. **Gold coins become coppers** on a tray, counted along (decision 9).

## Lego pieces: learn-kit and Kestrel

**For learn-kit** (any app with facts to learn: spelling words, capitals, vocabulary). All of it is pure code with the clock as a parameter, written first in `src/learn/table-family/meet*.ts` importing learn-kit only (the test that already holds `table-family` to that holds these too), so lifting it is a move of files into a new package, `learn-kit/meet`:

- the meeting record and the three rules (in for today, cold, stuck), and `settle`;
- the sitting: a queue with growing gaps, known items mixed in, the mend, the switch at the second miss, the put-down at the third, an ending on a right answer;
- `standing`: new, rusty or known, from a record of last answers and the kit's own `Schedule`;
- the picker's frame, "least alike first", over any `alike(a, b)` an app gives it;
- how many at once, from the last check;
- `compareWays`, and the failure ladder of decision 7.

**For Kestrel's table family** (any family of number facts): `alike` by shared digit pairs, and a family's **bridges** as data on the family (times: double, one more group, ten groups less one; divide, add and subtract bring their own).

**Kestrel only**: the cards, the tray and its coppers, the words, the store and its key, what a sitting pays, the Grown-ups section, the pictures.

A later family gets the whole sitting the day it exists: the cards take any `RoundsFamily`, as the first-three cards do, and a family with no picture and no bridges is taught with the plain look, seen and heard, until it brings its own.

## The numbers, in one constant

`MEET_RULES`, in `src/learn/table-family/meet.ts`. No screen writes a number of its own.

| Name | Value | What it is | From |
|---|---|---|---|
| `atOnce.start`, `atOnce.most` | 2, 3 | facts taught in a sitting | finding 4; the Governor's first decision |
| `gaps` | 1, 2, 3 | other cards between one asking of a new fact and the next | this design's choice (finding 8) |
| `inARow` | 2 | right answers running, each after two or more other cards, that make a fact in for today | this design's choice |
| `inARowAlone` | 3 | right answers running that make a fact in for today where nothing can stand between its askings | this design's choice (mw-r3lxnc9.30; to be confirmed) |
| `switchAt`, `downAt` | 2, 3 | misses of one fact in a sitting before another way, and before it is put down | never the same failure three times (VISION.md) |
| `asksMost` | 24 | the most a sitting asks | under five minutes. The 2009 panel asks for about ten minutes a session, the least its studies gave [S6]: two sittings a day come near it, and three minutes is what a tired child of 8 will give |
| `sittingsADay` | 2 | sittings of new facts in a day; a sitting counts once one of its facts is in for today | finding 4 |
| `stuckAfterDays` | 7 | how long after it was last taught a cold right makes a fact stuck | this design's choice (finding 8) |
| `tiredAt` | 2 | known facts missed one after the other that end a sitting early | this design's choice (decision 7) |
| `coldAfterHours` | 6 | and on a later calendar day | so an evening sitting can be checked before school |
| `checksMost` | 3 | cold checks at the start of a sitting | a check is not a debt |
| `knownToNew` | 1 | known facts in a sitting for each fact taught, at least | finding 6 |
| `learningDays` | 7 | how long after it was last taught a fact counts as "still being learned" for the picker | finding 5: the week |
| `alikeMost` | 2 | two facts that share more digit pairs than this are not taught in one sitting | finding 5 |
| `aloneAt`, `restAfter`, `restDays`, `tellAt` | 3, 6, 7, 10 | the ladder of decision 7 | this design's choice |
| `compare.looks`, `compare.chance` | 10 and 15, 0.05 | the facts for each way at which a verdict is worked out; the chance under which a gap is called a lean | decision 6 |
| the price of a fact first there the next day | 1 coin, once (`PRICES.step`) | | the prices already there; a new payment, easy to drop |

Choices made here that the Governor may want to know of, each one constant or one story to undo: a fact that is probably known is not taught until he misses it; at most two sittings of new facts a day, even when he asks for more; "Try them for real" goes from the end of the cards; one coin the first time a fact is there the next day; a fact that will not stay is rested a week at a time, and he is told; the phone does not listen in Learn.

## Build stories

The plan is `docs/make-it-stick.plan.json`: seventeen stories and a second demo, for the epic that exists (mw-r3lxnc9), to be filed under it once the first-three cards (mw-r3lxnc9.1) and the challenge of this design (mw-r3lxnc9.3) have landed. They come in two parts. **Steps 1 to 12** are the whole of the way a fact is learned with one picture: which facts, the phone's check, the sitting, the next day, and what his father sees. After step 12 the epic's own demo (mw-r3lxnc9.4) can be held. **Steps 13 to 18** add the counting tray, the second way and the ladder, and wait on the Governor's fourth decision. Each is fit for one session, Sonnet for all but step 7, which says why it asks for Opus.

| # | Key | What it does | Size | Needs |
|---|---|---|---|---|
| 1 | `pick-unlike` | the cards teach the facts he does not know, look-alikes apart | M | |
| 2 | `do-card` | a pad of ten digits that checks, Show me, and the mend, as a piece of the card | M | |
| 3 | `phone-checks` | on the cards he has: after the flip the phone asks, and a miss or a Not yet is mended | M | 1, 2 |
| 4 | `meet-rules` | the meeting record, in for today, cold, stuck, new or rusty: pure code | M | |
| 5 | `meet-sitting` | the sitting as pure code: growing gaps, which known facts between, the mend, the put-down, the early end | M | 1, 4 |
| 6 | `meet-store` | the meetings are kept, and nothing he has is touched | S | 4 |
| 7 | `learn-sitting` | Learn runs the sitting: the order of the cards, the dots, the end (Opus: the feel of this one screen decides whether he stays on it) | L | 3, 5 |
| 8 | `learn-writes` | a sitting keeps what he did: meetings, marks raised, known facts asked cold, its pay, two a day | M | 6, 7 |
| 9 | `still-there` | the next day's check, the mark, the coin | M | 8 |
| 10 | `check-waits` | the Math door and the list say that a check is waiting | S | 9 |
| 11 | `new-facts-report` | Grown-ups: how many met, there the next day, stuck, and in how many sittings | M | 8 |
| 12 | `learn-walk` | the whole of it walked at three phone sizes, offline, a day apart | M | 10, 11 |
| | *the epic's demo, mw-r3lxnc9.4* | on his son's phone; then a week of watching him | | 12 |
| 13 | `count-along` | coppers on a tray, counted by rows; the printed look | M | 12 |
| 14 | `build-it` | a fact built from one he knows | M | 13 |
| 15 | `two-ways` | the app deals the ways out by a toss; the switch at the second miss; the careful comparison in Grown-ups | M | 14 |
| 16 | `rusty-facts` | a rusty fact is asked first | S | 12 |
| 17 | `wont-stick` | alone at the third failure, a week's rest from the sixth, and a word to the grown-up | M | 15, 16 |
| 18 | `demo-make-it-stick` | the second demo: the tray, the second way, a fact that will not stick | S | 17 |

Step 1 alone, already better: on ×3 he meets 3 × 3, 3 × 4 and 3 × 6 in place of 3 × 0, 3 × 1 and 3 × 2. It is a small gain, and the same three greet him at each visit until he tries them for real or step 8 lands. Step 3 is the first he will feel.

### What has landed, and what changed on the way

As of mw-r3lxnc9.20 (2026-12-24). **Steps 1 to 12 have landed**: steps 1 to 11 are mw-r3lxnc9.9 to mw-r3lxnc9.19, and step 12 is the walk, `tests/e2e/phone/make-it-stick.spec.ts`. **Steps 13 to 18 are not built** (the tray of coppers, build it, the comparison, rusty facts asked first, the ladder and the second demo). The demo that step 12 opens (mw-r3lxnc9.4) has not been held.

Changed from this page on the way, as built:

- **The mend has no picture.** Screen 4 draws the tray; the card shows the fact, the speaker, "Tap it in." and the pad. Each digit is checked as it is tapped, and a wrong one clears the box. A second miss is not drawn another way, since there is one way.
- **The first look is still gold coins**, all there at once: no count-along, no turn of the tray, until step 13.
- **The tick stays at least a second**, also where the phone's line ends at once (no speech, sound off).
- **The dots sit in the heading's row.** The line of a fact put down takes the place of "See the whole table" on that one card. The tomorrow line is shown only when a fact is in for today. "Try them for real" and "3 more" are gone.
- **A row marked missed is not "probably known"**, though its twin table is solid (mw-r3lxnc9.28). A red square in either table of a fact counts: it is taught from the other table too, whatever its mark there, and is not asked there as known (mw-r3lxnc9.43).
- **A row marked known or nearly with no record** is not taught until he misses it (mw-r3lxnc9.61, below), and is asked between, not sure, after this table's probably-known ones and the first two sure ones (so that a child who misses all is still found worn out); one Learn has met and keeps no record of is still being taught, and is not (mw-r3lxnc9.36).
- **A known fact with no record that he misses**, probably known or marked, between the new facts or in the check, is kept in the meetings when the sitting ends or he leaves it (also when the page is hidden), unless it ended early, and is taught before any new fact from the next sitting on, "More facts" too. His record and the row's mark are left as they were (mw-r3lxnc9.61).
- **Known facts that run out** are followed by the other open tables' probably-known facts; between askings each known fact comes once, then a fact already in for today, then a known one again, never twice running (mw-r3lxnc9.34).
- **In the check** there are no dots and no "See the whole table". After the day's two sittings no check is asked: it waits for another day. A sitting he leaves puts no fact down and is not one of the two.
- **The check is found by "Still there?" at the top of the list**, on one line above every table, which names the table that owes it (mw-r3lxnc9.49). The Math door says it too, but Home's Math tile opens Math itself and nothing links to the door yet (`docs/kestrel-home.md`, "not linked yet").
- **Grown-ups** says only "N met." until one of them has had its next day.
- **`MEET_RULES`** holds five numbers the table below does not list: `apart`, `lostBack`, `putDownBack`, `meetingsKept`, `hourMs`.

Later stories, not in the plan, each waiting on a word:

- **Trace it** (M). His father asked for it, and nothing read shows that it helps a fact stay, so it would come with Another way, for him to pick, and never be dealt by the app. The sketch: the answer's digits faint and large; ten digit paths with waypoints taken in order; a tolerance of at least 24 px; a lifted finger loses nothing; a stroke may be traced from either end; `touch-action: none` and one captured pointer. It waits on someone watching him use the first stories and wanting more for his hands.
- **Being heard** (S), if the Governor wants it: Drill's hold-to-talk bar on the Do step, as a grown-up's setting, off to begin with. A right answer it hears counts; anything else it hears counts for nothing and he taps instead. Recognisers are several times worse with children's voices, on his phone it cannot work offline, his voice goes to the browser's speech service, and a wrong "I heard" at the moment a fact is new is the frustration the app exists to avoid. So: not now.
- **Another way** (S): the sheet with a picture for each way, once there is a third way to choose.
- **Two buttons for a fact that will not stay** (S): leave it out, bring it back now. They wait on a fact getting to its tenth failure.
- **A beat** (S): ticks under the spoken skip count. It waits on the count-along being liked.
- **The picture set and its story way** (L): the Governor's third decision.
- **The fact triangle**: with the division tables.
- **The lift into learn-kit**: a story of that rig, when a second app wants it.

## The team, and the argument against

This section is the record of how the first draft was made. Where it and [What was challenged](#what-was-challenged) differ, the later one holds.

Seven subagents worked, each with one question and a written report; the lead read the reports, checked what the design leans on (the flash-card study and the picture prices at their source, the look-alike score and the chance numbers by its own working, the code at the lines the readers named) and wrote this page. The first sending of three briefs was refused by the session's safety check because they told the reader to get round a page that refused to be fetched; they were sent again without that, and a page that refuses is simply marked not readable.

| Who (all Sonnet) | Its question | What it changed in the design |
|---|---|---|
| Research: learning a fact the first time | which procedures, how many, which together, how known facts are mixed in | two to start and "the child's own number"; the digit-pair measure and that interference is within the week; plain mixing instead of one-among-nine for everyone; no clock; and that no source gives a "three in a row" rule, so decision 5 says its rule is a choice |
| Research: memory and the senses | what each way of meeting a fact is worth, and when a fact has stuck | the phone-checked answer as the spine and the cold next day as the proof; tracing, song and pictures moved to later; the arithmetic behind "a lean, not a proof" |
| The child of 8 | attention, reading, frustration, skipping, a sitting's length | one card and one button, the speaker always in sight, My turn from the first second, nothing that waits on his voice, an ending on a right answer; and its warning that he would tap through Flip and I got it, which is why the phone checks |
| Play and craft | what delights on a phone and what is a gimmick | the counted tray as the first thing to build; copying as the mend; the refusal of pieces that fit by shape; copper for the counting coins; the cheap printed look; the prices |
| What Kestrel has: the ways in | files and lines each way can stand on | the sizes in the plan: no still board, no sound, no flip, no flags; Drill's tiles and voice bar exist |
| What Kestrel has: the records | marks, records, schedule, earnings, report | the meetings in a store of their own; a sitting that writes no miss and no try; the check settled by reading the record, so no other screen changes; no ending in Drill |
| The one who argues against | the draft, as a skeptical teacher and as a bored child | see below |

### The argument against, and what it changed

The seventh member read the draft and the plan whole, checked the code they name, ran the picker and the chance numbers again, and argued in two voices: a teacher of struggling children, and the boy.

**Its strongest objection.** He can finish every sitting without once pulling a fact from memory: the answer is on the screen seconds before he taps it, and "I got it" is rewarded with less practice. So his first real retrieval is the next morning's cold quiz, which is where a discouraged boy learns that Learn is a test.

**The answer.** It was right about the draft. The draft asked for the tap straight after the flip, and had a "quick pass" that cut an asking for a fact he marked I got it (a pass that, as it showed, could never have met the rule for in for today). Both are gone. The first asking now comes a card after the flip, with the answer out of sight; I got it buys nothing; and a child who taps through meets the fact one card later, misses it, and is shown it again. The morning check now opens on a fact he knows, puts one between each check, asks three at most, and says "It slipped. Here it is." in place of the words of the button he has learned to avoid. What still stands against the design: the gaps inside a sitting are seconds long, and this page claims no more for them than "in for today". The proof is the next day, and some mornings he will have forgotten. The design's answer to that morning is that a fact he forgot costs him nothing he had, and comes back.

**What else it changed.**

- The known facts between come from every table he has, and this table's probably-known facts are each asked once. It showed that the same five cards would come every day and that a fact skipped as "probably known" might never be asked.
- The look-alike rule now looks at the facts still being learned as well. Its own run of the picker found 3 × 8 chosen the day after 3 × 4.
- The pad is the card's own ten digits. Drill's has fourteen tiles and a hint to drag.
- A sitting he walks out of is no failure and does not use up the day's two.
- "Bring it back" works. The draft's button would have stopped the fact again at once.
- The parent's page and the Governor's first decision now say how thin their sources are, and the line telling a parent that a resting fact "is common" is gone.
- The comparison of the ways says of itself that it will most likely never show a difference.
- "Nothing he has is ever lowered" became what is true: teaching lowers nothing, and a fact he knows, asked cold, is asked by Drill's rule.
- The one large story of Learn became three, and Trace it left the plan.
- A line for the parent: the phone does not hear him say it, and a grown-up can.

**What it argued and the lead did not take.**

- *Cut the comparison of the ways.* Kept, small. His father asked the question, and the rule's main use is to stop the raw counts being read as an answer.
- *Cut the ladder past the third failure.* Kept. The story asks what happens at the tenth, and a stop that tells a grown-up is the point of it.
- *The first story is not useful, because the cards write nothing and would offer the same facts each visit.* Half taken. It is still first, because it stops the cards teaching 3 × 0, 3 × 1 and 3 × 2; it is true that the same facts come back until a sitting writes (story 8), and its story says so.
- *The coins only decorate: he listens to "4, 8, 12" and never counts.* It stands as a limit. The playground is where he counts; the tray is a look. Whether a row should light at his tap instead of by itself is the first thing to try when someone watches him use it.
- *His father should be asked about more than four things.* The four stay four; the design's other choices that he may want to know of are listed under the numbers, each one constant or one story to undo.
- *Nothing here is a game.* True, and meant. Learn is the three minutes before the game.

## What was challenged

By mw-r3lxnc9.3, Opus 5.6 at xhigh, on 2026-12-23, with two Sonnet readers: one walked the screens as a tired child, one checked the plan against the code. It read his six messages first and wrote down what it would have built: one fact on one card that speaks by itself; asked within seconds with the answer gone, then after longer gaps; one way of doing it (building it from a fact he knows) and no more; stuck only when right, unhelped, on a later day; and "what works for him" as a slow count, never a verdict. The design had come to nearly the same place, so what follows is where it was wrong, not a different design.

How the rule for stuck was tried: three made-up children (quick, slow, guessing) in a scratch script that ran the repo's own `noteFact` and review schedule over 28 days, one sitting a day, 300 runs each. The children's memories are invented, so the numbers compare rules; they do not foretell his son.

| | Quick | Slow | Guessing |
|---|---|---|---|
| in for today, then there the next day | 9 in 10 | 6 in 10 | never in for today |
| facts there after four weeks, as drafted, then as mended | 36, 36 | 18, 13 | 0, 0 |
| "stuck" by the first rule, and right a month later | 27, 90 % | 15, 46 % | 0 |
| "stuck" by the week rule, and right a month later | 25, 91 % | 7, 57 % | 0 |
| known facts marked missed, as drafted, then as mended | 4, 4 | 17, 14 | 126, 1 |

| # | Objection | What was changed | What was left, and why |
|---|---|---|---|
| 1 | **"Stuck" could be untrue.** Read from the review's step, it held after one right answer for a fact once well known and then missed, and for the slow child it meant right a month later less than half the time | Stuck is now: there the next day, and right again at least a week after it was last taught (decision 5) | It is still no promise, for a slow child least of all. The word stays because it is his father's, and Math goes on asking |
| 2 | **The next morning asked "Are they still there?" of facts he had been unable to get.** Every meeting was owed a check, one that was put down too; and it then counted as two failures | Only a fact that was in for today is checked. One sitting can be one failure at most | This has a price. In the script the slow child had nearly a third fewer facts after four weeks, mostly because some facts he failed in the evening were there in the morning and are now taught again first. (The script gives a failed sitting as much memory as a good one, so the true price should be smaller.) Kindness was put first; it is one line to undo |
| 3 | **"Teaching writes nothing against him" was not so.** A new fact lost overnight was written as a miss: a red cross on his square, and a fact he had never had pushed forward in Math. And a tired child tapping anything had four or five facts he knows marked look again in each sitting, and lost their bolts | A miss is written only for a fact he once had right. Two known facts missed running end the sitting early, kindly, and nothing missed in it is written (decisions 5 and 7) | A known fact missed by a child who is trying is still marked, as in Drill: that is the truth about it |
| 4 | **The comparison of the ways would have misled his father.** A verdict of "1 in 10", looked at after every fact, calls two equal ways different about 1 time in 6; and a fact put down in its first meeting fell out of the count, which flatters the harder way | The verdict is worked out twice only, at 10 and at 15 facts, at 1 in 20 (wrong about 1 time in 17). A put-down fact counts as not there. How many have stuck, and in how many sittings, is built first | The comparison itself. The challenge would cut it; that is taste, and it is in the Governor's fourth decision |
| 5 | **The evidence was used past what it says.** S1 compared the most alike sets with the least, taught bare numbers, and says it cannot answer whether this beats going table by table. S20's children judged games, not facts. S6 asks for at least about ten minutes a session, and was cited as a ceiling. S13 found one new among many known worst for the weakest children, and the design had it as best for them | Findings 4 to 9, the parent's page, the ladder's reason and the sources table say what the papers say. Build it is *better* supported than was said (S10, S6). S35, on how many repetitions a fact needs, and S36, on growing gaps, were missing and are in | The look-alike rule and the gaps of 1, 2, 3: cheap, harmless, and now called choices |
| 6 | **He can skip the teaching in a second.** My turn, Flip and I got it are three large buttons in nearly the same place; and with no way to say "I don't know", a guess was the fastest way on | Show me, on an empty box. A right answer moves on by itself. For a fact he knows the phone says only "Yes." | The three taps. The phone asks him one card later, he misses, and he is shown it again; holding the button back would punish the child who is listening |
| 7 | **The proof of the whole design waited behind a list.** The next day's check happened only if he opened the right table by himself, three taps in | A new small story, `check-waits`: the Math door says a check is waiting, and the list's button takes him to it | No reminder or notice outside the app |
| 8 | **Too much before anyone sees it.** The demo came last, after sixteen stories. The plan's own files were short: `pick-unlike` and `learn-writes` could not reach the records without `TimesTables.tsx`, and tests that would break were not named | The whole of learning a fact is steps 1 to 12, then the demo. Files, callers and tests are named as the code is now | The number of stories: seventeen and the demo, one more than before (`check-waits`). What was cut is inside them (row 9) |
| 9 | **Ways not worth building first.** Another way (two small words he will not tap) and the stop at the tenth failure with its two buttons (no made-up child who was trying got there in four weeks) | Both are later stories. From the sixth failure a fact rests a week at a time | Tracing, a beat, songs and picture stories were already later. His father asked for them, so each says what it waits on |
| 10 | **Nothing pays for two minutes.** He loves coins, and a new fact earns none until the next day | Nothing | Paying for an answer seen seconds ago would pay for copying. The sitting itself still pays at its end. If he walks away in the watching week, this is the first thing to look at |
| 11 | **The times were short.** A sitting of two is about 37 taps and a minute of speech, not "under two minutes" | The times are corrected: about two and a half minutes for two facts, up to about four with the day's checks. The tray no longer turns for 3 × 3, where a turn shows nothing | The length: it is what the askings cost |

What the tired child's walk found fine: the flip card, the pad, the day that opens on a fact he knows, a miss with no blame in it, and an end with one large Done.

## Decisions for the Governor

Four. Everything else on this page is the design's own choice, each in one constant or one story, and can be changed without these.

**1. How many new facts at a time.**
- A. Three, every time, as the first-three cards do.
- B. Two to start; three once his own next-day check holds them all; two again after a bad day.
- **Recommended: B.** The guide for children who struggle says one or two; four is the measured number for children who do not; and the one study of it found that the child's own number beat both 2 and 8 (read from the study's summary only). B finds his number, up to three. It costs him nothing if he is a three.

**2. Does a card he marks himself count as knowing?**
- A. No. "I got it" and "Not yet" steer the help he gets. Only an answer the phone checks counts, and only a cold one on another day is proof.
- B. Yes: his "I got it" marks the fact as known.
- **Recommended: A.** Children of his age are poor judges of what they know, and a fact wrongly marked known is a fact that stops being practised. This confirms the epic's provisional line.

**3. Picture stories: spend now, or later?**
- A. Nothing now. Coins and build it are drawn in code and cost nothing. Picture stories are made later, only for the facts the app has measured as not sticking for him: eight Makers and at most twelve stories, about $10 to $30, and his eyes on every picture.
- B. Make the full set now: eight Makers and 21 stories, about $15 to $50, and his eyes on 29 pictures.
- **Recommended: A.** The evidence for picture mnemonics is the weakest of all the ways, the model cannot be trusted with a number, and in a few weeks the app will know which facts need one.

**4. After step 12, stop and watch him for a week, or build straight on?**
- A. Stop. By then Learn is whole: new facts a few at a time, the phone's check, the next day, and your page. Hold the demo, sit by him for a week, then choose from the counting tray, the second way with its comparison, and the ladder.
- B. Build all seventeen, then hold the demo.
- **Recommended: A.** No study has tried this on a child of 8, and a week of him will say more than this page can. It is also where the challenge and the design differ on taste: the challenge would leave out the comparison of the two ways, which will most likely say "no difference to speak of"; the design keeps it, because you asked. A lets you choose after seeing the rest.

The epic's third provisional line, that Learn opened to look one row up still shows the whole table, is kept as it stands and needs no new decision.

## Not in this design

- No picture is made and nothing is spent.
- No tracing, no beat, no listening, no fact triangle: named above, each with what it waits on.
- No card for the rule of a table (anything times 0, anything times 1, the tens): such a fact is shown as its tray, which for 3 × 0 is empty.
- No change to Fill, Drill, Math, Time me, solid, the pieces, the next step or the review schedule.
- No setting for a grown-up to fix the number at once: the app decides, from one constant.
- No bridges for division, addition or subtraction: each family brings its own when it is built.
- No lift into learn-kit: the pure code is written so that it can be moved, and the move is a story of another rig.
- No backup of the meetings (see below).

## Found on the way

Problems seen and not fixed; the Mayor files what he keeps.

- **What Drill and Fill write is not what the path's page says.** `docs/times-tables-path.md` (Mechanics) says they write a mark for each row and never a try. In the code they write no mark, and the first miss of a round writes a try that did not count against the table (`recordFamilyMiss`), so practice can move solid further off.
- **A backup holds none of his maths.** `src/data/import-export.ts` exports no `sf-maths-*` value: a restore on a new phone loses his tables, facts and best times, and would lose the meetings too.
- **CLAUDE.md is full.** It had 8 bytes to spare of its 16,000, so to name this page its line for `docs/motion.md` lost a clause (which that page's own first paragraph says). The line as it was, kept word for word:

```
docs/motion.md # the motion rules (src/look/motion.ts): what moves, how long (named durations and easings held equal to index.css's tokens by a test), reduced motion, pause when hidden, native-feel CSS
```

  The next new page under `docs/` will not fit without another cut.


## Sources

Read marks: **[W]** read whole, **[P]** read in part, **[A]** abstract, index record or someone's summary only, **[N]** not readable (what happened is said). "Whole" and "part" mean a team member read it through the fetch tool or from the publisher's open PDF; the lead re-read S9 and S27 through the fetch tool and re-worked the arithmetic of S1 and of decision 6. The challenge then read S1, S2, S5, S6, S7, S10, S13, S14, S17, S18, S20, S21 and S36 as text taken from the open PDFs, at the passages this page leans on, and added S35 and S36. A finding from an [A] or [N] source is used in this page only where it says so.

| # | Source | Read | What it found | How strong |
|---|---|---|---|---|
| S1 | Dotan & Zviran-Ginat (2022). Elementary math in elementary school: the effect of interference on learning the multiplication table. *Cognitive Research: Principles and Implications*. [open PDF](https://d-nb.info/1280892145/34); [PMC9716515](https://pmc.ncbi.nlm.nih.gov/articles/PMC9716515) | W (the open PDF, by the challenge); the PMC page N (browser check) | Ages 6 to 7, four facts a week, four 20-minute sessions. Weeks of unlike facts: 13.7 points more accurate (d = 0.48). Similarity is the number of digit pairs two facts share over factors and answer (3 × 4 = 12 and 3 × 7 = 21 share three; 8 × 7 = 56 and 8 × 3 = 24 none). The facts were taught as bare numbers; the sets were the extremes (10.8 shared pairs against 1.6); it says it cannot answer whether this beats learning table by table. Free recall weeks later was only about 20 %, and the gain then showed in one test of five | One small within-child experiment, 17 finished of 35, typical children |
| S2 | Pritchard, Heron-Delaney, Malone & MacLeod (2020). The production effect improves memory in 7- to 10-year-old children. *Child Development* 91(3). [PDF](https://uwaterloo.ca/memory-attention-cognition-lab/sites/default/files/uploads/files/cd2020.pdf); [ACU record](https://acuresearchbank.acu.edu.au/item/8x35z/the-production-effect-improves-memory-in-7-to-10-year-old-children) | W (the PDF); the ACU page N (403) | The same whether aloud and silent words were mixed or in blocks. Aloud .84 against silent .68 for words (n = 41), .69 against .54 for non-words (n = 40) | A good experiment; words, immediate recognition, not facts the next day |
| S3 | Burns, Aguilar, Young, Preast, Taylor & Walsh (2019). Comparing the effects of incremental rehearsal and traditional drill. *School Psychology* 34(5). [PubMed](https://pubmed.ncbi.nlm.nih.gov/31045406/); [ERIC](https://eric.ed.gov/?id=EJ1227750) | A (the index records); PubMed N (cookie wall) | 29 low-skilled third and fourth graders: incremental rehearsal retained more than drill, the same per minute; memory explained far more of the result under drill | One small comparison, abstract only |
| S4 | Nelson, Burns, Kanive & Ysseldyke (2013). Comparison of a math fact rehearsal and a mnemonic strategy approach. *J. School Psychology* 51. [record](https://pure.psu.edu/en/publications/comparison-of-a-math-fact-rehearsal-and-a-mnemonic-strategy-appro/) | N (403; PubMed cookie wall) | From a search snippet only: 90 children, rehearsal retained more than the control. Whether it beat the mnemonic is not known here | A randomised trial this page could not read: nothing rests on it |
| S5 | IES / What Works Clearinghouse (2021). Assisting Students Struggling with Mathematics: Intervention in the Elementary Grades. [guide](https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC2021006-Math-PG.pdf); [summary](https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC-PraxGuide-Elementary-Math-Summary-508c.pdf); [page](https://ies.ed.gov/ncee/wwc/PracticeGuide/26) | P (introduction and recommendation 6); the summary W | Timed activities of 1 to 5 minutes, only on what is already learned, with correction at once; never to introduce | An expert panel; its timed-activity recommendation is rated strong over 27 studies, which are wider than first teaching |
| S6 | Gersten et al., IES (2009). Assisting Students Struggling with Mathematics: Response to Intervention. [guide](https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/rti_math_pg_042109.pdf) | P (recommendation 6 and its appendix) | About 10 minutes a session on fact retrieval (a minimum of 10 in the seven studies); "one or two new facts", then "several recently acquired facts", then review; strategies favoured over rote | Rated moderate; the "one or two" is panel opinion |
| S7 | Dunlosky, Greve, Badali, Wissman & Rawson (2023). Successive relearning: a guide for educators. [PDF](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-successive-relearning-dunlosky-greve-badali-wissman-rawson.pdf) | W | Recall until right once, then relearn in two or more later sessions; one unpublished eighth-grade study: nearly 60 % a month later after three relearnings (the 29 % for the others is not in its text); overconfident self-scoring drops items too early | Strong in adults, thin in children |
| S8 | Yale Poorvu Center, [Learning Styles as a Myth](https://poorvucenter.yale.edu/LearningStylesMyth); Pashler, McDaniel, Rohrer & Bjork (2008), [abstract](https://digitalcommons.usf.edu/psy_facpub/1765/); Clinton-Lisell & Litzinger (2024), [Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2024.1428732/full) | P; A; P | No good evidence that matching teaching to a style helps; the 2024 meta-analysis: g = .31, very inconsistent, the pattern a real match needs in 26 % of outcomes | An authoritative review and a meta-analysis; children not analysed apart |
| S9 | Ophuis-Cox, Catrysse & Camp (2023). The effect of retrieval practice on fluently retrieving multiplication facts in an authentic elementary school setting. *Applied Cognitive Psychology* 37. Read as: Barshay, [Hechinger Report, 2023-10-30](https://hechingerreport.org/proof-points-flashcards-prevail-over-repetition-in-memorizing-multiplication-tables/) | The paper N (403); the article W (two members and the lead, through the fetch tool) | 48 second graders, four classes: about 3 right before, about 8 after flash cards with the answer on the back, about 6 after chanting; the lead held a week later (no figures given) | The most direct study, small, known here second-hand |
| S10 | Woodward (2006). Developing automaticity in multiplication facts. *Learning Disability Quarterly* 29. [copy](https://mrbartonmaths.com/resourcesnew/8.%20Research/Fluency/Strategy%20and%20Drills.pdf) | P (method, results, discussion; a copy hosted by a third party) | 58 fourth graders, 15 with learning disabilities: strategies with drill against drill alone; hard facts equal at 64 %, from 30 % with strategies and 41 % without; extended facts and estimation far better with strategies | One trial; the 2009 guide notes its fact results do not survive correction |
| S11 | Codding, Burns & Lukito (2011). Meta-analysis of mathematic basic-fact fluency interventions. [ERIC](https://eric.ed.gov/?id=EJ927934) | A | 17 single-case studies, 55 children: practice with modelling strongest, practice without it negligible | A meta-analysis, abstract only |
| S12 | Burns (2004), drill ratios; Burns (2005), [ERIC](https://eric.ed.gov/?id=EJ727431); Burns et al. (2016), acquisition rate | A (ERIC records and a snippet) | Half or more known items: strong effects. Mean acquisition rate 4.05 new facts (SD 0.71), grades 3 and 4 | Abstracts only; the 2016 children are not shown to be struggling |
| S13 | Wagner (2019). Examination of three practice schedules for single digit math. Thesis, University of Minnesota. [PDF](https://conservancy.umn.edu/server/api/core/bitstreams/0e624080-ce2e-4a66-8566-64afb372ae2e/content) | P (abstract, method, retention results) | 74 children: interleaved and repetitive practice far more efficient than incremental rehearsal; for the weakest quarter interleaving was best and incremental rehearsal worst. The third graders practised addition, the fourth graders multiplication | One thesis |
| S14 | Joseph et al. (2012), cover-copy-compare meta-analysis, [ERIC](https://eric.ed.gov/?id=EJ989747); McCallum & Schmitt (2011), taped problems, [PDF](https://files.eric.ed.gov/fulltext/EJ959019.pdf); McCallum et al. (2006), [ERIC](https://eric.ed.gov/?id=EJ788263); Kleinert et al. (2018), [ERIC](https://eric.ed.gov/?id=EJ1171169); constant time delay (Cybriwsky & Schuster 1990, Koscinski & Gast 1993, Mattingly & Bott 1990), ERIC records | A; W; A; A; A | Each helps acquisition or fluency in small single-case studies, and gains were kept for one to eight weeks where that was checked | Many tiny studies, mostly abstracts |
| S15 | De Visscher & Noël (2014), hypersensitivity to interference. [Europe PMC records](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=AUTH:%22De%20Visscher%20A%22%20AND%20interference&resultType=core&format=json) | A | 23 low-fluency fourth graders more sensitive to interference than 23 matched peers | Consistent, correlational |
| S16 | Karpicke, Blunt, Smith & Karpicke (2014), [PDF](https://learninglab.psych.purdue.edu/downloads/2014/2014_Karpicke_etal_JARMAC.pdf); Karpicke, Blunt & Smith (2016), [Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2016.00350/full) | W; P | Ages 9 to 11 recalled 10 % or less unguided and 74 to 82 % guided; 88 fourth graders: retrieval .55 against .44 | Classroom experiments on text and word lists, older children |
| S17 | Patall, Cooper & Robinson (2008). The effects of choice on intrinsic motivation. *Psychological Bulletin* 134. [PDF](https://selfdeterminationtheory.org/wp-content/uploads/2019/10/2008_PatallCooperRobinson_PsychBulletin.pdf) | W | 41 studies: choice raises motivation (d about .3), learning hardly (d = .10, not significant); three to five options best; a reward cancels it | A solid meta-analysis for motivation |
| S18 | Kratochwill et al. (2010). What Works Clearinghouse single-case design standards, pilot version. [PDF](https://ies.ed.gov/ncee/WWC/Docs/ReferenceResources/wwc_scd.pdf) | W (the current handbook N) | "An alternating treatment design needs five repetitions of the alternating sequence to Meet Standards" | A research standard |
| S19 | Ibaibarriaga, Acha & Perea (2025), handwriting, [PDF](https://www.uv.es/mperea/HandwritingJECP.pdf); Ginns, Hu, Byrne & Bobis (2016), tracing, [news page](https://www.sydney.edu.au/news-opinion/news/2016/01/28/finger-tracing-can-lift-student-performance-in-maths.html) | W; N (a search summary only) | Copying and tracing by hand beat typing for letters and words at age 5; tracing worked examples helped geometry and algebra problems | Small; neither is about arithmetic facts |
| S20 | Eberhart, Murayama, Sakaki & Bryce (2025), [PDF](https://opus.bibliothek.uni-augsburg.de/opus4/files/119878/1-s2.0-S0885201425000206-main.pdf); Mirandola et al. (2018), [Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2018.02253/full) | W; P | 53 children of 6 to 8: confidence tracked performance modestly (r = .36 on a memory-span game, .42 on a game of holding back; no learned facts); primary children more overconfident than secondary | Small and indirect |
| S21 | Gathercole & Alloway (2007). Understanding Working Memory: A Classroom Guide. [PDF](https://calm.mrc-cbu.cam.ac.uk/wp-content/uploads/calm/sites/5/2024/03/WM-classroom-guide.pdf) | W | Children with weak working memory forget instructions, lose their place and abandon tasks; most poor readers are among them | A good expert guide |
| S22 | Rosenshine (2012). Principles of instruction. *American Educator* 36(1). [PDF](https://www.aft.org/sites/default/files/periodicals/Rosenshine.pdf) | W | Small steps, guided practice, a success rate of about 80 % | An influential synthesis, largely correlational |
| S23 | Nielsen Norman Group, children's UX: [usability issues](https://www.nngroup.com/articles/childrens-websites-usability-issues/), [physical development](https://www.nngroup.com/articles/children-ux-physical-development/), [cognition](https://www.nngroup.com/articles/kids-cognition/) | P (the fetch tool's reading of each) | Children skip long instructions, tap easily and drag badly, want targets of about 2 cm, and are confused when sound is blocked | Practitioner testing |
| S24 | Knott & Thaut (2018). Musical mnemonics enhance verbal memory in typically developing children. [Frontiers](https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2018.00031/full) | P | 32 children of 9 to 11: sung lists retained a little better than spoken (11.4 against 8.4 words); total learning the same | Small; word lists |
| S25 | Koponen et al. (2018), derived-fact strategy training. [Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2018.01187/full) | P | 69 children of about 9 with weak fluency: addition fluency rose and held at five months | Quasi-experimental; addition |
| S26 | MDN, [Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) and its [compatibility data](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/SpeechRecognition.json); Kid-Whisper, [arXiv](https://arxiv.org/html/2309.07927v3) | W (through the fetch tool); P | Recognition on Chrome is done on a server; on-device recognition is marked not supported on Chrome for Android or Safari. One benchmark: 21 % word errors on children against 3 % on adults before tuning | Documentation; one benchmark, not a phone browser |
| S27 | Google, [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) (redirects to aistudio.google.com/docs/pricing) | P (the image models, read 2026-12-23 by the play member and by the lead; the page shows no date) | Per 1K image: Gemini 3.1 Flash Lite Image $0.0336 (batch $0.0168); Gemini 3.1 Flash Image $0.067; Gemini 3 Pro Image $0.134. Gemini 2.5 Flash Image, the first "Nano Banana", is to be shut down on 2027-03-15 | The seller's own list prices |
| S28 | Song et al. (2021), maths anxiety, [PDF](https://eprints.whiterose.ac.uk/206218/1/Song%20et%20al.%202021%20Cog%20Dev.pdf); Barshay, [Hechinger Report on drills](https://hechingerreport.org/proof-points-do-math-drills-help-children-learn/) | W; W | 244 children of 7 to 9: weak fluency predicted later anxiety, not the reverse. Whether timing causes anxiety is unsettled | Longitudinal, correlational; journalism |
| S29 | Fyfe & Rittle-Johnson (2015), feedback. [PDF](https://news.vanderbilt.edu/files/FyfeRittleJohnson2015_JEP.pdf) | W | Ages 7 to 10: feedback helped children with no strategy and hurt those who had one | Good experiments on equations, not facts |
| S30 | Cao, Yan, Sana & Carvalho (2025), [PDF](https://par.nsf.gov/servlets/purl/10620812); Franzoi et al. (2025), [Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2025.1632206/full) | W; P | Massed repetition wins on a test given at once (1,589 adults); fifth graders a week later: quizzing 67.7 % against rereading 41.3 % | Adults; one small classroom study |
| S31 | Petersen-Brown et al. (2026), meta-analysis of incremental rehearsal. [record](https://aquila.usm.edu/fac_pubs/22035) | A | Group designs g = 0.86 with an interval from -0.14 to 1.85; less efficient than other drills for delayed retention | A meta-analysis, abstract only |
| S32 | Van de Walle (2004), as cited in `docs/times-tables-path.md` | N (not opened in this session: taken from the path's own citation) | About three seconds is the mark for a fact known by heart | A textbook; the path's own source |
| S33 | Sesame Workshop (2012), [touch guidance for preschoolers](https://joanganzcooneycenter.org/wp-content/uploads/2020/02/SesameWorkshop-2012.pdf); Hirsh-Pasek et al. (2015), [summary page](https://www.psychologicalscience.org/publications/educational-apps.html) | P; A | Tap is the easy gesture and a lifted finger must not fail a drag; apps teach when the child is active and nothing on the screen distracts | Practitioner guidance for younger children; a framework |
| S34 | Picture and pegword mnemonics for multiplication: Wood, Frank & Wacker (1998); Greene (1999); Mastropieri & Scruggs; and the picture-story books the story names ("Times Tables the Fun Way" and its like) | N (no open copy read) | From snippets only: small studies of children with learning disabilities report gains. The research member was asked for the books by name, and no study of them is among what was read | Not read: nothing rests on them |
| S35 | Burns, Ysseldyke, Nelson & Kanive (2015). Number of repetitions required to retain single-digit multiplication math facts for elementary students. *School Psychology Quarterly* 30(3). [ERIC](https://eric.ed.gov/?id=EJ1167980) | A (ERIC, through the fetch tool; the Penn State record N, 403) | 15,402 children of grades 3 to 5: the less skilled needed more repetitions; facts with 4 to 7 needed more than those with 2 and 3; older children needed fewer sessions | Very large, from a practice program's records; the counts are not in the abstract. The study nearest to "how much does it take" |
| S36 | Leonard et al. (2024). Retrieval practice and word learning: does expanding retrieval provide additional benefit? *JSLHR*. [PDF](https://learninglab.psych.purdue.edu/downloads/2024/2024_Leonard_et_al_JSLHR_Expanding_Retrieval.pdf) | P (abstract, introduction) | 28 children of 4 and 5: growing gaps gave more right answers early; at the end and a week later the two schedules were alike | Small; new words, younger children |
