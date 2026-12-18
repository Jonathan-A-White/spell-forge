// src/worlds/grown-ups/parent-screen.tsx — The Grown-ups screen, behind the PIN gate (src/features/tutor/parent-gate.tsx): 'This week'
// and 'Sessions' are filled (mw-kuy7rx.3), a session line opens its page (mw-kuy7rx.4), 'Tutor settings' is
// filled (mw-kuy7rx.8), and so are 'Notes for the tutor' (mw-kuy7rx.11) and 'Ask the tutor' (mw-kuy7rx.13).

import { useState } from 'react';
import { AskTheTutor } from '../../features/tutor/ask-the-tutor';
import type { ParentAskDeps } from '../../features/tutor/parent-ask-flow';
import { ParentSessionPage } from '../../features/tutor/parent-session-page';
import { TutorNotes } from '../../features/tutor/tutor-notes';
import { TutorSettings } from '../../features/tutor/tutor-settings';
import type { Profile } from '../../contracts';
import { FirstLine } from './first-line';
import { HowIsItGoing } from './HowIsItGoing';
import { Licence } from './Licence';
import { ParentSessions, ParentThisWeek } from './parent-sessions-view';
import { useWorldProgress } from './world-progress';
import { FamilyRow } from './times-tables-row';
import { MATHS_FAMILIES, type MathsFamily } from '../../learn/maths';
import { WhereToStart } from './where-to-start';

export interface ParentScreenProps {
  profileId: string;
  onBack: () => void;
  /** The profile's settings changed here (Tutor settings): the Tutor screen keeps its own copy. */
  onProfileChange?: (profile: Profile) => void;
  /** The seams Ask the tutor runs on; the real grist client when absent. */
  deps?: ParentAskDeps;
  /** The table families, one row for each ('Math: Times tables'); the registry (MATHS_FAMILIES) when absent. */
  families?: readonly MathsFamily[];
}

export function ParentScreen({ profileId, onBack, onProfileChange, deps, families = MATHS_FAMILIES }: ParentScreenProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const progress = useWorldProgress(profileId);
  return (
    <div className="min-h-screen bg-sf-bg">
      <div className="bg-sf-surface border-b border-sf-border px-4 py-3">
        <div className="max-w-lg md:max-w-4xl mx-auto flex items-center gap-3">
          <button
            onClick={onBack}
            className="px-3 sf-control text-sf-heading font-bold hover:bg-sf-surface-hover"
            style={{ minHeight: 'var(--sf-tap-target-size)' }}
          >
            <span aria-hidden="true">&larr; </span>Back
          </button>
          <h1 className="text-xl sf-heading text-sf-heading">Grown-ups</h1>
        </div>
      </div>
      <div className="max-w-lg md:max-w-4xl mx-auto px-4 py-5 sf-stack">
        {openId ? (
          <ParentSessionPage sessionId={openId} onBack={() => setOpenId(null)} />
        ) : (
          <>
            <FirstLine>How your child is getting on, and how to help the tutor help them.</FirstLine>
            {progress && <HowIsItGoing {...progress} inside />}
            <WhereToStart profileId={profileId} />
            {families.map((family) => (
              <FamilyRow key={family.id} family={family} profileId={profileId} />
            ))}
            <ParentThisWeek profileId={profileId} />
            <ParentSessions profileId={profileId} onOpen={setOpenId} />
            <AskTheTutor profileId={profileId} deps={deps} />
            <Licence />
            <TutorSettings profileId={profileId} onProfileChange={onProfileChange} />
            <TutorNotes profileId={profileId} onProfileChange={onProfileChange} />
          </>
        )}
      </div>
    </div>
  );
}
