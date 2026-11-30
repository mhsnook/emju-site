import { join } from 'node:path'

export const demosDir = join(import.meta.dirname, '../..')
export const siteDir = join(demosDir, '..')
export const cacheDir = join(demosDir, '.cache')
/** Where the site serves a demo's published build from: `/demo/<id>/`. */
export const publishedDir = (id: string) => join(siteDir, 'public/demo', id)
