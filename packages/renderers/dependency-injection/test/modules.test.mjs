import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {stepEmphasis} from '@githubnext/projections-renderer-kit'
// `npm test` compiles src/ (without the browser entry) to this cache directory first.
import {diMetrics} from '../node_modules/.cache/test/geometry.js'
import {foldId, foldModules, moduleOfType} from '../node_modules/.cache/test/modules.js'
import {moduleFrames} from '../node_modules/.cache/test/module-frames.js'
import {diComposition, diUnion} from '../node_modules/.cache/test/union.js'
import {DependencyInjectionRenderer} from '../node_modules/.cache/test/renderer.js'
import {compared, extractionModel} from './engine.mjs'
import {largePair} from './large.mjs'

const noop = () => undefined

test("a type names its module by its extractor's convention: a .NET assembly, a JVM package, or none", () => {
  assert.equal(moduleOfType('Orders.Api:Orders.Api.Services.OrderService'), 'Orders.Api')
  assert.equal(moduleOfType('Orders.Api:System.Collections.Generic.List`1[Orders.Domain:Orders.Domain.Order]'), 'Orders.Api')
  assert.equal(moduleOfType('com.example.orders.OrderService'), 'com.example.orders')
  // A nested class is in its outermost class's package.
  assert.equal(moduleOfType('java.time.Clock.SystemClock'), 'java.time')
  assert.equal(moduleOfType('com.example.Outer$Inner'), 'com.example')
  assert.equal(moduleOfType('OrderService'), undefined)
  assert.equal(moduleOfType('List<com.example.Order>'), undefined)
  assert.equal(moduleOfType(undefined), undefined)
})

test('above the threshold, each module draws its units near the changes and folds the rest; one with none folds whole', () => {
  // `a1` changed and injects `a2`; `a3` is unrelated; module `b` has no unit near a change; `loose` is in no module.
  const ids = ['a1', 'a2', 'a3', 'b1', 'b2', 'loose']
  const moduleOf = id => (id === 'loose' ? undefined : id[0])
  const links = [{from: 'a1', to: 'a2'}]
  const changed = new Set(['a1'])
  assert.equal(foldModules(ids, moduleOf, changed, links, new Set(), 6).folds.size, 0, 'at the threshold nothing folds')
  const folded = foldModules(ids, moduleOf, changed, links, new Set(), 5)
  assert.deepEqual(folded.folds.get(foldId('a')), {id: foldId('a'), module: 'a', members: ['a3'], partial: true, registrations: 1})
  assert.deepEqual(folded.folds.get(foldId('b')), {id: foldId('b'), module: 'b', members: ['b1', 'b2'], partial: false, registrations: 2})
  // An open module's frame holds its units near the changes and its fold's card; a whole fold is in no frame.
  assert.deepEqual([...folded.groups], [['a', ['a1', 'a2', foldId('a')]]])
  assert.ok(!folded.foldOf.has('loose') && ![...folded.groups.values()].flat().includes('loose'))
  // Opened by the person, a module is drawn whole.
  const opened = foldModules(ids, moduleOf, changed, links, new Set([foldId('b')]), 5)
  assert.deepEqual(opened.groups.get('b'), ['b1', 'b2'])
  // Grouped, it would still draw more cards than the limit: drawn as before.
  assert.equal(foldModules(ids, moduleOf, changed, links, new Set(), 5, 3).groups.size, 0)
  // Within the limit as it first opens, it stays grouped once the person opens a module past it.
  const past = foldModules(ids, moduleOf, changed, links, new Set([foldId('a'), foldId('b')]), 5, 5)
  assert.deepEqual([...past.groups.keys()], ['a', 'b'])
})

test('a comparison that groups nothing keeps every link, and an extraction alone never folds', async () => {
  const {before, after} = largePair({modules: 4, perModule: 25, changes: 3, hubs: 1})
  const {model} = await compared(before, after)
  const small = diUnion(model)
  assert.equal(small.folds.size, 0)
  assert.deepEqual(
    small.links.map(({key}) => key),
    diComposition(model).links.map(({key}) => key),
  )
  const large = largePair({modules: 8, perModule: 25, changes: 3, hubs: 0}).after
  const alone = diUnion(extractionModel(large))
  assert.ok(alone.total > 150)
  assert.equal(alone.folds.size + alone.groups.size, 0)
})

/** A NestJS-shaped container of 8 modules of 25 providers, 3 of them changed: most of its modules untouched. */
async function container() {
  const {before, after} = largePair({modules: 8, perModule: 25, changes: 3, hubs: 0})
  return (await compared(before, after)).model
}

test("a large container draws its unchanged modules as one card each, its changed modules' units in frames that never overlap", async () => {
  const model = await container()
  const union = diUnion(model)
  assert.ok(union.total > 150, `${union.total} units`)
  assert.ok(union.folds.size >= 4, `${union.folds.size} folds`)
  assert.ok(union.groups.size >= 1)
  // Every changed unit is drawn, in its module's frame; no folded unit is drawn, and the drawing is small.
  const grouped = new Set([...union.groups.values()].flat())
  for (const [id, {status}] of union.statuses) if (status !== 'unchanged') assert.ok(grouped.has(id), `changed ${id} is framed`)
  for (const fold of union.folds.values()) for (const member of fold.members) assert.ok(!union.ids.includes(member))
  assert.ok(union.ids.length <= 150, `${union.ids.length} cards`)
  assert.equal(union.represented, union.total)
  // Between two folds nothing is drawn.
  for (const {link} of union.links) assert.ok(!(union.folds.has(link.from) && union.folds.has(link.to)), link.id)
  // Every arrow joins two cards drawn, and none runs inside a fold.
  for (const {link} of union.links) {
    assert.ok(union.positions.has(link.from) && union.positions.has(link.to), link.id)
    assert.notEqual(link.from, link.to)
  }
  const boxes = new Map(
    [...union.positions].map(([id, {x, y}]) => [
      id,
      {x: x - diMetrics.width / 2, y: y - diMetrics.height / 2, width: diMetrics.width, height: diMetrics.height},
    ]),
  )
  const frames = moduleFrames(union.groups, boxes)
  const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
  for (const [index, frame] of frames.entries()) {
    for (const other of frames.slice(index + 1)) assert.ok(!overlap(frame, other), `${frame.module} and ${other.module}`)
    const members = new Set(union.groups.get(frame.module))
    for (const [id, box] of boxes) if (!members.has(id)) assert.ok(!overlap(frame, box), `${id} is outside ${frame.module}`)
  }
})

test('a fold counts the registrations its units hold, and an opened module the cap leaves out is drawn folded again', async () => {
  const model = await container()
  const union = diUnion(model)
  for (const fold of union.folds.values()) {
    const held = fold.members.reduce((sum, id) => sum + Math.max(1, (union.after.get(id) ?? union.before.get(id)).registrations), 0)
    assert.equal(fold.registrations, held, fold.id)
  }
  // Every module opened, with room for only the changed units and the opened modules' first: one is left out whole.
  const every = new Set(union.folds.keys())
  const capped = diUnion(model, undefined, 12, every)
  const left = [...capped.folds.values()].filter(fold => every.has(fold.id))
  assert.ok(left.length > 0, 'some opened module is drawn folded again')
  for (const fold of left) {
    assert.ok(capped.ids.includes(fold.id))
    assert.ok(!capped.groups.get(fold.module)?.length, fold.module)
  }
  // Within the cap, its own cards and those of the modules drawn folded again.
  assert.ok(capped.ids.length <= 12, `${capped.ids.length} cards`)
})

test('an opened module is drawn open, in a frame, in place of its card', async () => {
  const model = await container()
  const fold = [...diUnion(model).folds.values()].find(candidate => !candidate.partial)
  const opened = diUnion(model, undefined, undefined, new Set([fold.id]))
  assert.ok(!opened.folds.has(fold.id) && !opened.ids.includes(fold.id))
  assert.deepEqual(opened.groups.get(fold.module), fold.members)
})

test('diff mode draws a frame for each open module and a card for each folded one, saying what it holds', async () => {
  const model = await container()
  const union = diUnion(model)
  const highlighting = 1
  const html = renderToStaticMarkup(
    createElement(DependencyInjectionRenderer, {
      model,
      comparing: true,
      diff: true,
      comparisonMode: 'diff',
      pane: undefined,
      progress: 1,
      highlighting,
      direction: 1,
      schedule: [],
      selectedId: null,
      onSelect: noop,
      onOpen: noop,
      reportSteps: noop,
      reportLegend: noop,
      controls: {},
      declareControls: noop,
      emphasis: stepEmphasis([], 1, highlighting),
      onAction: () => noop,
      options: {},
      viewport: undefined,
      reducedMotion: false,
      locale: 'en-US',
    }),
  )
  assert.equal(html.match(/class="di-module-frame"/gu)?.length, union.groups.size)
  assert.equal(html.match(/class="di-card di-fold"/gu)?.length, union.folds.size)
  const fold = [...union.folds.values()].find(candidate => !candidate.partial)
  assert.match(html, new RegExp(`aria-label="Show the ${fold.registrations} unchanged registrations of module ${fold.module}"`, 'u'))
  // The host finds a folded item on its fold's card.
  const [member] = fold.members
  assert.match(html, new RegExp(`data-entity-id="${fold.id}" data-entity-aliases="[^"]*${member}`, 'u'))
  assert.doesNotMatch(html, /Showing \d/u, 'nothing is capped')
})
