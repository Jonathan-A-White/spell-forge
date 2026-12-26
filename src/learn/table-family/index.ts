// src/learn/table-family — A table family: an operation as data (family.ts) and the pure functions that take any family: its facts and their records
// (facts.ts), the order its tables open in (open.ts), its tables as learn-kit tables (grid.ts), its path to solid (path.ts), its set of 10 (sets.ts), its
// timed round (timed.ts), the rules of a new fact's first meetings (meet.ts, docs/make-it-stick.md), which new facts he meets and which known ones stand
// between them (meet-pick.ts) and the sitting that teaches them (meet-sitting.ts; its `answered` is `sittingAnswered` here). Imports learn-kit and nothing of the app
// (docs/kestrel-home.md, What a table family is; docs/maths-graph.md, The table family). The times tables are its first family: src/learn/maths/families/.

export type { FactRules, FamilyFact, FamilyWords, RoundsFamily, TableFamily } from './family.ts';
export {
  FACT_KEEP,
  FAST_RULES,
  allFacts,
  dueCount,
  factKey,
  factLevel,
  factsOfTable,
  fastTime,
  levelCounts,
  noteFact,
  tableFast,
  tableFastCount,
  tableKey,
  tablesOfFact,
} from './facts.ts';
export type { FactAnswer, FactHow, FactKnown, FactLevel, FactRecords } from './facts.ts';
export { allTablesSolid, newestTable, nextTable, openNext, recordTableTry, tidyTables } from './open.ts';
export type { TableTries } from './open.ts';
export { levelsOf, needOf, readFact, tableOf } from './grid.ts';
export type { TableKept } from './grid.ts';
export {
  BITES,
  PATH_RULES,
  allowanceFor,
  holdFromRound,
  isStruggling,
  ladderOf,
  ladderOfFamily,
  markCounts,
  nextOnLadder,
  nextStep,
  pieceSize,
  raiseMark,
} from './path.ts';
export type { Allowance, MarkCounts, PathOptions, PathRules, Piece, RowMark, RowMarks, Step, TablePathState } from './path.ts';
export { SET_POOLS, SET_RULES, factItem, pickSet, poolOf } from './sets.ts';
export type { FactPool, FamilyItem, SetOptions, SetPick, SetPool, SetRules } from './sets.ts';
export { TIMED_RULES, answered, betterRun, currentAsk, paused, resultOf, roundState, shown, startTimed } from './timed.ts';
export type { TimedAsk, TimedRound, TimedRules, TimedRun, TimedState } from './timed.ts';
export { generator, shuffled } from './sets.ts';
export {
  MEET_RULES,
  atOnceNext,
  begun,
  emptyMeets,
  inForToday,
  isCold,
  noteMeeting,
  noteMissed,
  owed,
  settle,
  settled,
  sittingsToday,
  standing,
  stuck,
} from './meet.ts';
export type { Ask, DayOf, FactMeets, MeetRules, Meeting, Meets, Standing, Way } from './meet.ts';
export { alike, knownBetween, pickNew, probablyKnown } from './meet-pick.ts';
export type { BetweenOptions, PickOptions, TableMarks } from './meet-pick.ts';
export { answered as sittingAnswered, marked, nextCard, sittingResult, startSitting } from './meet-sitting.ts';
export type { KnownAsk, Sitting, SittingCard, SittingResult, SittingStart, TaughtFact } from './meet-sitting.ts';
