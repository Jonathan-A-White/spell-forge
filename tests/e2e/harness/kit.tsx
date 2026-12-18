// tests/e2e/harness/kit.tsx: a test page for tests/e2e/kit-360.spec.ts (mw-9m54psq.9): each piece of src/kit drawn with long text, so the spec can
// prove nothing scrolls sideways, every button is tall enough and no text is cut at 360 px and at 200 % text. Served by the spec's own vite, never part of the build.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/index.css';

/* eslint-disable react-refresh/only-export-components -- a test page, not an app module */
import { DoorCard, RowLink, ScreenHeader, StatTile } from '../../../src/kit';

const LONG_WORD = 'Supercalifragilisticexpialidocious-and-then-some-more-letters';
const LONG_LINE = 'You know 34 of the 91 times facts and 12 of your 18 spelling words, and three more are due today.';
const noop = () => {};

function TestPage() {
  return createElement(
    'div',
    { className: 'p-4 w-full max-w-lg mx-auto sf-stack', 'data-testid': 'page' },
    createElement(ScreenHeader, {
      title: 'A very long screen title that has to wrap onto a second line at 360 px',
      onBack: noop,
      action: createElement('button', { type: 'button', style: { minHeight: 'var(--sf-tap-target-size, 48px)' }, className: 'px-3 sf-control bg-sf-primary text-sf-primary-text' }, 'Ask'),
      focusOnOpen: true,
    }),
    createElement(DoorCard, { title: 'Spelling', icon: 'Aa', done: LONG_LINE, next: '3 are due today.', onOpen: noop }),
    createElement(DoorCard, {
      title: `Math ${LONG_WORD}`,
      icon: '×÷',
      done: LONG_LINE,
      next: `Next: make ×6 solid. ${LONG_WORD}`,
      note: 'Times tables are in here now.',
      onOpen: noop,
    }),
    createElement(DoorCard, { title: 'Tutor', next: 'Stuck? Show me your homework.', onOpen: noop }),
    createElement(RowLink, { title: '3 due today', onOpen: noop }),
    createElement(RowLink, { title: `Games ${LONG_WORD}`, detail: LONG_LINE, trailing: '7 coins', icon: 'G', onOpen: noop }),
    createElement(
      'div',
      { className: 'grid grid-cols-2 gap-2' },
      createElement(StatTile, { label: 'Streak', value: '3 days', onOpen: noop }),
      createElement(StatTile, { label: 'Coins', value: '7', icon: 'c', onOpen: noop }),
      createElement(StatTile, { label: 'Monster Stable', value: '6 creatures', onOpen: noop }),
      createElement(StatTile, { label: `Games ${LONG_WORD}`, value: LONG_LINE }),
    ),
  );
}

createRoot(document.getElementById('root')!).render(createElement(TestPage));
