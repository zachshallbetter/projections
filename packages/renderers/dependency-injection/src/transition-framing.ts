// How a transition is framed: each open module's frame, and the box the stage fits, round both endpoints' cards.
import {halfWidth, diMetrics} from './geometry.js'
import {moduleFrames, type Box, type ModuleFrame} from './module-frames.js'
import {openedModules} from './open-modules.js'
import type {DiTransition} from './transition.js'

/** Room round the composition's cards and frames, in card units, inside the stage's own padding. */
const margin = 28

/** The composition's box when it has no cards. */
const emptyBounds: Box = {x: 0, y: 0, width: 960, height: 420}

/**
 * Each open module's frame (`moduleFrames`) round both endpoints' cards, so a frame never resizes while scrubbing, and
 * the box round every card and frame, `margin` out, which the stage fits; `open` names the modules the person opened.
 */
export function transitionFraming(transition: DiTransition, open: ReadonlySet<string>): {frames: ModuleFrame[]; bounds: Box} {
  const boxes = transition.endpoints.units.map((unit): [string, Box] => [
    unit.id,
    {x: unit.x - halfWidth, y: unit.y - transition.height / 2, width: diMetrics.width, height: unit.height},
  ])
  const frames = moduleFrames(transition.groups, new Map(boxes), openedModules(transition.groups, open))
  const all = [...boxes.map(([, box]) => box), ...frames]
  if (!all.length) return {frames, bounds: emptyBounds}
  const x = Math.min(...all.map(box => box.x)) - margin
  const y = Math.min(...all.map(box => box.y)) - margin
  const right = Math.max(...all.map(box => box.x + box.width)) + margin
  const bottom = Math.max(...all.map(box => box.y + box.height)) + margin
  return {frames, bounds: {x, y, width: right - x, height: bottom - y}}
}
