// src/worlds/maths — The Maths world: the flow over the maths graph (maths-flow.ts), where its place is kept (maths-store.ts), the forms a problem is put in (drill-forms.ts) and the screen (MathsWorld.tsx).

export { MathsWorld } from './MathsWorld.tsx';
export type { MathsWorldProps } from './MathsWorld.tsx';
export { MathsDoor } from './MathsDoor.tsx';
export type { MathsDoorProps } from './MathsDoor.tsx';
export { IDLE_LOOK_MS, MATHS_SCREEN_NAME, screenReport } from './maths-report.ts';
export type { ScreenReport } from './maths-report.ts';
export {
  DEFAULT_SET_POOL,
  GROWN_UP,
  TYPE_FORM,
  createMathsFlow,
  familiesOpen,
  focusOf,
  focusedFamily,
  mathsForms,
  placeAt,
  redoPlacement,
  setFocus,
  setOpenTables,
  setPoolOf,
  setSetPool,
  setTiming,
  timingOn,
  triesSolid,
} from './maths-flow.ts';
export type { PlaceAtDeps, MathsAnswer, MathsFlow, MathsFlowDeps, MathsQuestion, MathsRound, MathsSetRound, MathsStage } from './maths-flow.ts';
export { memoryKeep, storageGraphStore, storageKeep } from './maths-store.ts';
export type { MathsKept, MathsKeep, TablePath } from './maths-store.ts';
export { addHeldPieces, markRows, readTablePath, tablePathOf, withHeld, withMarks } from './table-path-store.ts';
export { MATHS_FORM_IDS, askForms, canDo, formFor, openForm, spokenAnswer } from './drill-forms.ts';
export type { AskForm, AskProps, MathsFormId } from './drill-forms.ts';
export { memoryFactStore, noteAnswers, noteRun, storageFactStore } from './fact-store.ts';
export type { FactChange, FactStore, FactsKept, TableTimes, TimedRun } from './fact-store.ts';
export { dayOf } from './learn-cards.ts';
export { changeMeets, memoryMeetStore, storageMeetStore } from './meet-store.ts';
export type { MeetStore } from './meet-store.ts';
export { answerEarnings, factChanged, madeFastLabel, madeSolidLabel, owedEarnings, payEarnings, sittingEarning } from './maths-earnings.ts';
export type { Happened, Held, MathsEarn } from './maths-earnings.ts';
export { FocusSwitch } from './focus-switch.tsx';
export type { Focus } from './focus-switch.tsx';
export type { SetAim } from './set-words.ts';
