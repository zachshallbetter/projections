// The dependency-injection renderer's sizes, thresholds and limits, each named and documented in one place.

/**
 * Cards a composition draws at most, of both revisions together (`diCap`). Only these are laid out, routed and measured,
 * so a container of thousands of registrations costs what this many cards cost; the host's table presents the complete
 * model.
 */
export const diUnitLimit = 400

/**
 * A card that lists its registrations (`listsRegistrations`) draws one row per registration, in card units: each row is
 * its implementation's name, then its lifetime pill (the kit's `textPill`) `pillLine` below the name's last baseline
 * (the name's descent, a gap and the pill's ascent); the next row's name is `step` below the row's last baseline, with
 * a rule `rule` below it, between the row and the next name. The resolved row's note sits `noteGap` after its pill, and
 * a changed row's status line (the kit's `SvgChangeStatus`) at the line's right, at least `statusGap` from the pill or
 * the note. `bandPad` is how far a row's band (its hit area and tint) reaches above its name's cap height.
 */
export const registrationRowMetrics = {pillLine: 18, step: 26, rule: 10, noteGap: 8, statusGap: 12, bandPad: 6}

/** What the resolved registration's row says beside its pill: a single injection (`GetService<T>`) resolves the last. */
export const resolvedNote = 'Resolved (last wins)'

/** The emphasis below which a change mark is not drawn: the host's highlighting is off, or has not reached it yet. */
export const markVisible = 0.01

/**
 * Why a transition card that lists registrations is drawn in a form both revisions share (the kit's `unionFormMark`):
 * it lists them in either revision if either has several, as tall as the taller revision's rows, so it never changes
 * form or size while scrubbing, and a registration's row moves rather than jumps.
 */
export const listingUnionForm =
  "A service registered more than once in either revision lists its registrations in both, as tall as the taller revision's rows, so its card never changes form or size while scrubbing."

/**
 * How a reordered registration's row moves (`listing-transition.ts`): over its link's step, it fades out at its old
 * place over the first `fade` of the step's move window, the rooms of its two places swap over the middle, and it fades
 * in at its new place over the last `fade`. It is never drawn while it passes the rows between, so none overlaps it.
 */
export const reorderShares = {fade: 0.2}

/**
 * Units a composition has, of both revisions together, above which it groups them by module and folds every unchanged
 * module into one card (`foldModules`, deck decision 2026-12-08-large-di-legibility): 150 cards is about a screen of
 * them at the kit's opening floor, where a layered drawing still reads as a picture rather than a wall.
 */
export const diFoldThreshold = 150

/**
 * Cards a composition grouped by module draws at most (`foldModules`): when the units near its changes are more, a large
 * refactor, no fold makes it a picture to read at a glance, and its arrows between modules, each routed round the
 * frames it passes, would cost far more than the layered composition's, so it is drawn as before, capped (`diCap`).
 * The threshold's size, about a screen of cards at the kit's opening floor.
 */
export const diGroupLimit = diFoldThreshold

/** The prefix of a folded module's card ID, which no extraction's entity ID has (it isn't a `kind:` ID). */
export const diFoldPrefix = 'fold:'

/**
 * A module's frame around its cards, in card units: `pad` from the cards to its edge on every side but the top, where
 * its label's band is `header` tall; modules are `gap` apart, room for the arrows that run between them.
 */
export const moduleFrameMetrics = {pad: 16, header: 32, gap: 48}

/**
 * The shape modules are packed into (`layoutDiGroups`), width over height: a little wider than tall, as a screen and
 * the image `--png` draws are, so a container of many modules is a block of them rather than a column or a strip.
 */
export const moduleShelfAspect = 1.6

/**
 * A folded module's card's stack, how far it shows behind the card, down and right, in card units; and where an open
 * module's frame label sits in its band, from the frame's top left: the kit's compound boundary heading's.
 */
export const foldStackOffset = 6
export const moduleFrameLabel = {x: 16, baseline: 22}

/**
 * Room round a composition's cards and frames inside the stage's own padding, in card units, and the box it fits
 * when it has no cards.
 */
export const compositionMargin = 28
export const emptyComposition = {x: 0, y: 0, width: 960, height: 420}

/** How far in from the stage's edge a transition that opens at the text floor places its top-left card, in card units. */
export const openingInset = 12
