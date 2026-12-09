// Where each open module's frame is drawn (see `foldModules`): around the cards drawn for its units, as placed.
import {moduleFrameMetrics} from './constants.js'

/** A card's box: its left and top edges, width and height. */
export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** An open module's frame: its name and its box, the label's band at its top. */
export interface ModuleFrame extends Box {
  module: string
  /** The card ID of the fold that opened it, when the person opened a folded module, which folds it again. */
  fold?: string | undefined
}

/**
 * Each of `groups`' frames: the box round its cards' `boxes`, `moduleFrameMetrics.pad` out from them, and the label's
 * band (`header`) above them. A module none of whose cards is drawn has no frame. `opened` names the modules the
 * person opened, by the fold card that opens each.
 */
export function moduleFrames(
  groups: ReadonlyMap<string, readonly string[]>,
  boxes: ReadonlyMap<string, Box>,
  opened: ReadonlyMap<string, string> = new Map(),
): ModuleFrame[] {
  const {pad, header} = moduleFrameMetrics
  return [...groups].flatMap(([module, ids]) => {
    const drawn = ids.flatMap(id => boxes.get(id) ?? [])
    if (!drawn.length) return []
    const left = Math.min(...drawn.map(box => box.x)) - pad
    const top = Math.min(...drawn.map(box => box.y)) - header
    const right = Math.max(...drawn.map(box => box.x + box.width)) + pad
    const bottom = Math.max(...drawn.map(box => box.y + box.height)) + pad
    return [{module, fold: opened.get(module), x: left, y: top, width: right - left, height: bottom - top}]
  })
}
