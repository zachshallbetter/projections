const graphemes = new Intl.Segmenter(undefined, {granularity: 'grapheme'})

/** Offsets in UTF-16 code units at which text may break without splitting a grapheme. */
export function graphemeBoundaries(text: string): number[] {
  return [...Array.from(graphemes.segment(text), segment => segment.index), text.length]
}
