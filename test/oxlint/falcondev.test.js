// @ts-check
import { e2eLiteralLocatorNameRule } from '../../src/oxlint/plugins/falcondev/rules/e2e-literal-locator-name.js'
import { e2eQuarantineIssueRule } from '../../src/oxlint/plugins/falcondev/rules/e2e-quarantine-issue.js'
import { noCommentsRule } from '../../src/oxlint/plugins/falcondev/rules/no-comments.js'
import { noComputedJsxSlotChildrenRule } from '../../src/oxlint/plugins/falcondev/rules/no-computed-jsx-slot-children.js'
import { noEmptyJsxFragmentRule } from '../../src/oxlint/plugins/falcondev/rules/no-empty-jsx-fragment.js'
import { noModuleLetWriteInReactRule } from '../../src/oxlint/plugins/falcondev/rules/no-module-let-write-in-react.js'
import { noRawTimeReadRule } from '../../src/oxlint/plugins/falcondev/rules/no-raw-time-read.js'
import { noSingleUseHelperRule } from '../../src/oxlint/plugins/falcondev/rules/no-single-use-helper.js'
import { noSlotsInComputedRule } from '../../src/oxlint/plugins/falcondev/rules/no-slots-in-computed.js'
import { preferEffectRule } from '../../src/oxlint/plugins/falcondev/rules/prefer-effect.js'
import { requireDisableReasonRule } from '../../src/oxlint/plugins/falcondev/rules/require-disable-reason.js'
import { ruleTester } from './rule-tester.js'

/**
 * @param {string[]} cases
 * @returns {{ code: string, errors: number }[]}
 */
const flagged = (cases) => cases.map((code) => ({ code, errors: 1 }))

ruleTester.run('e2e-literal-locator-name', e2eLiteralLocatorNameRule, {
  valid: [
    "page.getByRole('button', { name: 'Save', exact: true })",
    "page.getByRole('row', { name: /Jane Doe/ })",
    `page.getByRole('dialog', { name: \`Service mode for \${serial}\` })`,
    "page.getByRole('button', { name: done ? 'Done' : 'Next' })",
    "page.getByRole('main')",
    "page.getByLabel('Email', { exact: true })",
    'page.getByText(org.name)',
  ],
  invalid: flagged([
    "page.getByRole('row', { name: org.name, exact: true })",
    "page.getByRole('button', save)",
    "page.getByRole('button', { ...save })",
    "page.getByRole('button', { name: label('save') })",
    'page.getByLabel(field)',
  ]),
})

ruleTester.run('e2e-quarantine-issue', e2eQuarantineIssueRule, {
  valid: [
    "test('clock in @quarantine', { annotation: { type: 'issue', description: '#123' } }, run)",
    "test('clock in', { tag: '@quarantine', annotation: [{ type: 'issue', description: 'https://github.com/acme/app/issues/42' }] }, run)",
    "test('clock in', { tag: '@slow' }, run)",
  ],
  invalid: flagged([
    "test('clock in @quarantine', run)",
    "test('clock in', { tag: ['@quarantine'] }, run)",
    "test('clock in', { tag: '@quarantine', annotation: { type: 'issue', description: 'flaky on CI' } }, run)",
  ]),
})

ruleTester.run('no-comments', noCommentsRule, {
  valid: [
    {
      code: `// ! required for backwards compatibility (today is 2026-10-31): old apps
// still send \`x\`
// oxlint-disable-next-line no-debugger -- fixture
debugger
// @ts-expect-error fixture
const c: string = 1
// SAFETY: fixture
const g = c as string
// fallow-ignore-next-line unused-export -- fixture
/** @deprecated Use \`b\`. */
const d = /* @__PURE__ */ f()
const e = '// not a comment'
`,
      filename: 'cases.tsx',
    },
    `/**
 * @license MIT
 */
// @vitest-environment node
/** @jsxImportSource vue */
// prettier-ignore
/* v8 ignore next */
const h = import(/* @vite-ignore */ path)
`,
  ],
  invalid: [
    {
      code: 'export function f() { return/* the answer */1 }',
      output: 'export function f() { return 1 }',
      errors: 1,
    },
    {
      code: 'const x = <span>foo{/* c */}bar</span>',
      output: 'const x = <span>foobar</span>',
      filename: 'cases.tsx',
      errors: 1,
    },
    {
      code: 'export function f() { return/* explanation\n*/1 }',
      output: 'export function f() { return\n1 }',
      errors: 1,
    },
    {
      code: `// plain
const a = 1 // trailing
/* block */ const b = 2
const f = () => {
  // inside a body
}
const j = (
  <div>
    {/* jsx child */}
    <span />
  </div>
)
`,
      filename: 'cases.tsx',
      output: `const a = 1
const b = 2
const f = () => {
}
const j = (
  <div>
    <span />
  </div>
)
`,
      errors: 5,
    },
  ],
})

ruleTester.run('no-computed-jsx-slot-children', noComputedJsxSlotChildrenRule, {
  valid: [
    'const a = <Card>{{ default: () => <span /> }}</Card>',
    'const a = <Card>{label}</Card>',
    'const a = <div>{cond ? { a: 1 } : null}</div>',
  ],
  invalid: flagged([
    'const a = <Card>{cond ? { default: () => <span /> } : {}}</Card>',
    'const a = <Card>{cond && { default: () => <span /> }}</Card>',
  ]),
})

ruleTester.run('no-empty-jsx-fragment', noEmptyJsxFragmentRule, {
  valid: [
    'const a = <>text</>',
    'const a = cond ? <A /> : null',
    'const a = <Fragment>{b}</Fragment>',
  ],
  invalid: flagged([
    'const a = <></>',
    'const a = cond ? <A /> : <></>',
    'const a = <Fragment>{/* nothing */}</Fragment>',
  ]),
})

ruleTester.run('no-module-let-write-in-react', noModuleLetWriteInReactRule, {
  valid: [
    'let pending = null; export function setPending(value) { pending = value }',
    'const holder = { value: null }; export function useHolder() { holder.value = null }',
    'let pending = null; export function useLocal() { const pending = 1; return pending }',
    'let count = 0; export function Counter() { let count = 1; count = 2; return count }',
  ],
  invalid: flagged([
    'let pending = null; export function useClear() { return () => { pending = null } }',
    'let count = 0; export function Counter() { count++; return null }',
    'let count = 0; export const Wrapped = memo(() => { count += 1; return null })',
  ]),
})

ruleTester.run('no-raw-time-read', noRawTimeReadRule, {
  valid: [
    'const d = new Date(timestamp)',
    'function* now() { return new Date(yield* Clock.currentTimeMillis) }',
    'const d = DateTime.local(2026, 1, 1)',
  ],
  invalid: flagged([
    'const d = new Date()',
    'const d = Date.now()',
    'const d = DateTime.now()',
    'const d = DateTime.utc()',
  ]),
})

ruleTester.run('no-single-use-helper', noSingleUseHelperRule, {
  valid: [
    'function double(n) { return n * 2 }\nexport const a = double(1) + double(2)',
    'export function double(n) { return n * 2 }\nconst a = double(1)',
    'function pick(n) { if (n > 1) return n; return 0 }\nexport const a = pick(1)',
  ],
  invalid: [
    { code: 'function double(n) { return n * 2 }\nexport const a = double(1)', errors: 1 },
    {
      code: 'const config = () => ({ retries: 3 })\nexport const a = config()',
      errors: [{ messageId: 'singleUseValue' }],
    },
  ],
})

ruleTester.run('no-slots-in-computed', noSlotsInComputedRule, {
  valid: [
    'const a = computed(() => props.items.length)',
    'const a = () => slots.default?.()',
    'const a = computed(() => ({ slots: 1 }))',
  ],
  invalid: flagged([
    'const a = computed(() => !!slots.default)',
    'const a = computed(() => Object.keys(slots))',
  ]),
})

ruleTester.run('prefer-effect', preferEffectRule, {
  valid: [
    'procedure.query(async ({ ctx }) => run(effect))',
    'procedure.mutation(async ({ ctx }) => { await run(effect) })',
    'procedure.handler(async ({ context }) => { const f = async () => 1; return f() })',
    'base.use(async ({ next }) => next())',
    "step.do('name', async () => 1)",
    "workflow.handle(async (input, step) => step.do('send', async () => 1))",
    'query(async (db) => db.user.count())',
    'db.transaction(async (tx) => tx.user.count())',
    'Effect.promise(async () => file.arrayBuffer())',
    'Effect.tryPromise({ try: async () => fetch(url), catch: (cause) => cause })',
    'workflows.createWorkflow({ async run() {} })',
    '() => Effect.gen(function* () { return 1 })',
    'async function draft(tx: Prisma.TransactionClient) { await tx.user.count() }',
    'const draft = async (db: Db, tx: TransactionClient) => tx.user.count()',
    {
      code: 'numbers.assign([], async (assigned, tx) => tx.user.count())',
      options: [{ boundaryCalls: ['assign'] }],
    },
    'async function draft(tx: PgTransaction<Schema>) { await tx.select() }',
    'async function draft(db: Db, tx: DbTx) { await tx.select() }',
  ],
  invalid: flagged([
    'async function load() { return 1 }',
    'const load = async () => 1',
    'const a = { async load() { return 1 } }',
    'new Promise((resolve) => setTimeout(resolve, 10))',
    'workflows.createWorkflow({ async validate() {} })',
    'auth(async (api) => api.getSession())',
    'numbers.assign([], async (assigned, tx) => tx.user.count())',
    'async function load(ctx: RequestCtx) { await ctx.db.user.count() }',
    'async function draft(client: Prisma.Client) { await client.user.count() }',
  ]),
})

ruleTester.run('require-disable-reason', requireDisableReasonRule, {
  valid: [
    '// oxlint-disable-next-line no-debugger -- fixture for the debugger test',
    '/* oxlint-disable no-debugger -- generated file */',
    '// eslint-disable-next-line no-debugger -- fixture',
    'const b = 1 // oxlint-disable-line no-debugger -- fixture',
    '// oxlint-enable no-debugger',
    '// disable the cache before the run',
    "const c = '// oxlint-disable-next-line no-debugger'",
  ],
  invalid: flagged([
    '// oxlint-disable-next-line no-debugger',
    '/* oxlint-disable no-debugger */',
    '// eslint-disable-next-line no-debugger',
    'const a = 1 // oxlint-disable-line no-debugger',
    '// oxlint-disable-next-line no-debugger --',
    '// oxlint-disable-next-line no-debugger --no-space',
  ]),
})
