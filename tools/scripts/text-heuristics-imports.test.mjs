import assert from 'node:assert/strict'
import {test} from 'node:test'
import {ESLint, Linter} from 'eslint'
import tseslint from 'typescript-eslint'

const rule = '@typescript-eslint/no-restricted-imports'
const config = await new ESLint().calculateConfigForFile('packages/renderers/kit/src/index.ts')
const linter = new Linter()
const verify = source =>
  linter.verify(source, {
    plugins: {'@typescript-eslint': tseslint.plugin},
    languageOptions: {parser: tseslint.parser},
    rules: {[rule]: config.rules[rule]},
  })

test('text heuristic imports through relative re-exports are rejected', () => {
  for (const path of ['./summary.js', '../presentation.js']) {
    assert.deepEqual(
      verify(`import {humanizeKind} from '${path}'`).map(message => message.ruleId),
      [rule],
      path,
    )
  }
})

test('declared summary wording can be imported through relative re-exports', () => {
  for (const path of ['./summary.js', '../presentation.js']) {
    assert.deepEqual(verify(`import {summarySentence} from '${path}'`), [], path)
  }
})
