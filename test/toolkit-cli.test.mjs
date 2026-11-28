import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const bin = fileURLToPath(new URL('../bin/dsh-zcode-plan-bridge.js', import.meta.url))
for (const command of [['status', '--json'], ['capabilities', '--json'], ['doctor', '--share']]) {
  test(`local ${command.join(' ')} emits one safe JSON document without an agent`, () => {
    const result = spawnSync(process.execPath, [bin, ...command, '--cli-path', 'missing-private-path', '--account-mode', 'start-plan'], { encoding: 'utf8', timeout: 5000 })
    assert.equal(result.status, 0, result.stderr)
    const output = JSON.parse(result.stdout)
    assert.equal(output.inference, 'not-tested')
    assert.equal(output.accountMode, 'start-plan')
    assert.doesNotMatch(result.stdout, /missing-private-path|credentials\.json|planToken|accessToken|\\Users\\/)
  })
}

test('login requires a local account ID and an explicit supported provider before launch', () => {
  for (const args of [
    [], ['--account', 'local'], ['--account', '--provider', 'zai'],
    ['--account', 'local', '--provider', 'other'], ['--account', '../local', '--provider', 'bigmodel'],
    ['--account', 'local', '--provider', 'zai', '--data-dir', './shared'],
    ['--account', 'local', '--provider', 'bigmodel', '--bind-unverified', '--bind-unverified'],
  ]) {
    const result = spawnSync(process.execPath, [bin, 'login', ...args], { encoding: 'utf8', timeout: 5000 })
    assert.equal(result.status, 2, result.stderr)
    assert.match(result.stdout, /login --account <id> --provider zai\|bigmodel/)
  }
})

test('models uses the requested data root and lists only native Start Plan routes', t => {
  const scratch = fileURLToPath(new URL('../../work/zcode-toolkit-20261114/', import.meta.url))
  fs.mkdirSync(scratch, { recursive: true })
  const root = fs.mkdtempSync(path.join(scratch, 'cli-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const cli = path.join(root, 'zcode.cjs')
  fs.writeFileSync(cli, `
    const assert = require('node:assert/strict')
    const fs = require('node:fs')
    assert.equal(process.env.ZCODE_DATA_BASE_DIR, __dirname)
    assert.equal(process.env.ZCODE_CREDENTIAL_SECRET, undefined)
    const providers = fs.existsSync(__dirname + '/empty') ? ['metered'] : ['metered', 'account:zai-start-plan', 'account:bigmodel-start-plan']
    const available = providers.map(providerId => ({ ref: { providerId, modelId: 'same' } }))
    require('node:readline').createInterface({ input: process.stdin }).on('line', text => {
      const { id, method } = JSON.parse(text)
      assert.ok(['session/create', 'session/close'].includes(method))
      console.log(JSON.stringify({ id, result: { session: { sessionId: 'fixture' }, settings: { model: { available } } } }))
    })
  `)
  const invoke = () => spawnSync(process.execPath, [bin, 'models', '--json', '--cli-path', cli, '--account-mode', 'start-plan', '--data-dir', root],
    { encoding: 'utf8', timeout: 5000, env: { ...process.env, ZCODE_CREDENTIAL_SECRET: 'fixture' } })
  let result = invoke()
  assert.equal(result.status, 0, result.stderr)
  const okModels = JSON.parse(result.stdout)
  assert.equal(okModels.ok, true)
  assert.equal(okModels.facts.catalogStatus, 'available')
  assert.equal(okModels.facts.nativeCatalogCount, 3)
  assert.equal(okModels.facts.accountChannelCount, 2)
  assert.deepEqual(okModels.facts.models.map(entry => entry.providerId), ['account:zai-start-plan', 'account:bigmodel-start-plan'])
  fs.writeFileSync(path.join(root, 'empty'), '')
  result = invoke()
  assert.equal(result.status, 1)
  const emptyModels = JSON.parse(result.stdout)
  assert.equal(emptyModels.ok, false)
  assert.equal(emptyModels.facts.catalogStatus, 'no-channel-models')
  assert.equal(emptyModels.facts.nativeCatalogCount, 1)
  assert.equal(emptyModels.facts.accountChannelCount, 0)
  assert.deepEqual(emptyModels.facts.models, [])
})

test('doctor and models mark an explicitly empty native catalog as a hard failure with host-fed guidance', t => {
  const scratch = fileURLToPath(new URL('../../work/zcode-toolkit-20261114/', import.meta.url))
  fs.mkdirSync(scratch, { recursive: true })
  const root = fs.mkdtempSync(path.join(scratch, 'empty-catalog-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const providerDir = path.join(root, 'provider')
  fs.mkdirSync(providerDir, { recursive: true })
  fs.writeFileSync(path.join(providerDir, 'zcode-builtin.json'), JSON.stringify({
    revision: 44,
    config: {
      providerConfigRules: {
        providerRules: [
          { providerId: 'account:zai-start-plan', providerName: 'Z.AI Start Plan', config: { access: { type: 'zhipu-account' }, api: { type: 'anthropic-messages' } } },
        ],
      },
    },
  }))
  const cli = path.join(root, 'zcode.cjs')
  fs.writeFileSync(cli, `
    require('node:readline').createInterface({ input: process.stdin }).on('line', text => {
      const { id, method } = JSON.parse(text)
      if (method === 'session/create') {
        console.log(JSON.stringify({ id, result: { session: { sessionId: 'empty-probe' }, settings: { model: { available: [] } } } }))
      } else {
        console.log(JSON.stringify({ id, result: {} }))
      }
    })
  `)
  const doctorJson = spawnSync(process.execPath, [bin, 'doctor', '--json', '--cli-path', cli, '--data-dir', root], { encoding: 'utf8', timeout: 10000 })
  assert.equal(doctorJson.status, 1, doctorJson.stderr)
  const parsedDoctor = JSON.parse(doctorJson.stdout)
  assert.equal(parsedDoctor.ok, false)
  assert.equal(parsedDoctor.facts.catalogStatus, 'empty')
  assert.deepEqual(parsedDoctor.facts.catalog, [])
  assert.equal(parsedDoctor.facts.nativeCatalogCount, 0)
  assert.equal(parsedDoctor.facts.accountChannelCount, 0)
  assert.ok(parsedDoctor.facts.hardFailures.includes('empty-native-catalog'))

  const doctorText = spawnSync(process.execPath, [bin, 'doctor', '--cli-path', cli, '--data-dir', root], { encoding: 'utf8', timeout: 10000 })
  assert.equal(doctorText.status, 1, doctorText.stderr)
  assert.match(doctorText.stdout, /FAIL: native model catalog is empty/)
  assert.match(doctorText.stdout, /provider\/updateAccountConfig/)
  assert.match(doctorText.stdout, /FAIL: one or more required checks failed/)

  const modelsJson = spawnSync(process.execPath, [bin, 'models', '--json', '--cli-path', cli, '--data-dir', root], { encoding: 'utf8', timeout: 10000 })
  assert.equal(modelsJson.status, 1, modelsJson.stderr)
  const parsedModels = JSON.parse(modelsJson.stdout)
  assert.equal(parsedModels.ok, false)
  assert.equal(parsedModels.facts.catalogStatus, 'empty')
  assert.equal(parsedModels.facts.nativeCatalogCount, 0)
  assert.equal(parsedModels.facts.accountChannelCount, 0)
  assert.deepEqual(parsedModels.facts.models, [])

  const turnResult = spawnSync(process.execPath, [bin, 'turn', 'hi', '--json', '--cli-path', cli, '--data-dir', root], { encoding: 'utf8', timeout: 15000 })
  assert.equal(turnResult.status, 1, turnResult.stderr)
  const parsedTurn = JSON.parse(turnResult.stdout)
  assert.equal(parsedTurn.ok, false)
  assert.equal(parsedTurn.facts.catalogStatus, 'empty')
})

test('doctor distinguishes personal-only catalogs, non-start-plan account catalogs, and probe failures', t => {
  const scratch = fileURLToPath(new URL('../../work/zcode-toolkit-20261114/', import.meta.url))
  fs.mkdirSync(scratch, { recursive: true })
  const root = fs.mkdtempSync(path.join(scratch, 'doctor-modes-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const providerDir = path.join(root, 'provider')
  fs.mkdirSync(providerDir, { recursive: true })
  fs.writeFileSync(path.join(providerDir, 'zcode-builtin.json'), JSON.stringify({
    revision: 44,
    config: {
      providerConfigRules: {
        providerRules: [
          { providerId: 'account:zai-start-plan', providerName: 'Z.AI Start Plan', config: { access: { type: 'zhipu-account' }, api: { type: 'anthropic-messages' } } },
        ],
      },
    },
  }))
  const cli = path.join(root, 'zcode.cjs')
  fs.writeFileSync(cli, `
    const fs = require('node:fs')
    const mode = fs.readFileSync(__dirname + '/mode', 'utf8').trim()
    require('node:readline').createInterface({ input: process.stdin }).on('line', text => {
      const { id, method } = JSON.parse(text)
      if (method === 'session/create') {
        if (mode === 'error') {
          console.log(JSON.stringify({ id, error: { message: 'probe boom' } }))
          return
        }
        const available = mode === 'personal'
          ? [{ ref: { providerId: 'zai-api', modelId: 'GLM-5.3' } }]
          : [{ ref: { providerId: 'account:zai-individual-coding-plan', modelId: 'GLM-5.3' } }]
        console.log(JSON.stringify({ id, result: { session: { sessionId: 'mode-probe' }, settings: { model: { available } } } }))
      } else {
        console.log(JSON.stringify({ id, result: {} }))
      }
    })
  `)

  fs.writeFileSync(path.join(root, 'mode'), 'personal')
  const personalText = spawnSync(process.execPath, [bin, 'doctor', '--cli-path', cli, '--data-dir', root], { encoding: 'utf8', timeout: 10000 })
  assert.equal(personalText.status, 0, personalText.stderr)
  assert.match(personalText.stdout, /WARN: 0 account:\* plan models were reported/)
  assert.match(personalText.stdout, /provider\/updateAccountConfig/)

  fs.writeFileSync(path.join(root, 'mode'), 'coding-plan')
  const codingPlanText = spawnSync(process.execPath, [bin, 'doctor', '--account-mode', 'start-plan', '--cli-path', cli, '--data-dir', root], { encoding: 'utf8', timeout: 10000 })
  assert.equal(codingPlanText.status, 1, codingPlanText.stderr)
  assert.match(codingPlanText.stdout, /reported 1 model\(s\) \(1 account:\* model\(s\)\)/)
  assert.doesNotMatch(codingPlanText.stdout, /provider\/updateAccountConfig/)

  fs.writeFileSync(path.join(root, 'mode'), 'error')
  const failedJson = spawnSync(process.execPath, [bin, 'doctor', '--json', '--cli-path', cli, '--data-dir', root], { encoding: 'utf8', timeout: 10000 })
  assert.equal(failedJson.status, 1, failedJson.stderr)
  const parsedFailed = JSON.parse(failedJson.stdout)
  assert.equal(parsedFailed.ok, false)
  assert.equal(parsedFailed.facts.catalogStatus, 'probe-failed')
  assert.ok(parsedFailed.facts.hardFailures.includes('catalog-probe-failed'))
})
