export function photoSpecs(root?: string): string[]
export function isPhotoReadingFile(path: string, specs?: string[]): boolean
export function shouldRunPhotoSpec(changed: string[] | null, specs?: string[]): boolean
export function changedFiles(git: (args: string[]) => string): string[] | null
