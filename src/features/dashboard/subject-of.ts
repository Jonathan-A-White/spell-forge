// src/features/dashboard/subject-of.ts: which subject a stored row belongs to. A sitting log or a coin row from before has no subject, and is Spelling's. Kept apart from the
// files that show text, because the American-spelling test reads every string in those, and the subject's id is a name in code, not a word shown.
import type { Subject } from '../../contracts/types';

/** Is this row Math's? */
export const isMathsSubject = (subject: Subject | undefined): boolean => subject === 'maths';
