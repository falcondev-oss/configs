// @ts-check
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { expect, onTestFinished, test } from 'vitest'

const root = fileURLToPath(new URL('..', import.meta.url))

/**
 * A temporary project that has this package installed as `@falcondev-oss/configs`.
 * @returns {string}
 */
function project() {
  const dir = mkdtempSync(path.join(tmpdir(), 'configs-'))
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(path.join(dir, 'node_modules/@falcondev-oss'), { recursive: true })
  symlinkSync(root, path.join(dir, 'node_modules/@falcondev-oss/configs'))
  writeFileSync(path.join(dir, 'package.json'), '{ "type": "module", "private": true }\n')
  return dir
}

test('oxfmt formats with the shared options and extra ignore patterns', () => {
  const dir = project()
  writeFileSync(
    path.join(dir, 'oxfmt.config.ts'),
    `import base from '@falcondev-oss/configs/oxfmt'

export default { ...base, ignorePatterns: [...base.ignorePatterns, 'generated/'] }
`,
  )
  writeFileSync(path.join(dir, 'a.ts'), 'export const a = { "b-c": "d", e: 1 };\n')
  mkdirSync(path.join(dir, 'generated'))
  writeFileSync(path.join(dir, 'generated/b.ts'), 'export const b = "kept";\n')

  const { status, stderr } = spawnSync('oxfmt', ['.'], { cwd: dir, encoding: 'utf8' })

  expect(stderr).toBe('')
  expect(status).toBe(0)
  expect(readFileSync(path.join(dir, 'a.ts'), 'utf8')).toBe(
    "export const a = { 'b-c': 'd', 'e': 1 }\n",
  )
  expect(readFileSync(path.join(dir, 'generated/b.ts'), 'utf8')).toBe('export const b = "kept";\n')
})

test('fallow extends the shared config from the installed package', () => {
  const dir = project()
  writeFileSync(
    path.join(dir, '.fallowrc.json'),
    JSON.stringify({
      extends: ['npm:@falcondev-oss/configs/src/fallow/fallow.jsonc'],
      rules: { 'duplicate-exports': 'error' },
    }),
  )

  const { status, stdout } = spawnSync('fallow', ['config'], {
    cwd: dir,
    encoding: 'utf8',
  })

  expect(status).toBe(0)
  const config = JSON.parse(stdout)
  expect(config.includeEntryExports).toBe(true)
  expect(config.ignoreFindings).toEqual(['**/*.css'])
  expect(config.ignoreExports).toEqual([
    { file: '**/*.config.{js,ts,mjs,mts,cjs,cts}', exports: ['default'] },
  ])
  expect(config.rules).toMatchObject({
    'unused-exports': 'error',
    'circular-dependencies': 'off',
    'unused-catalog-entries': 'error',
    'duplicate-exports': 'error',
  })
})
