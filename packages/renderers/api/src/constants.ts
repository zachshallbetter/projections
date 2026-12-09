// Named sizes, thresholds, limits and timings of this package (docs/maintainers/linting.md#rules-of-our-own).

// model.ts

/** Most declarations a list draws: past it, every change and the declarations containing it, then the rest up to it, so only unchanged declarations are left out (kit `listCap`). */
export const declarationLimit = 500
/**
 * Above this many rows drawn, a list is compact: a nested declaration is named by its qualified name on one line rather
 * than its label with its qualified name under it, and rows are closer, so a long list of operations or properties
 * stays readable at a glance.
 */
export const compactRows = 30

// overload-merge.ts

/** Two overloads at least this alike (`tokenSimilarity`) are one overload changed, rather than one removed and one added. */
export const overloadSimilarity = 0.5
/** Above this many pairs of overloads that changed, or token pairs between them, they are matched by equality alone. */
export const overloadBudget = 10_000
/** Above this many token pairs across two lists of overloads (tokens before × tokens after), they are matched by equality alone. */
export const similarityBudget = 2_000_000

// signature-view.tsx

/** Above this many changed fields, a row lists these and counts the rest. */
export const dataChangeLimit = 6

// tokens.ts

/** Above this many token pairs two texts are compared as wholes. */
export const tokenBudget = 250_000

// names.ts

/** The most times a readable ID is percent-decoded: an ID nests others, each encoded once more than the one around it. */
export const mostIdDecodings = 8

// start-cut.tsx

/**
 * How much wider than its box, in CSS pixels, text may measure and still fit it: a box as wide as its text, as the name
 * column is for its longest name, measures a fraction of a pixel narrower or wider than the text it was sized from.
 */
export const startCutTolerance = 0.5
