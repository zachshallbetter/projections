import assert from 'node:assert/strict'
import {setImmediate} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
import {test} from 'node:test'
import {build} from 'esbuild'
import {described, listed} from './view-facts.mjs'

// Exercise FolderModel and its real response decoder without starting the editor.
const editor = {
  name: 'editor-events',
  setup(builder) {
    // eslint-disable-next-line regexp/require-unicode-regexp -- esbuild's Go filters do not support the u flag.
    builder.onResolve({filter: /^vscode$/}, () => ({path: 'events', namespace: 'editor'}))
    // eslint-disable-next-line regexp/require-unicode-regexp -- esbuild's Go filters do not support the u flag.
    builder.onLoad({filter: /^events$/, namespace: 'editor'}, () => ({
      contents: `export class EventEmitter {
        listeners = new Set()
        event = listener => {
          this.listeners.add(listener)
          return {dispose: () => this.listeners.delete(listener)}
        }
        fire(value) { for (const listener of this.listeners) listener(value) }
        dispose() { this.listeners.clear() }
      }`,
    }))
  },
}
const {outputFiles} = await build({
  entryPoints: [fileURLToPath(new URL('../src/folder-model.ts', import.meta.url))],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  plugins: [editor],
})
const {FolderModel} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const base = 'a'.repeat(40)
const earlier = {id: 'pr:12', pair: {before: base, after: 'b'.repeat(40)}}
const pushed = {id: 'pr:12', pair: {before: base, after: 'c'.repeat(40)}}
const newer = {id: 'pr:13', pair: {before: base, after: 'd'.repeat(40)}}

function response(choice) {
  const answer = described(listed(choice.id, choice.id, choice.pair), [])
  answer.choice.automatic = false
  answer.base.headMergeBase = base
  return {status: 200, body: answer}
}

function fixture(context) {
  const requests = []
  const runner = {
    request({path}) {
      assert.match(path, /^\/api\/view\?/u)
      const deferred = Promise.withResolvers()
      requests.push(deferred)
      return deferred.promise
    },
    onNotification: () => () => undefined,
  }
  const folder = new FolderModel(
    {name: 'fixture', uri: 'file:///fixture'},
    {current: async () => runner, onDidChange: () => () => undefined, dispose: () => undefined},
    {warn: message => assert.fail(message)},
    {get: () => undefined, update: async () => undefined},
  )
  context.after(() => folder.dispose())
  folder.remembered = earlier
  folder.choice = earlier
  folder.pair = earlier.pair
  folder.automatic = false
  folder.view = response(earlier).body
  const changes = []
  folder.onDidChange(() => changes.push(folder.pair))
  return {folder, requests, changes}
}

test('reselecting the same pull request after it advances notifies tabs once', async context => {
  const {folder, requests, changes} = fixture(context)
  const pick = folder.choose(pushed)
  assert.deepEqual(folder.pair, earlier.pair)
  assert.deepEqual(changes, [])
  await setImmediate()
  requests[0].resolve(response(pushed))
  await pick
  assert.deepEqual(folder.view.pair, pushed.pair)
  assert.deepEqual(folder.pair, pushed.pair)
  assert.deepEqual(changes, [pushed.pair])
})

test('a failed description still publishes a changed pair for the same pull request', async context => {
  const {folder, requests, changes} = fixture(context)
  const pick = folder.choose(pushed)
  await setImmediate()
  requests[0].reject(new Error('Backend ended'))
  await pick
  assert.deepEqual(changes, [pushed.pair])
})

test('reselecting a pull request with the same pair leaves tabs alone', async context => {
  const {folder, requests, changes} = fixture(context)
  const pick = folder.choose({...earlier, pair: {...earlier.pair}})
  await setImmediate()
  requests[0].resolve(response(earlier))
  await pick
  assert.deepEqual(changes, [])
})

test('a superseded picker response never notifies tabs', async context => {
  const {folder, requests, changes} = fixture(context)
  folder.choose(pushed)
  folder.choose(newer)
  await setImmediate()
  requests[1].resolve(response(newer))
  await setImmediate()
  requests[0].resolve(response(pushed))
  await setImmediate()
  assert.deepEqual(changes, [newer.pair])
  assert.deepEqual(folder.view.pair, newer.pair)
})

test('out-of-order replies for the same pull request publish only its latest pair', async context => {
  const {folder, requests, changes} = fixture(context)
  const latest = {...newer, id: pushed.id}
  const first = folder.choose(pushed)
  const second = folder.choose(latest)
  await setImmediate()
  requests[1].resolve(response(latest))
  await second
  requests[0].resolve(response(pushed))
  await first
  assert.deepEqual(changes, [latest.pair])
  assert.deepEqual(folder.view.pair, latest.pair)
})
