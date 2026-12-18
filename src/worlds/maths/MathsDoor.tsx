// src/worlds/maths/MathsDoor.tsx: the screen behind the Math door (docs/kestrel-home.md section 2 "The Math door" and section 6, "The Math door at 360 px").
// "Start Math" with the door's next line, which opens Math; "Tables" with one row for each family of the prop, in its order, each opening the family's view;
// then Games with his coins. It names no family: the rows come from `families`, and a new family is a row with no change here. It reads the child's keep, facts
// and place when it opens (family-door.ts), and tells the tutor where he is.
import { useEffect, useState } from 'react';
import { DoorCard, RowLink, ScreenHeader } from '../../kit';
import type { MathsFamily } from '../../learn/maths';
import { useReportScreen } from '../../shell/report-screen';
import type { ViewId } from '../../shell/worlds';
import { readDoorLines, type DoorLines } from './family-door';
import { MATHS_SCREEN_NAME } from './maths-report';

export interface MathsDoorProps {
  profileId: string;
  /** The table families to list, in order: the registry. */
  families: readonly MathsFamily[];
  coins: number;
  /** Every word is known, so Games are free. */
  freePlay: boolean;
  onOpen: (view: ViewId) => void;
  onBack: () => void;
}

const FACTS = ['Choosing what to do'];

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);

/** A family's view is a plain string in src/learn, which imports nothing of the shell; a test holds that it is a view. */
const viewOf = (family: MathsFamily): ViewId => family.view as ViewId;

export function MathsDoor({ profileId, families, coins, freePlay, onOpen, onBack }: MathsDoorProps) {
  useReportScreen(MATHS_SCREEN_NAME, FACTS);
  const [lines, setLines] = useState<DoorLines | null>(null);
  useEffect(() => {
    let alive = true;
    void readDoorLines(profileId, families).then((read) => {
      if (alive) setLines(read);
    });
    return () => {
      alive = false;
    };
  }, [profileId, families]);

  return (
    <div className="min-h-screen bg-sf-bg">
      <div className="max-w-lg md:max-w-4xl mx-auto px-4 pt-3 pb-6">
        <ScreenHeader title={MATHS_SCREEN_NAME} onBack={onBack} />
        {lines && (
          <div className="space-y-3">
            <DoorCard title="Start Math" done={lines.start.done} next={lines.start.next} onOpen={() => onOpen('maths-home')} />
            {families.length > 0 && (
              <section aria-labelledby="maths-door-tables" className="space-y-2">
                <h2 id="maths-door-tables" className="text-sf-heading sf-heading text-lg">
                  Tables
                </h2>
                {families.map((family, at) => {
                  const line = lines.families[at];
                  return (
                    <RowLink
                      key={family.id}
                      title={family.words.name}
                      icon={family.sign}
                      detail={[line?.done, line?.next].filter(Boolean).join(' ')}
                      onOpen={() => onOpen(viewOf(family))}
                    />
                  );
                })}
              </section>
            )}
            <RowLink
              title="Games"
              trailing={freePlay ? 'Free play!' : `${coins} ${plural(coins, 'coin', 'coins')}`}
              onOpen={() => onOpen('practice-games')}
            />
          </div>
        )}
      </div>
    </div>
  );
}
