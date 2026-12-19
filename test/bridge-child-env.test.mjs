import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { prepareBridgeCliSettings } from '../lib/app-server.js'
import { resolveOptions } from '../lib/index.js'

function tempDir(t) {
  const scratch = fileURLToPath(new URL('../../work/zcode-bridge-child-env/', import.meta.url))
  fs.mkdirSync(scratch, { recursive: true })
  const dir = fs.mkdtempSync(path.join(scratch, 'case-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('prepareBridgeCliSettings disables only Keeper hooks and duplicate retry plugins without mutating user settings', t => {
  const dir = tempDir(t)
  const settingsDir = path.join(dir, '.zcode', 'cli')
  fs.mkdirSync(settingsDir, { recursive: true })
  const source = path.join(settingsDir, 'setting.json')
  const original = {
    plugins: {
      enabledPlugins: {
        'computer-use@zcode-plugins-official': true,
        'zcode-retry-keeper@tangyixiao-zcode-community': true,
        'zcode-retry-keeper-preview@tangyixiao-zcode-recovery-preview': true,
        'zcode-community-retry@tangyixiao-zcode-community': true,
        'zcode-retry-preview@tangyixiao-zcode-recovery-preview': true,
      },
      options: { 'zcode-retry-keeper@tangyixiao-zcode-community': { settingsFile: source } },
    },
  }
  const originalRaw = JSON.stringify(original)
  fs.writeFileSync(source, originalRaw, 'utf8')

  const managedFile = prepareBridgeCliSettings(resolveOptions({ communityRetry: { enabled: true } }), dir, dir)
  assert.ok(managedFile)
  const managed = JSON.parse(fs.readFileSync(managedFile, 'utf8'))
  assert.equal(managed.plugins.enabledPlugins['computer-use@zcode-plugins-official'], true)
  assert.equal(managed.plugins.enabledPlugins['zcode-retry-keeper@tangyixiao-zcode-community'], false)
  assert.equal(managed.plugins.enabledPlugins['zcode-retry-keeper-preview@tangyixiao-zcode-recovery-preview'], false)
  assert.equal(managed.plugins.enabledPlugins['zcode-community-retry@tangyixiao-zcode-community'], false)
  assert.equal(managed.plugins.enabledPlugins['zcode-retry-preview@tangyixiao-zcode-recovery-preview'], false)
  assert.equal(fs.readFileSync(source, 'utf8'), originalRaw)

  const unmanagedFile = prepareBridgeCliSettings(resolveOptions({ communityRetry: { enabled: false } }), dir, dir)
  assert.ok(unmanagedFile)
  const unmanaged = JSON.parse(fs.readFileSync(unmanagedFile, 'utf8'))
  assert.equal(unmanaged.plugins.enabledPlugins['zcode-retry-keeper@tangyixiao-zcode-community'], false)
  assert.equal(unmanaged.plugins.enabledPlugins['zcode-community-retry@tangyixiao-zcode-community'], true)
})

test('prepareBridgeCliSettings returns undefined when no conflicting plugins are enabled', t => {
  const dir = tempDir(t)
  const settingsDir = path.join(dir, '.zcode', 'cli')
  fs.mkdirSync(settingsDir, { recursive: true })
  assert.equal(prepareBridgeCliSettings(resolveOptions({}), dir, dir), undefined)
  fs.writeFileSync(path.join(settingsDir, 'setting.json'), JSON.stringify({ plugins: { enabledPlugins: { 'computer-use@zcode-plugins-official': true } } }), 'utf8')
  assert.equal(prepareBridgeCliSettings(resolveOptions({ communityRetry: { enabled: true } }), dir, dir), undefined)
})
