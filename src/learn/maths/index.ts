// src/learn/maths — The maths graph: nodes, items and the grade bands, data and pure code with no screen (docs/maths-graph.md).

export { COMPETITION_NODES, MATHS_NODES, mathsGraph, nodesInBand } from './graph.ts';
export {
  GRADE_BANDS,
  ITEM_SPAN,
  MIN_ITEMS,
  bandLevel,
  checkAnswer,
  itemAt,
  makeProblems,
  mathsNode,
  nodeProblems,
  problemKey,
  wrongAnswerFor,
} from './items.ts';
export type { GradeBand, MadeProblem, MathsItem, MathsNode, SolidRule } from './items.ts';
export { NUMBER_NODES } from './nodes-number.ts';
export { ALGEBRA_NODES, HEART_OF_ALGEBRA, PASSPORT_TO_ADVANCED_MATH } from './nodes-algebra.ts';
export { OPERATION_NODES, PROBLEM_SOLVING_AND_DATA_ANALYSIS } from './nodes-operations.ts';
export { ADDITIONAL_TOPICS_IN_MATH, GEOMETRY_NODES } from './nodes-geometry.ts';
export { DATA_NODES } from './nodes-data.ts';
export { AMC_TOPICS, COMPETITION_THEORY_NODES } from './nodes-competition.ts';
export { COMPETITION, MATHS_GOALS, PROBLEM_KIND_NODES, SAT_DOMAINS, SAT_MATHS_800, mathsScaffold } from './goals.ts';
export type { Operation, ProblemKind, ProblemKindNode } from './goals.ts';
export { MATHS_FAMILIES, TIMES } from './families/index.ts';
export type { MathsFamily } from './families/index.ts';
export {
  ALL_TABLES,
  FACTS_PER_TABLE,
  SCHOOL_ORDER,
  TIMES_TABLES,
  allTablesSolid,
  newestTable,
  nextTable,
  openNext,
  recordTableTry,
  tidyTables,
  timesFact,
  timesItem,
} from './times-tables.ts';
export type { TableTries } from './times-tables.ts';
export { factOf, tableLevels, tableNeed, timesTable } from './times-table-grid.ts';
export type { TableKept } from './times-table-grid.ts';
export {
  BITES,
  LADDER,
  PATH_RULES,
  allowanceFor,
  holdFromRound,
  isStruggling,
  ladderOf,
  markCounts,
  nextOnLadder,
  nextStep,
  pieceSize,
  raiseMark,
  rightsToSolid,
} from './times-table-path.ts';
export type { Allowance, MarkCounts, PathOptions, Piece, RowMark, RowMarks, Step, TablePathState } from './times-table-path.ts';
export {
  ALL_FACTS,
  FACT_KEEP,
  FAST_RULES,
  dueCount,
  factKey,
  factLevel,
  factsOfTable,
  fastTime,
  levelCounts,
  noteFact,
  tableFast,
  tableFastCount,
} from './times-facts.ts';
export type { FactAnswer, FactHow, FactKnown, FactLevel, FactRecords, FactRules } from './times-facts.ts';
export { SET_POOLS, SET_RULES, factItem, pickSet, poolOf } from './times-sets.ts';
export type { FactPool, SetOptions, SetPick, SetPool, SetRules } from './times-sets.ts';
export { TIMED_RULES, answered, betterRun, currentAsk, paused, resultOf, roundState, shown, startTimed } from './timed-round.ts';
export type { TimedAsk, TimedRound, TimedRules, TimedRun, TimedState } from './timed-round.ts';
