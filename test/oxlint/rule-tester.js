// @ts-check
import { RuleTester } from 'oxlint/plugins-dev'
import { describe, test } from 'vitest'

RuleTester.describe = describe
RuleTester.it = test

export const ruleTester = new RuleTester({
  languageOptions: { sourceType: 'module', parserOptions: { lang: 'tsx' } },
})
