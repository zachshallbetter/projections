// Which font a graph card's label is set in: words in sans, code in monospace.
import type {ComparisonModel} from '@githubnext/projections-renderer-kit'
import type {Entity} from '@githubnext/projections-schemas'
import {codeIn, readsAsProse} from '@githubnext/projections-renderer-sdk/presentation'
import {nameMinimumWords} from './constants.js'

/** A word a name in words is made of: a plain word (`Log`, `upcoming`, `h`) or a number (`6`, `3:00`, `1.5`). */
const nameWord = /^(?:[A-Za-z][a-z]*(?:['’][a-z]+)?|\d+(?:[.:]\d+)?)$/u

/**
 * Whether a label reads as words, not code: prose (`readsAsProse`, the rule the `code-font` check holds text to), or a
 * short name in words, as a task or a schedule is named ("Clean Log Directory", "Every 6 h"): two or more words, the
 * first a capitalized plain word and the rest plain words or numbers, with no code among them (`codeIn`) and no
 * bracket, brace or `=`. So a command (`npm run build`), a query (`SELECT id FROM users`), a constant (`MAX RETRIES`)
 * or an identifier (`ChapterImagesTask`) stays code.
 */
export function readsAsWords(text: string): boolean {
  if (readsAsProse(text)) return true
  if (/[()[\]{}<>=]/u.test(text) || codeIn(text) !== undefined) return false
  const words = text.trim().split(/\s+/u)
  return words.length >= nameMinimumWords && /^[A-Z][a-z]+$/u.test(words[0] ?? '') && words.every(word => nameWord.test(word))
}

/**
 * Whether each card's label is set as words (sans) rather than code (monospace), by `readsAsWords`: "Refresh upcoming
 * and missing episodes" and "Clean Log Directory" are words, `TmdbRefreshUpcomingEpisodes` code.
 * A card is one row of both revisions, so the font is the row's: words only when every revision's label reads as words.
 * A rename from a path to a sentence keeps one font, so a diff card's two names and a crossfade's two labels never
 * differ in font. An entity the model has no row for is read by its own label.
 */
export function labelsInWords(model: Pick<ComparisonModel, 'entities' | 'entityRow'>): (entity: Entity) => boolean {
  const rows = new Map(model.entities.map(row => [row.id, row]))
  const words = new Map(
    model.entities.map(row => [row.id, [row.before, row.after].every(side => side === undefined || readsAsWords(side.label))]),
  )
  return entity => {
    const id = model.entityRow.after.get(entity.id) ?? model.entityRow.before.get(entity.id) ?? entity.id
    return rows.has(id) ? words.get(id) === true : readsAsWords(entity.label)
  }
}
