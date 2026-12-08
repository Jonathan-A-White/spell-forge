// src/features/word-lists/list-name.ts — The name a list gets when a photo comes before a name, and when it
// may be replaced by the sheet's own heading (mw-coyi5b9).

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The name a list gets when the parent picks a photo before typing one, e.g. 'Photo list 1 Oct'. */
export function photoListName(date: Date): string {
  return `Photo list ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** True for a name nobody chose: empty, or still the 'Photo list <d> <Mon>' the app gave. Only such a name is replaced by a heading. */
export function isDefaultListName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed === '' || new RegExp(`^Photo list \\d{1,2} (${MONTHS.join('|')})$`).test(trimmed);
}
