// @ts-check
import { noServiceConstructorImportsRule } from '../../src/oxlint/plugins/anti-slop-effect/rules/no-service-constructor-imports.js'
import { noEmDashRule } from '../../src/oxlint/plugins/anti-slop/rules/no-em-dash.js'
import { noModuleMockingRule } from '../../src/oxlint/plugins/anti-slop/rules/no-module-mocking.js'
import { noRuntimeTypeofRule } from '../../src/oxlint/plugins/anti-slop/rules/no-runtime-typeof.js'
import { noForbiddenTermInSymbolNamesRule } from '../../src/oxlint/plugins/anti-slop/rules/no-shape-in-symbol-names.js'
import { noUnknownParametersRule } from '../../src/oxlint/plugins/anti-slop/rules/no-unknown-parameters.js'
import { requireSafetyCommentForTypeAssertionRule } from '../../src/oxlint/plugins/anti-slop/rules/require-safety-comment-for-type-assertion.js'
import { ruleTester } from './rule-tester.js'

ruleTester.run('no-em-dash', noEmDashRule, {
  valid: ["const a = 'fast, cheap'", "const a = '—'"],
  invalid: [
    { code: "const a = 'fast — cheap'", errors: 1 },
    { code: '// fast — cheap\nconst a = 1', errors: 1 },
  ],
})

ruleTester.run('no-module-mocking', noModuleMockingRule, {
  valid: [
    {
      code: "import { vi } from 'vitest'; const spy = vi.fn()",
      filename: 'repo.test.ts',
    },
  ],
  invalid: [
    {
      code: "import { vi } from 'vitest'; vi.mock('./repo')",
      filename: 'repo.test.ts',
      errors: 1,
    },
    {
      code: "import { vi } from 'vitest'; vi.doMock('./repo')",
      filename: 'repo.test.ts',
      errors: 1,
    },
  ],
})

ruleTester.run('no-runtime-typeof', noRuntimeTypeofRule, {
  valid: ['type T = typeof value', 'const parsed = Schema.decodeUnknownSync(Input)(raw)'],
  invalid: [
    { code: "const isString = typeof value === 'string'", errors: 1 },
    { code: "if (typeof value !== 'number') throw new Error('nope')", errors: 1 },
  ],
})

ruleTester.run('no-shape-in-symbol-names', noForbiddenTermInSymbolNamesRule, {
  valid: ['const userInput = 1', "const label = 'shape'"],
  invalid: [
    { code: 'const userShape = 1', errors: 1 },
    { code: 'type ShapeOf<T> = T', errors: 1 },
    { code: 'function reshape() {}', errors: 1 },
  ],
})

ruleTester.run('no-unknown-parameters', noUnknownParametersRule, {
  valid: [
    'function wrap(cause: unknown) {}',
    'function handle(payload: Payload) {}',
    'promise.catch((err: unknown) => report(err))',
    'promise.then(use, function (err: unknown) {})',
  ],
  invalid: [
    { code: 'function handle(payload: unknown) {}', errors: 1 },
    { code: 'promise.then((value: unknown) => value)', errors: 1 },
    { code: 'run((err: unknown) => report(err))', errors: 1 },
    { code: 'const handle = (value: unknown) => value', errors: 1 },
    { code: 'declare function takes(value: unknown): void', errors: 1 },
  ],
})

ruleTester.run(
  'require-safety-comment-for-type-assertion',
  requireSafetyCommentForTypeAssertionRule,
  {
    valid: [
      {
        code: '// SAFETY: the selector only matches inputs\nconst el = node as HTMLInputElement',
        filename: 'input.ts',
      },
      { code: "const tags = ['a'] as const", filename: 'tags.ts' },
    ],
    invalid: [
      { code: 'const el = node as HTMLInputElement', filename: 'input.ts', errors: 1 },
      { code: 'const el = <HTMLInputElement>node', filename: 'input.ts', errors: 1 },
    ],
  },
)

ruleTester.run('no-service-constructor-imports', noServiceConstructorImportsRule, {
  valid: [
    {
      code: "import { makeUserRepository } from './user-repository'",
      filename: 'user-repository.test.ts',
    },
    { code: "import { UserRepository } from './user-repository'", filename: 'service.ts' },
  ],
  invalid: [
    {
      code: "import { makeUserRepository } from './user-repository'",
      filename: 'service.ts',
      errors: 1,
    },
  ],
})
