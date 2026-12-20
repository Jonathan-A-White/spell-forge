export function isPhotoReadingFile(path: string): boolean
export function shouldRunPhotoSpec(changed: string[] | null): boolean
export function changedFiles(git: (args: string[]) => string): string[] | null
