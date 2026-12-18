// src/shell/HatchMoment.tsx: a creature that is done shows its pack opening wherever he is (docs/kestrel-home.md, 'Where he sees it'). The Shell draws it: it listens for
// `reward:earned` on the bus and, when the earning finished a creature, shows PackOpening in a dialog on the top layer. Never while a round is running: a screen in the
// middle of one says so (useHoldPacks), and the screens that ask (the old practice screens) are held by their view; the pack waits for the sitting's end card, or for him to be
// on a screen that asks nothing. Closing it (Collect, Escape or the phone's Back) leaves him where he was. Motion follows docs/motion.md: it arrives with the app's arrival
// animation, and under reduced motion with none.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CompletedCreature, EventBus } from '../contracts/types';
import { PackOpening } from '../features/rewards/pack-opening';
import { usePacksHeld } from '../features/rewards/hatch-hold';
import { reducedMotion } from '../look';
import type { ViewId } from './worlds';

/** The screens whose round the Shell cannot see into: a pack waits there until he is on another screen. */
const ASKING_VIEWS: readonly ViewId[] = ['practice', 'practice-games', 'quiz', 'learning'];

export interface HatchMomentProps {
  /** The screen he is on. */
  view: ViewId;
  /** Where `earn` says what it paid (src/shell/services.ts). */
  bus: EventBus;
}

export function HatchMoment({ view, bus }: HatchMomentProps) {
  const [waiting, setWaiting] = useState<CompletedCreature[][]>([]);
  const held = usePacksHeld();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(
    () =>
      bus.on('reward:earned', (event) => {
        if (event.type !== 'reward:earned') return;
        const pack = event.payload.packEarned;
        if (event.payload.creatureCompleted && pack && pack.length > 0) setWaiting((all) => [...all, pack]);
      }),
    [bus],
  );

  const showing = waiting.length > 0 && !held && !ASKING_VIEWS.includes(view) ? waiting[0] : undefined;
  const collect = useCallback(() => setWaiting((all) => all.slice(1)), []);
  const key = showing?.map((creature) => creature.id).join('|');

  // The dialog opens on the top layer, with the page under it inert, and is shut again before it is taken out
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el || !showing) return undefined;
    if (!el.open) {
      if (typeof el.showModal === 'function') el.showModal();
      else el.setAttribute('open', '');
    }
    return () => {
      if (el.open) el.close();
    };
  }, [key, showing]);

  if (!showing) return null;
  const still = reducedMotion();
  return (
    <dialog
      ref={dialog}
      key={key}
      data-hatch
      data-motion={still ? 'none' : 'full'}
      aria-label="Pack opened"
      className={`fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-0 ${still ? '' : 'animate-sf-arrive'}`.trim()}
      onCancel={(event) => {
        event.preventDefault();
        collect();
      }}
    >
      <PackOpening pack={showing} onDone={collect} />
    </dialog>
  );
}
