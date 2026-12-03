// src/features/front-door/front-door-flow.ts — one turn of the front door's talk (Kestrel 13b). What he says goes to the
// tutor-talk grind (grinds/tutor-talk.json) through @voice-kit/talks' turn loop, the talk kept in the kit's Dexie store, the
// request built by tutor-talk-request.ts under its budget. The answer is carried out here: its profile_update folds into the
// learner profile with the turn it came from (getting-to-know.ts), its world opens by id through the registry's one place
// (src/shell/worlds.ts openWorld, over openView), and its times_table opens that table in Drill through the place 'times-table'
// (mw-g2cslw4.7: every tutor link lands in Drill, products blank, never in Learn, which shows them). With no licence no grind
// is called: the flow offers the worlds instead (src/shell/licence-gate.ts). An answer's maker_request becomes the reply's
// `maker`, the offer of the Send button (src/features/requests). The screen (FrontDoor.tsx) speaks and draws what this returns.
import { emptyProfile, valuesOf, type LearnResult } from 'learn-kit/learner';
import { createTalks, defineRegistry, type AskOptions, type MemoryUpdate, type OutgoingPicture, type TalkStore, type TutorStore } from 'voice-kit/talks';
import { createDexieStore } from 'voice-kit/talks/dexie';
import { profileRepo, tutorRepo } from '../../data/repositories';
import { NO_LICENCE_LINE, gateGrind } from '../../shell/licence-gate';
import { openView, openWorld, type ViewId } from '../../shell/worlds';
import { clearPlace, holdPlace } from '../../worlds/maths/times-tables-place';
import type { MakerOffer } from '../requests/file-from-talk';
import { answerOfProblem, guardTalkAnswer } from '../tutor/answer-guard';
import { foldProfileUpdate, turnRef, type ProfileUpdate } from './getting-to-know';
import { buildTutorTalkRequest, type TutorTalkInput, type TutorTalkRequest } from './tutor-talk-request';

/** The IndexedDB database the front door's talks are kept in (the kit's own, beside the app's). */
export const FRONT_DOOR_TALKS_DB = 'spell-forge-talks';

/** The most pictures one message carries: the grind's attachments.max. */
export const FRONT_DOOR_MAX_PICTURES = 3;

/** The worlds the tutor can open (the answer schema's `world`), in the order they are offered. */
export const TALK_WORLDS = ['spelling', 'maths'] as const;
export type TalkWorld = (typeof TALK_WORLDS)[number];

/** A tutor-talk answer (grinds/tutor-talk.answer.schema.json). */
export interface TutorTalkAnswer {
  words: string;
  profile_update?: ProfileUpdate;
  goal_suggestion?: { id: string; why: string };
  world?: TalkWorld;
  /** A times table, 0 to 12, to open in Drill. */
  times_table?: number;
  memory_update?: MemoryUpdate;
  /** The ask the app cannot meet, set when `words` offers to pass it on to the maker. */
  maker_request?: { summary: string };
}

/** The grind: the request and its pictures in, the answer out. A throw keeps nothing of the turn. */
export type TutorTalkSend = (request: TutorTalkRequest, files: OutgoingPicture[]) => Promise<TutorTalkAnswer>;

/** What the app knows besides the talk and the profile, read for each turn (docs/what-the-tutor-is-told.md). */
export type FrontDoorContext = Pick<TutorTalkInput, 'goal' | 'goals' | 'progress' | 'screen'>;

export interface FrontDoorFlowDeps {
  send: TutorTalkSend;
  /** The child talking. */
  profileId: string;
  /** Opens a screen (the app's setView). */
  open: (view: ViewId) => void;
  /** Where the talks are kept; the Dexie store FRONT_DOOR_TALKS_DB when absent. */
  store?: TalkStore & TutorStore;
  context?: () => FrontDoorContext | Promise<FrontDoorContext>;
  /** The clock: Date.now when absent. */
  now?: () => number;
  /** The answers no reply may give away (answer-guard.ts); the answer to his open homework problem on the Tutor screen when absent. */
  answers?: () => Promise<readonly (string | undefined)[]>;
}

export type FrontDoorReply =
  | {
      kind: 'answer';
      /** What the tutor says: shown and spoken. */
      words: string;
      /** The id of the answer's turn, as the learner profile keeps it. */
      turn: string;
      world?: TalkWorld;
      /** The times table opened in Drill; it opens instead of the world when an answer names both. */
      times_table?: number;
      /** Whether the world or the times table opened (a world with no screen yet does not). */
      opened: boolean;
      /** What became of each value of the profile update, in order. */
      learned: LearnResult[];
      goal?: { id: string; why: string };
      /** The tutor's offer to pass an ask on to the maker: his words and the one-line summary; sent only on a tap (src/features/requests). */
      maker?: MakerOffer;
    }
  | { kind: 'offer-worlds'; line: string; worlds: TalkWorld[] };

export interface FrontDoorFlow {
  /** Starts a talk; its id. */
  start(): Promise<string>;
  /** One turn: what he said (and any pictures) to the tutor, the answer carried out. Turns are taken one at a time. */
  ask(talkId: string, message: string, options?: AskOptions): Promise<FrontDoorReply>;
}

/** The view a times table opens on (src/shell/worlds.ts). */
const TIMES_TABLES_VIEW = 'times-tables';

/** The registry of what the front door's tutor may open: a world by its id, and a times table, in Drill, by its number. */
export function frontDoorRegistry(open: (view: ViewId) => void) {
  return defineRegistry({
    places: [
      {
        name: 'world',
        tell: 'opens a world he chose: spelling or math',
        args: { type: 'object', properties: { world: { enum: TALK_WORLDS } }, required: ['world'], additionalProperties: false },
        open: async (args) => {
          const { world } = args as { world: TalkWorld };
          if (!openWorld(world, open)) throw new Error(`${world} has no screen yet`);
        },
      },
      {
        name: 'times-table',
        tell: 'opens one times table, 0 to 12, in Drill, where he answers each fact himself',
        args: { type: 'object', properties: { table: { type: 'integer', minimum: 0, maximum: 12 } }, required: ['table'], additionalProperties: false },
        open: async (args) => {
          const { table } = args as { table: number };
          // Drill, never Learn: Learn shows the products, so no tutor link hands an answer over
          holdPlace({ mode: 'drill', table });
          if (openView(TIMES_TABLES_VIEW, open)) return;
          clearPlace();
          throw new Error('the Times tables screen is not there');
        },
      },
    ],
  });
}

/** The answer to the homework problem he has open on the Tutor screen, worked out on the phone; none when he has none open. */
async function openProblemAnswers(profileId: string): Promise<(string | undefined)[]> {
  const problem = (await tutorRepo.getActiveSession(profileId))?.targetText;
  return problem ? [answerOfProblem(problem)] : [];
}

/** What the flow answers without a licence: the worlds, as pictures, with the gate's one line. */
const offerTheWorlds = (): FrontDoorReply => ({ kind: 'offer-worlds', line: NO_LICENCE_LINE, worlds: [...TALK_WORLDS] });

export function createFrontDoorFlow(deps: FrontDoorFlowDeps): FrontDoorFlow {
  // The kit hands Dexie its `indexedDB` option as given, so an absent one is Dexie's "no IndexedDB" (MissingAPIError), not its own default: name the page's.
  const store = deps.store ?? createDexieStore({ name: FRONT_DOOR_TALKS_DB, indexedDB: globalThis.indexedDB, IDBKeyRange: globalThis.IDBKeyRange });
  const now = deps.now ?? Date.now;
  const registry = frontDoorRegistry(deps.open);
  // the never-the-answer guard: a reply that gives the answer away is a teaching turn before the talk keeps it or he sees or hears it
  const answers = deps.answers ?? (() => openProblemAnswers(deps.profileId));
  const send: TutorTalkSend = async (request, files) => guardTalkAnswer(await deps.send(request, files), await answers());
  let queue: Promise<unknown> = Promise.resolve();

  async function turnOnce(talkId: string, message: string, options?: AskOptions): Promise<FrontDoorReply> {
    // the licence gate: with no licence no grind goes out, and the worlds are offered
    if (!gateGrind().allowed) return offerTheWorlds();

    const profile = await profileRepo.getById(deps.profileId);
    if (!profile) throw new Error(`Profile ${deps.profileId} not found`);
    const context: FrontDoorContext = (await deps.context?.()) ?? { goals: [] };
    const talks = createTalks<TutorTalkRequest, TutorTalkAnswer>({
      store,
      send,
      now,
      maxPictures: FRONT_DOOR_MAX_PICTURES,
      answerText: (answer) => answer.words,
      buildRequest: (input) =>
        buildTutorTalkRequest({
          ...context,
          message: input.message,
          turns: input.turns,
          memory: input.memory,
          pictures: input.pictures.length,
          profile,
          learner: valuesOf(profile.learner ?? emptyProfile()),
        }),
    });

    const { answer, talk, reply, user } = await talks.ask(talkId, message, options);
    const turn = turnRef(talkId, talk.turns.length - 1);
    const learned = answer.profile_update ? (await foldProfileUpdate(deps.profileId, answer.profile_update, turn, reply.at)).results : [];
    // a times table is a place in the math world: it opens instead of the world, never after it
    const table = answer.times_table;
    const opened =
      table !== undefined
        ? (await registry.open('times-table', { table })).ok
        : answer.world
          ? (await registry.open('world', { world: answer.world })).ok
          : false;
    return {
      kind: 'answer',
      words: answer.words,
      turn,
      ...(answer.world ? { world: answer.world } : {}),
      ...(table !== undefined ? { times_table: table } : {}),
      opened,
      learned,
      ...(answer.goal_suggestion ? { goal: { ...answer.goal_suggestion } } : {}),
      ...(answer.maker_request ? { maker: { talkId, words: user.text, summary: answer.maker_request.summary } } : {}),
    };
  }

  return {
    async start() {
      return (await store.create({ title: 'Front door' })).id;
    },
    ask(talkId, message, options) {
      const run = queue.then(() => turnOnce(talkId, message, options));
      queue = run.catch(() => undefined);
      return run;
    },
  };
}
