// src/worlds/grown-ups/new-facts-words.ts: what a grown-up reads of the facts Learn has taught (docs/make-it-stick.md, decision 6 and screen 9), each line a function of
// counts. Counts only: no per cent sign, and no word about a kind of learner. A line with nothing true to say is undefined and is not drawn.

/** How many sittings a fact must have had for the one with the most to be named. */
export const MANY_SITTINGS = 3;

const sittingsOf = (n: number): string => `${n} ${n === 1 ? 'sitting' : 'sittings'}`;

/** '14 met. 11 were still there the next day.' While none of them has had its next day (`checked` 0), only how many were met: it says nothing of a day not come. */
export function metLine(met: number, checked: number, there: number): string {
  const first = `${met} met.`;
  return checked === 0 ? first : `${first} ${there} ${there === 1 ? 'was' : 'were'} still there the next day.`;
}

/** '6 have stuck: right a week after he was last shown them.'; no line while none has. */
export function stuckLine(stuck: number): string | undefined {
  if (stuck === 0) return undefined;
  return `${stuck} ${stuck === 1 ? 'has' : 'have'} stuck: right a week after he was last shown ${stuck === 1 ? 'it' : 'them'}.`;
}

/**
 * 'Most took 1 sitting. 7 × 8 has had 4.': `usual` is the commonest number of sittings of the facts that have stuck (absent while none has), `most` the fact with the most,
 * named from `MANY_SITTINGS` on. Without the first part the count says what it counts: '7 × 8 has had 4 sittings.'
 */
export function sittingsLine(usual: number | undefined, most: { fact: string; sittings: number } | undefined): string | undefined {
  const first = usual === undefined ? undefined : `Most took ${sittingsOf(usual)}.`;
  if (most === undefined || most.sittings < MANY_SITTINGS) return first;
  return first === undefined ? `${most.fact} has had ${sittingsOf(most.sittings)}.` : `${first} ${most.fact} has had ${most.sittings}.`;
}

/** The last line, always. */
export const SIT_BY_HIM = 'He says each fact out loud and the phone does not listen. Sit by him for a sitting now and then.';
