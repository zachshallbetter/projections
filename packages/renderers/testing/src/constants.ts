// The testing package's sizes, named once.

/**
 * The frames `stage-overflow` measures, CSS px: a desktop window (Playwright's Desktop Chrome) and the renderer gallery's
 * stage beside its list of examples and its notes at a 1440px window.
 */
export const stageOverflowWidths: readonly number[] = [1280, 748]
/** How many characters of a value a report shows before the separator it is about (`…References|,`). */
export const separatorContext = 12
/** CSS px a box's content may run past its width, from rounding, before the box counts as cutting it short. */
export const overflowSlack = 0.5
/** The stage padding, CSS px, when the host sends no `stage-inset`: the kit's (`--projections-space-3`). */
export const stagePaddingFallback = 12
/** CSS px of rounding an edge or a scroll length may take before it counts as reaching the frame or scrolling. */
export const frameSlack = 1
/** The frame height, CSS px, `stage-frame` measures in: a pane a host sizes, as `opens-fitted` opens in. */
export const stageFrameHeight = 650
/** ms the host's selection takes to reach a renderer and be revealed: the SDK reveals it on the next frame. */
export const revealWait = 100
