// A large container's layout by module (see `foldModules`): each open module laid out on its own, in a frame, and the
// folded modules' cards with the units in no module laid out together, unframed; the blocks packed into shelves.
import {compareIds} from '@githubnext/projections-renderer-kit'
import {moduleFrameMetrics, moduleShelfAspect} from './constants.js'
import {diMetrics} from './geometry.js'
import {layoutDiModel, type DiPosition} from './layout.js'
import type {DiModel} from './model.js'
import type {DiArrow} from './wrap-gaps.js'

/** One block of the layout: its units laid out on their own (`layoutDiModel`). */
interface Block {
  positions: Map<string, DiPosition>
  /** Its cards' extent around its own origin, card centres to card edges. */
  left: number
  right: number
  bottom: number
  /** How many rows it has. */
  rows: number
}

function block(model: DiModel, ids: readonly string[], height: number, arrows: readonly DiArrow[]): Block {
  const members = new Set(ids)
  const inside = <T extends {from: string; to: string}>(item: T) => members.has(item.from) && members.has(item.to)
  const positions = layoutDiModel(
    {units: model.units.filter(unit => members.has(unit.id)), links: model.links.filter(inside)},
    height,
    arrows.filter(inside),
  )
  const placed = [...positions.values()]
  return {
    positions,
    left: Math.min(...placed.map(position => position.x)) - diMetrics.width / 2,
    right: Math.max(...placed.map(position => position.x)) + diMetrics.width / 2,
    bottom: Math.max(...placed.map(position => position.y)) + height,
    rows: Math.max(...placed.map(position => position.depth)) + 1,
  }
}

/**
 * The layout of a container grouped by module: each of `groups`' modules laid out on its own (`layoutDiModel`, with
 * the arrows inside it), the module with the most units first, then by name; and every other unit of `model` (the
 * folded modules' cards and the units in no module) laid out together after them. The blocks are packed left to right
 * into shelves about `moduleShelfAspect` times as wide as they are tall in all, each block's cards set in by its
 * frame's padding and below its label's band (`moduleFrameMetrics`), so a frame drawn around them never overlaps
 * another's. A shelf's rows take the next depths, so each card's `depth` is its row from the top of the whole
 * composition, as the cards' heights and the arrows' routes read it.
 */
export function layoutDiGroups(
  model: DiModel,
  groups: ReadonlyMap<string, readonly string[]>,
  height: number,
  arrows: readonly DiArrow[],
): Map<string, DiPosition> {
  const grouped = new Set([...groups.values()].flat())
  const rest = model.units.map(unit => unit.id).filter(id => !grouped.has(id))
  const blocks = [...groups]
    .filter(([, ids]) => ids.length)
    .toSorted(([a, left], [b, right]) => right.length - left.length || compareIds(a, b))
    .map(([, ids]) => block(model, ids, height, arrows))
  if (rest.length) blocks.push(block(model, rest, height, arrows))
  const {pad, header, gap} = moduleFrameMetrics
  const outerWidth = (item: Block) => item.right - item.left + 2 * pad
  const outerHeight = (item: Block) => item.bottom + header + pad
  const area = blocks.reduce((sum, item) => sum + (outerWidth(item) + gap) * (outerHeight(item) + gap), 0)
  const across = Math.max(...blocks.map(outerWidth), Math.sqrt(area * moduleShelfAspect))
  const positions = new Map<string, DiPosition>()
  let [x, top, depth, shelfHeight, shelfRows] = [0, 0, 0, 0, 0]
  for (const item of blocks) {
    if (x > 0 && x + outerWidth(item) > across) {
      ;[x, top, depth] = [0, top + shelfHeight + gap, depth + shelfRows]
      ;[shelfHeight, shelfRows] = [0, 0]
    }
    for (const [id, position] of item.positions) {
      positions.set(id, {
        ...position,
        x: x + pad - item.left + position.x,
        y: top + header + position.y,
        depth: depth + position.depth,
      })
    }
    x += outerWidth(item) + gap
    shelfHeight = Math.max(shelfHeight, outerHeight(item))
    shelfRows = Math.max(shelfRows, item.rows)
  }
  return positions
}
