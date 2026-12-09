// A large container's modules as drawn (see `foldModules`): each open module's frame, a dotted outline with its name
// as the kit's compound boundaries draw them, and each folded module's card, which opens it in place.
import type {KeyboardEvent} from 'react'
import {identifier} from '@githubnext/projections-renderer-sdk/presentation'
import {entityAliasesAttribute} from '@githubnext/projections-renderer-sdk/interactions'
import {cardCornerRadius} from '@githubnext/projections-renderer-kit/react'
import {surfaceMark} from '@githubnext/projections-renderer-kit'
import {activate, truncate} from './card.js'
import {foldStackOffset, moduleFrameLabel} from './constants.js'
import {advance, diMetrics, halfWidth, kindBaseline, labelBaseline, lineRoom, sansAdvance, textX} from './geometry.js'
import type {ModuleFrame} from './module-frames.js'
import type {DiFold} from './modules.js'

/** What a frame's label says before the module's name. */
const frameHeading = 'Module '

/** What a fold card says it holds: `50 unchanged registrations`. */
export function foldCount(count: number): string {
  return `${count.toLocaleString('en-US')} unchanged ${count === 1 ? 'registration' : 'registrations'}`
}

/** Each open module's frame, under the cards: a frame the person opened from its fold folds again from its label. */
export function ModuleFrames({frames, onFold}: {frames: readonly ModuleFrame[]; onFold: (fold: string) => void}) {
  return (
    <g className="di-modules">
      {frames.map(frame => {
        const fold = frame.fold
        const folds = fold
          ? {
              role: 'button',
              tabIndex: 0,
              'aria-expanded': true,
              'aria-label': `Fold module ${frame.module} again`,
              onClick: () => onFold(fold),
              onKeyDown: (event: KeyboardEvent) => activate(event, () => onFold(fold)),
            }
          : {}
        return (
          <g key={frame.module} className="di-module" data-module={frame.module} {...surfaceMark('group')}>
            <rect className="di-module-frame" x={frame.x} y={frame.y} width={frame.width} height={frame.height} />
            <text
              className="node-label di-module-label"
              x={frame.x + moduleFrameLabel.x}
              y={frame.y + moduleFrameLabel.baseline}
              {...folds}
            >
              {frameHeading}
              <tspan {...identifier}>
                {truncate(frame.module, Math.floor((frame.width - 2 * moduleFrameLabel.x) / advance.contract) - frameHeading.length)}
              </tspan>
            </text>
          </g>
        )
      })}
    </g>
  )
}

/**
 * A fold's card, drawn as `unit` (at its centre, as tall as it is), which opens its module: a whole module's names it
 * and how many unchanged registrations it holds; one in its module's frame (`partial`), which names the module
 * already, says only how many.
 */
export function FoldCard({
  unit: {id, x, top: cardTop, height, parts},
  fold: {module, partial, registrations: count},
  onOpen,
}: {
  /** Where it is drawn (its centre across, its top edge, its routing box's, and its height) and the parts it stands for. */
  unit: {id: string; x: number; top: number; height: number; parts: readonly string[]}
  fold: DiFold
  onOpen: (fold: string) => void
}) {
  const top = -height / 2
  const [kind, label, detail] = partial ? ['Folded', foldCount(count), undefined] : ['Module', module, foldCount(count)]
  return (
    <g
      transform={`translate(${x} ${cardTop + height / 2})`}
      className="di-card di-fold"
      data-unit-id={id}
      data-entity-id={id}
      // The host finds a folded service, registration or implementation on its fold's card: selected, annotated or
      // matched by a filter there.
      {...{[entityAliasesAttribute]: JSON.stringify(parts)}}
      data-projections-unit=""
      {...surfaceMark('card')}
      role="button"
      tabIndex={0}
      aria-expanded={false}
      aria-label={`Show the ${foldCount(count)} of module ${module}`}
      onClick={event => {
        event.stopPropagation()
        onOpen(id)
      }}
      onKeyDown={event => activate(event, () => onOpen(id))}
    >
      <rect
        className="di-fold-stack"
        x={-halfWidth + foldStackOffset}
        y={top + foldStackOffset}
        width={diMetrics.width}
        height={height}
        rx={cardCornerRadius}
      />
      <rect
        className="di-card-surface"
        data-projections-edge=""
        x={-halfWidth}
        y={top}
        width={diMetrics.width}
        height={height}
        rx={cardCornerRadius}
      />
      <text className="node-kind" x={textX} y={top + kindBaseline}>
        {kind}
      </text>
      <text className="node-label" x={textX} y={top + labelBaseline} {...(partial ? {} : identifier)}>
        {truncate(label, Math.floor(lineRoom / (partial ? sansAdvance : advance.implementation)))}
      </text>
      {detail && (
        <text className="node-detail di-fold-count" x={textX} y={top + diMetrics.body + (height - diMetrics.body) / 2}>
          {truncate(detail, Math.floor(lineRoom / sansAdvance))}
        </text>
      )}
    </g>
  )
}

/** The fold cards among `units`, each drawn from the top edge `top` gives it (its routing box's), opening its module. */
export function FoldCards<Unit extends {id: string; x: number; height: number; unit: {parts: readonly string[]}}>({
  units,
  folds,
  top,
  onOpen,
}: {
  units: readonly Unit[]
  folds: ReadonlyMap<string, DiFold>
  top: (unit: Unit) => number
  onOpen: (fold: string) => void
}) {
  return units.flatMap(unit => {
    const fold = folds.get(unit.id)
    return fold
      ? [
          <FoldCard
            key={unit.id}
            unit={{id: unit.id, x: unit.x, top: top(unit), height: unit.height, parts: unit.unit.parts}}
            fold={fold}
            onOpen={onOpen}
          />,
        ]
      : []
  })
}
