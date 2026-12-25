// src/features/about/about-screen.tsx — About: why we credit, then everything Kestrel builds on (mw-vtjxh4.4).

import { useEffect, useState } from 'react';
import { tutorRepo } from '../../data/repositories';
import { FirstLine } from '../../worlds/grown-ups/first-line';
import { CREDITS, NEWTON_ATTRIBUTION, NEWTON_QUOTE, WHY_WE_CREDIT } from './credits';
import { WhatsNewSection, type WhatsNewSectionProps } from './WhatsNewSection';

interface AboutScreenProps extends Omit<WhatsNewSectionProps, 'versionNote'> {
  onBack: () => void;
}

const LINK_CLASS = 'text-sf-primary underline underline-offset-2 break-words';

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
      {children}
    </a>
  );
}

/** How long the tutor's last answer took (M28): a grown-up asking "is it slow?" reads it here, beside the version. */
function LastAnswerTime() {
  const [ms, setMs] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    void tutorRepo
      .lastAnswerMs()
      .then((value) => {
        if (!cancelled) setMs(value ?? null);
      })
      .catch(() => {
        if (!cancelled) setMs(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  if (ms === undefined) return null;
  return <p className="text-sm text-sf-text">{ms === null ? 'No tutor answer yet.' : `Last tutor answer: ${ms} ms`}</p>;
}

export function AboutScreen({ onBack, fetchFn, registration }: AboutScreenProps) {
  return (
    <div className="min-h-screen bg-sf-bg">
      <div className="bg-sf-surface border-b border-sf-border px-4 py-4">
        <div className="max-w-lg md:max-w-4xl mx-auto flex items-center gap-3">
          <button
            onClick={onBack}
            className="sf-tap-both p-2 -ml-2 rounded-lg text-sf-muted hover:text-sf-secondary hover:bg-sf-surface-hover transition-all"
            aria-label="Go back"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-bold text-sf-heading">About &amp; Credits</h1>
        </div>
      </div>

      <div className="max-w-lg md:max-w-4xl mx-auto px-4 py-6 space-y-6">
        <FirstLine>The version, how fast the tutor last answered, and what Kestrel is built on.</FirstLine>
        <section>
          <figure>
            <blockquote className="text-xl font-bold text-sf-heading">&ldquo;{NEWTON_QUOTE}&rdquo;</blockquote>
            <figcaption className="text-sm text-sf-muted mt-1">&mdash; {NEWTON_ATTRIBUTION}</figcaption>
          </figure>
          <p className="text-sm text-sf-text mt-4">{WHY_WE_CREDIT}</p>
        </section>

        <WhatsNewSection fetchFn={fetchFn} registration={registration} versionNote={<LastAnswerTime />} />

        <section>
          <h2 className="text-sm font-bold text-sf-muted uppercase tracking-wider mb-3">Credits</h2>
          <ul className="space-y-3">
            {CREDITS.map((credit) => (
              <li key={credit.name} className="p-4 rounded-xl border-2 border-sf-border bg-sf-surface">
                <p className="font-bold text-sf-text">
                  <ExternalLink href={credit.url}>{credit.name}</ExternalLink>
                </p>
                <p className="text-sm text-sf-text mt-1">{credit.use}</p>
                <p className="text-xs text-sf-muted mt-1">
                  License: <ExternalLink href={credit.licence.url}>{credit.licence.name}</ExternalLink>
                </p>
                <p className="text-xs text-sf-muted mt-1">
                  <span className="font-bold">Changes:</span> {credit.changes}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
