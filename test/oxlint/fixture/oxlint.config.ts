import base, { effect, playwright, react, tanstackQuery, vue } from '../../../src/oxlint/index.js'

export default {
  extends: [base, vue(['vue/**']), react(['react/**']), effect(['server/**']), tanstackQuery(), playwright()],
  env: base.env,
}
