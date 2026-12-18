// src/learn/table-family — A table family: an operation as data (family.ts) and the pure functions that take any family: its facts and their records
// (facts.ts), the order its tables open in (open.ts) and its tables as learn-kit tables (grid.ts). Imports learn-kit and nothing of the app
// (docs/kestrel-home.md, What a table family is; docs/maths-graph.md, The table family). The times tables are its first family: src/learn/maths/families/.

export type { FactRules, FamilyFact, FamilyWords, TableFamily } from './family.ts';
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
