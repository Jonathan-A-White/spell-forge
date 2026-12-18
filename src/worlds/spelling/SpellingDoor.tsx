// src/worlds/spelling/SpellingDoor.tsx: the screen behind the Spelling door (docs/kestrel-home.md section 1 and section 6, "The Spelling door at 360 px").
// It holds everything spelling that today's home holds: the banner (Start Practice, or Start Learning, or Get Started!), the words due today, Learn,
// Quiz, My Words, Progress and Games, each with the words and the line today's home gives it. It counts nothing itself: the caller reads the counts.
// It tells the tutor where he is by counts only, never a word (M37).
import { useMemo } from 'react';
import { DoorCard, RowLink, ScreenHeader } from '../../kit';
import { useReportScreen } from '../../shell/report-screen';
import type { ViewId } from '../../shell/worlds';
import { SPELLING_SCREEN_NAME } from './spelling-report';

export interface SpellingDoorProps {
  /** The words he has met and can practice (today's home's `practiceReady`). */
  practiceReady: number;
  /** The ids of the words due today; the due button opens practice with exactly these. */
  dueIds: readonly string[];
  /** The words he has not yet learned (today's `wordsToLearn`). */
  wordsToLearn: number;
  /** The words of the active lists. */
  activeWords: number;
  /** The active lists. */
  activeLists: number;
  coins: number;
  /** Every word is known, so Games are free. */
  freePlay: boolean;
  onOpen: (view: ViewId, words?: Set<string>) => void;
  onBack: () => void;
}

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);

/** What the tutor is told of the screen: counts, never a word. */
function doorFacts({ practiceReady, dueIds, wordsToLearn, activeWords, activeLists }: SpellingDoorProps): string[] {
  if (activeWords === 0) return ['No spelling words yet; adding the first ones is the next step'];
  const facts = [
    `${activeWords} ${plural(activeWords, 'word', 'words')} on ${activeLists} active ${plural(activeLists, 'list', 'lists')}`,
    `${practiceReady} ${plural(practiceReady, 'word', 'words')} ready to practice`,
    `${wordsToLearn} new ${plural(wordsToLearn, 'word', 'words')} to learn`,
  ];
  if (dueIds.length > 0) facts.push(`${dueIds.length} due today`);
  return facts;
}

export function SpellingDoor(props: SpellingDoorProps) {
  const { practiceReady, dueIds, wordsToLearn, activeWords, activeLists, coins, freePlay, onOpen, onBack } = props;
  const factsKey = doorFacts(props).join('\n');
  useReportScreen(SPELLING_SCREEN_NAME, useMemo(() => factsKey.split('\n'), [factsKey]));

  return (
    <div className="min-h-screen bg-sf-bg">
      <div className="max-w-lg md:max-w-4xl mx-auto px-4 pt-3 pb-6">
        <ScreenHeader title={SPELLING_SCREEN_NAME} onBack={onBack} />
        <div className="space-y-3">
          {activeWords === 0 ? (
            <DoorCard title="Get Started!" next="Add your first spelling words" onOpen={() => onOpen('list-editor')} />
          ) : practiceReady > 0 ? (
            <DoorCard
              title="Start Practice"
              next={`${practiceReady} ${plural(practiceReady, 'word', 'words')} ready to practice`}
              onOpen={() => onOpen('practice')}
            />
          ) : (
            <DoorCard
              title="Start Learning"
              next={`${activeWords} ${plural(activeWords, 'word', 'words')} to learn`}
              onOpen={() => onOpen('learning')}
            />
          )}
          {dueIds.length > 0 && (
            <RowLink title={`${dueIds.length} due today`} onOpen={() => onOpen('practice', new Set(dueIds))} />
          )}
          <div className="grid grid-cols-2 gap-2">
            <RowLink title="Learn" detail={`${wordsToLearn} new ${plural(wordsToLearn, 'word', 'words')}`} onOpen={() => onOpen('learning')} />
            <RowLink title="Quiz" detail="Test yourself" onOpen={() => onOpen('quiz')} />
            <RowLink title="My Words" detail={`${activeLists} active ${plural(activeLists, 'list', 'lists')}`} onOpen={() => onOpen('word-lists')} />
            <RowLink title="Progress" detail={`${practiceReady}/${activeWords} practiced`} onOpen={() => onOpen('progress')} />
          </div>
          <RowLink
            title="Games"
            trailing={freePlay ? 'Free play!' : `${coins} ${plural(coins, 'coin', 'coins')}`}
            onOpen={() => onOpen('practice-games')}
          />
        </div>
      </div>
    </div>
  );
}
