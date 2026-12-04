// src/learn/solid-rule.ts — The one place a node's solid rule ('right of the last `of` tries') is read, for both subjects. The rule's shape is the same in
// spelling and maths (SolidRule in each subject's items.ts), so this takes it structurally. Data and pure code: no screen, no storage.

/** A solid rule: `right` of the child's last `of` tries right. */
export interface TriesRule {
  right: number;
  of: number;
}

/** How many of the last `of` tries (oldest first, as the keeps hold them) are right. */
export function rightsInWindow(tries: readonly boolean[], rule: TriesRule): number {
  return tries.slice(-rule.of).filter(Boolean).length;
}

/** Is the node solid by its rule: `right` of its last `of` tries right? Fewer tries than `of` are held to the same `right`. */
export function triesSolid(tries: readonly boolean[], rule: TriesRule): boolean {
  return rightsInWindow(tries, rule) >= rule.right;
}
