// @ts-check
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { expect, test } from 'vitest'

const fixture = fileURLToPath(new URL('fixture', import.meta.url))

test('base config and presets report on the files they scope', () => {
  const { stdout, stderr } = spawnSync('oxlint', ['--format', 'unix'], {
    cwd: fixture,
    encoding: 'utf8',
  })
  expect(stderr).toBe('')
  const reports = stdout
    .split('\n')
    .flatMap((line) => {
      const match = /^(?<file>[^:]+):\d+:\d+: .* \[Error\/(?<rule>[^\]]+)\]$/.exec(line)
      return match?.groups ? [`${match.groups.file} ${match.groups.rule}`] : []
    })
    .toSorted((a, b) => a.localeCompare(b))
  expect(reports).toMatchSnapshot()
})
