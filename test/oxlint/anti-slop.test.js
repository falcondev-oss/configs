// @ts-check
import { noServiceConstructorImportsRule } from '../../src/oxlint/plugins/anti-slop-effect/rules/no-service-constructor-imports.js'
import { noArrayFilterMapRule } from '../../src/oxlint/plugins/anti-slop/rules/no-array-filter-map.js'
import { noChainedTypeAssertionsRule } from '../../src/oxlint/plugins/anti-slop/rules/no-chained-type-assertions.js'
import { noConditionalEmptyObjectSpreadRule } from '../../src/oxlint/plugins/anti-slop/rules/no-conditional-empty-object-spread.js'
import { noEmDashRule } from '../../src/oxlint/plugins/anti-slop/rules/no-em-dash.js'
import { noKnownValueWideningRule } from '../../src/oxlint/plugins/anti-slop/rules/no-known-value-widening.js'
import { noModuleMockingRule } from '../../src/oxlint/plugins/anti-slop/rules/no-module-mocking.js'
import { noObjectParametersRule } from '../../src/oxlint/plugins/anti-slop/rules/no-object-parameters.js'
import { noReduceAccumulatorCopyRule } from '../../src/oxlint/plugins/anti-slop/rules/no-reduce-accumulator-copy.js'
import { noReflectApplyRule } from '../../src/oxlint/plugins/anti-slop/rules/no-reflect-apply.js'
import { noReflectGetRule } from '../../src/oxlint/plugins/anti-slop/rules/no-reflect-get.js'
import { noRuntimeTypeofRule } from '../../src/oxlint/plugins/anti-slop/rules/no-runtime-typeof.js'
import { noForbiddenTermInSymbolNamesRule } from '../../src/oxlint/plugins/anti-slop/rules/no-shape-in-symbol-names.js'
import { noUnknownParametersRule } from '../../src/oxlint/plugins/anti-slop/rules/no-unknown-parameters.js'
import { noUnknownReturnsRule } from '../../src/oxlint/plugins/anti-slop/rules/no-unknown-returns.js'
import { noUnknownTypeAliasesRule } from '../../src/oxlint/plugins/anti-slop/rules/no-unknown-type-aliases.js'
import { noUnsafeDictionaryTypeRule } from '../../src/oxlint/plugins/anti-slop/rules/no-unsafe-dictionary-type.js'
import { noWidenThenAssertRule } from '../../src/oxlint/plugins/anti-slop/rules/no-widen-then-assert.js'
import { requireSafetyCommentForTypeAssertionRule } from '../../src/oxlint/plugins/anti-slop/rules/require-safety-comment-for-type-assertion.js'
import { ruleTester } from './rule-tester.js'

ruleTester.run('no-array-filter-map', noArrayFilterMapRule, {
  valid: [
    'const arr = ["a"]; const out = arr.values().filter(Boolean).map((a) => a.length)',
    'const arr = ["a"]; const out = arr.flatMap((a) => (a ? [a.length] : []))',
    'const out = unknownValue.filter(Boolean).map((a) => a)',
  ],
  invalid: [
    { code: 'const arr = ["a"]; const out = arr.filter(Boolean).map((a) => a.length)', errors: 1 },
    {
      code: 'const arr = ["a"]; const out = arr.map((a) => a.length).filter((n) => n > 1)',
      errors: 1,
    },
    {
      code: 'const arr: string[] = load(); const out = arr.filter(Boolean).map((a) => a)',
      errors: 1,
    },
  ],
})

ruleTester.run('no-chained-type-assertions', noChainedTypeAssertionsRule, {
  valid: ['const a = x as Foo', "const tags = ['a', 'b'] as const"],
  invalid: [
    { code: 'const a = x as unknown as Foo', errors: 1 },
    { code: 'const a = (x as unknown) as Foo', errors: 1 },
    { code: 'const a = [1] as const as readonly number[]', errors: 1 },
  ],
})

ruleTester.run('no-conditional-empty-object-spread', noConditionalEmptyObjectSpreadRule, {
  valid: ['const a = { ...(cond && { a: 1 }) }', 'const a = { a: cond ? 1 : undefined }'],
  invalid: [
    { code: 'const a = { ...(cond ? { a: 1 } : {}) }', errors: 1 },
    { code: 'const a = { ...(cond ? {} : { a: 1 }) }', errors: 1 },
  ],
})

ruleTester.run('no-em-dash', noEmDashRule, {
  valid: ["const a = 'fast, cheap'", "const a = '—'"],
  invalid: [
    { code: "const a = 'fast — cheap'", errors: 1 },
    { code: '// fast — cheap\nconst a = 1', errors: 1 },
  ],
})

ruleTester.run('no-known-value-widening', noKnownValueWideningRule, {
  valid: ['const port = 5432', 'const opts = { retries: 3 } satisfies Options'],
  invalid: [
    { code: 'const port: unknown = 5432', errors: 1 },
    { code: 'const opts: object = { retries: 3 }', errors: 1 },
    { code: 'const opts: Record<string, unknown> = { a: 1 }', errors: 1 },
    { code: 'function config(): object { return { a: 1 } }', errors: 1 },
    { code: 'type In = unknown; const a: In = 5', errors: 1 },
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

ruleTester.run('no-object-parameters', noObjectParametersRule, {
  valid: ['function save(data: Invoice) {}', 'function save(data: { id: string }) {}'],
  invalid: [
    { code: 'function save(data: object) {}', errors: 1 },
    { code: 'type O = object; function save(data: O) {}', errors: 1 },
    { code: 'function save(data: string | object) {}', errors: 1 },
    { code: 'const save = (data: object | null) => data', errors: 1 },
    { code: 'class Store { save(data: object) {} }', errors: 1 },
  ],
})

ruleTester.run('no-reduce-accumulator-copy', noReduceAccumulatorCopyRule, {
  valid: [
    'const keys = ["a"]; const out = keys.reduce((acc, k) => { acc.push(k); return acc }, [])',
    'const keys = ["a"]; const total = keys.reduce((sum, k) => sum + k.length, 0)',
  ],
  invalid: [
    {
      code: 'const keys = ["a"]; const out = keys.reduce((acc, k) => Object.assign({}, acc, { [k]: 1 }), {})',
      errors: 1,
    },
    {
      code: 'const keys = ["a"]; const out = keys.reduce((acc, k) => acc.concat(k), [])',
      errors: 1,
    },
    {
      code: 'const keys = ["a"]; const out = keys.reduce((acc, k) => Array.from(acc), [])',
      errors: 1,
    },
  ],
})

ruleTester.run('no-reflect-apply', noReflectApplyRule, {
  valid: ['handler(...args)'],
  invalid: [{ code: 'Reflect.apply(handler, null, args)', errors: 1 }],
})

ruleTester.run('no-reflect-get', noReflectGetRule, {
  valid: ['const a = config.port'],
  invalid: [{ code: "const a = Reflect.get(config, 'port')", errors: 1 }],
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
  valid: ['function wrap(cause: unknown) {}', 'function handle(payload: Payload) {}'],
  invalid: [
    { code: 'function handle(payload: unknown) {}', errors: 1 },
    { code: 'const handle = (value: unknown) => value', errors: 1 },
    { code: 'declare function takes(value: unknown): void', errors: 1 },
  ],
})

ruleTester.run('no-unknown-returns', noUnknownReturnsRule, {
  valid: ['function load(): User { return parse(raw) }'],
  invalid: [
    { code: 'function load(): unknown { return 1 }', errors: 1 },
    { code: 'async function load(): Promise<unknown> { return 1 }', errors: 1 },
    { code: 'function load(): unknown | undefined { return 1 }', errors: 1 },
    { code: 'type In = unknown; const load = async (): Promise<In> => 1', errors: 1 },
  ],
})

ruleTester.run('no-unknown-type-aliases', noUnknownTypeAliasesRule, {
  valid: ['type Json = string | number', 'type Cause = { cause: unknown }'],
  invalid: [
    { code: 'type Json = unknown', errors: 1 },
    { code: 'type Json = unknown; type Payload = Json', errors: 2 },
  ],
})

ruleTester.run('no-unsafe-dictionary-type', noUnsafeDictionaryTypeRule, {
  valid: ['type Meta = Record<string, string | number>', 'type Lookup = Map<string, User>'],
  invalid: [
    { code: 'type Meta = Record<string, unknown>', errors: 1 },
    { code: 'type Meta = { [k: string]: any }', errors: 1 },
    { code: 'type Meta = Record<string, object>', errors: 1 },
    { code: 'type Meta = Partial<Record<string, unknown>>', errors: 1 },
    { code: 'interface Bag { [k: string]: {} }', errors: 1 },
  ],
})

ruleTester.run('no-widen-then-assert', noWidenThenAssertRule, {
  valid: ["const raw = 'x'; const name = raw"],
  invalid: [{ code: "const raw: unknown = 'x'; const name = raw as string", errors: 1 }],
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
