/**
 * Diagnostics for the ZCode bridge: environment checks and protocol probes that need
 * no running DSH host.
 *
 * These started life as ten throwaway scripts (`probe-app-server`, `probe-full-flow`,
 * `probe-plan-provider`, `probe-setmodel`, ...) that each hard-coded one developer's
 * install path and had to be edited to ask a different question. They are consolidated
 * here into subcommands behind one entry point (`dsh-zcode-plan-bridge <command>`),
 * with shared JSON-RPC plumbing and read-only-by-default output.
 *
 * `status`, `capabilities` and `doctor --share` stay local. Other discovery commands
 * start the real app-server and may read its network catalog; `turn` and `image`
 * additionally send generation turns and consume the selected account's quota.
 *
 * Usage:
 *   node bin/dsh-zcode-plan-bridge.js doctor
 *   node bin/dsh-zcode-plan-bridge.js models
 *   node bin/dsh-zcode-plan-bridge.js protocol
 *   node bin/dsh-zcode-plan-bridge.js turn [prompt]
 *   node bin/dsh-zcode-plan-bridge.js image <file>
 *
 * @module lib/diagnostics
 */

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { VERSION as COMMUNITY_RETRY_VERSION } from '../community/runtime/config.mjs'
import { localStatus, shareableStatus } from './toolkit-diagnostics.js'
import { ToolkitSettingsStore, accountScope } from './toolkit-state.js'
import { defaultSettingsPath } from './toolkit-runtime.js'

import { loginProfile } from './zswitch-profiles.js'
import { accountId } from './zswitch.js'
import {
  DEFAULT_REASONING_LEVEL,
  buildChildEnv,
  collapseCatalog,
  desktopStandaloneCatalog,
  isStartPlanProvider,
  computeBuiltinRevision,
  locateZcodeCli,
  pickCatalogEntry,
  readBuiltinInventory,
  readModelCatalog,
  readCurrentModel,
  resolveBuiltinRuntime,
} from './zcode-runtime.js'

/**
 * @typedef {object} DiagnosticIo
 * @property {(line: string) => void} info Normal progress line.
 * @property {(line: string) => void} warn Warning line (something to fix).
 * @property {(line: string) => void} fail Failure line (something is broken).
 * @property {(line: string) => void} detail Indented detail line.
 * @property {(summary: DiagnosticSummary) => void} report Emit the machine-readable summary.
 */

/**
 * What a diagnostic run found.
 *
 * @typedef {object} DiagnosticSummary
 * @property {string} command Subcommand that ran.
 * @property {boolean} ok Whether everything required was present.
 * @property {Record<string, unknown>} facts Collected values.
 */

/**
 * Options every subcommand accepts. `allowTools` is the important one: probes spawn a
 * real app-server agent under this user's account, so tool permission requests are
 * denied unless the caller opted in with `--allow-tools`.
 *
 * @typedef {object} DiagnosticOptions
 * @property {string} [zcodeCliPath] Path to zcode.cjs ('' = auto-detect).
 * @property {string} [zcodeDataBaseDir] ZCode data root ('' = user home).
 * @property {string} [accountMode] Requested channel.
 * @property {string} [model] Model id requested by the `turn` command.
 * @property {boolean} [allowTools] Auto-approve tool permission requests.
 */

/**
 * Default console sink.
 *
 * Every severity writes to stdout, not stderr. A diagnostic report is one ordered
 * narrative -- a step heading, then that step's findings -- and splitting it across two
 * streams destroys the order as soon as output is piped or captured (observed: a
 * "not found" line surfacing under the *next* step's heading). The exit code, plus the
 * `ok` field of the `--json` summary, carry the machine-readable verdict instead.
 *
 * @type {DiagnosticIo}
 */
export const consoleIo = {
  info: (line) => console.log(line),
  warn: (line) => console.log(line),
  fail: (line) => console.log(line),
  detail: (line) => console.log(`  ${line}`),
  report: () => {},
}

/**
 * Read the plugin's own package metadata (name/version) without importing the plugin,
 * so `doctor` stays usable when the plugin cannot load against the host.
 *
 * @returns {{ name: string, version: string }} Package identity, or placeholders.
 */
export function readOwnPackage() {
  try {
    const file = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'package.json')
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
    return { name: String(raw.name ?? 'dsh-zcode-plan-bridge'), version: String(raw.version ?? '0.0.0') }
  } catch {
    return { name: 'dsh-zcode-plan-bridge', version: '0.0.0' }
  }
}

const HOST_FED_CATALOG_CAUSE =
  'newer ZCode Desktop kernels (e.g. bundled CLI 0.18.0 / Desktop 3.19.1+) expect ZCode Desktop to deliver account:* providers via provider/updateAccountConfig and supply runtime headers; a standalone-spawned app-server cannot self-populate account:* plan catalogs.'

/**
 * `doctor`: check every local precondition for the Start Plan channel, in the order the
 * bridge needs them at runtime. Each failure names the option that fixes it.
 *
 * @param {DiagnosticIo} io Output sink.
 * @param {DiagnosticOptions} [options] Configuration overrides.
 * @returns {Promise<DiagnosticSummary>} Collected facts.
 */
export async function doctor(io, options = {}) {
  /** @type {Record<string, unknown>} */
  const facts = {}
  /** @type {string[]} */
  const hardFailures = []
  let ok = true
  let hasBuiltinAccountProviders = false
  const pkg = readOwnPackage()
  io.info(`${pkg.name} ${pkg.version} — local diagnostics`)
  io.info('')

  // 1. Node runtime.
  io.info('1. Node runtime')
  io.detail(`node ${process.version} (${process.platform}/${process.arch}), execPath ${process.execPath}`)
  const major = Number(process.versions.node.split('.')[0])
  if (major < 22) {
    io.fail(`   FAIL: Node ${process.version} is too old for the harness runtime (needs >= 22)`)
    hardFailures.push('node-version')
    ok = false
  }
  facts.node = process.version

  // 2. The bundled ZCode CLI.
  io.info('2. ZCode CLI (zcode.cjs)')
  const cliPath = locateZcodeCli(options.zcodeCliPath)
  if (cliPath === '') {
    io.fail('   FAIL: not found: install the ZCode desktop client, or set the zcodeCliPath option / ZCODE_CLI_PATH')
    hardFailures.push('cli-missing')
    ok = false
  } else if (!fs.existsSync(cliPath)) {
    io.fail(`   FAIL: configured path does not exist: ${cliPath}`)
    hardFailures.push('cli-missing')
    ok = false
  } else {
    io.detail(`found ${cliPath}`)
  }
  facts.zcodeCliPath = cliPath
  const retryBootstrap = fileURLToPath(new URL('../community/bin/agent.cjs', import.meta.url))
  facts.communityRetry = { version: COMMUNITY_RETRY_VERSION, packaged: fs.existsSync(retryBootstrap), bootstrap: retryBootstrap,
    activation: 'opt-in; check loaded runtime separately from package presence' }
  io.detail(`community retry ${COMMUNITY_RETRY_VERSION}: ${fs.existsSync(retryBootstrap) ? 'packaged (opt-in)' : 'missing loader'}`)

  // 3. The builtin runtime the CLI resolves (informational: nothing is injected).
  io.info('3. ZCode builtin runtime (zcode-builtin.json)')
  const builtin = resolveBuiltinRuntime(options.zcodeDataBaseDir, cliPath)
  if (builtin === undefined) {
    io.fail('   FAIL: not found: launch the ZCode client once and sign in, or let the CLI use its bundled release')
    hardFailures.push('builtin-missing')
    ok = false
  } else {
    io.detail(`version ${builtin.version} (${builtin.source})`)
    io.detail(`file    ${builtin.activeFilePath}`)
    try {
      const inventory = readBuiltinInventory(builtin.activeFilePath)
      hasBuiltinAccountProviders = inventory.providers.some((provider) => provider.id.startsWith('account:'))
      io.detail(`registry revision ${String(inventory.revision)}`)
      io.detail(`providers: ${inventory.providers.map((provider) => provider.id).join(', ') || '(none)'}`)
      io.detail(`configSource revision = ${computeBuiltinRevision(builtin.activeFilePath)}`)
      facts.builtin = {
        version: builtin.version,
        source: builtin.source,
        revision: inventory.revision,
        providers: inventory.providers.map((provider) => provider.id),
      }
    } catch (/** @type {any} */ error) {
      io.fail(`   FAIL: cannot read the builtin file: ${error?.message ?? error}`)
      hardFailures.push('builtin-unreadable')
      ok = false
    }
  }

  io.info('4. Native login')
  facts.credentials = localStatus(options).credentials
  io.detail(facts.credentials === 'present'
    ? 'Local login file present. Authentication is managed by ZCode.'
    : 'Local login file unavailable. Sign in through ZCode to use the desktop account.')
  io.detail('For an independent DSH account, run login --account <id> --provider zai|bigmodel.')

  // 5. What DSH will be offered. The catalogue comes from the CLI itself, so this step
  //    is only meaningful when the CLI is present; it runs a throwaway session and closes
  //    it, which costs nothing (no turn is sent).
  io.info('5. Models the CLI reports to DSH')
  if (cliPath === '' || !fs.existsSync(cliPath)) {
    io.warn('   skipped: no CLI to ask')
  } else {
    const probe = await probeCatalog(cliPath, options)
    const accountCount = probe.rawCatalog.filter((entry) => entry.providerId.startsWith('account:')).length
    facts.nativeCatalogCount = probe.rawCatalog.length
    facts.accountChannelCount = accountCount
    if (probe.error !== undefined) {
      io.fail(`   FAIL: could not read the native catalog: ${probe.error}`)
      facts.catalogStatus = 'probe-failed'
      facts.catalog = []
      hardFailures.push('catalog-probe-failed')
      ok = false
    } else if (probe.catalog.length === 0) {
      ok = false
      facts.catalog = []
      if (probe.rawCatalog.length === 0) {
        facts.catalogStatus = 'empty'
        hardFailures.push('empty-native-catalog')
        io.fail(probe.explicitEmpty
          ? '   FAIL: native model catalog is empty (settings.model.available = []); standalone app-server reported no models'
          : '   FAIL: native model catalog is empty (no usable models reported in settings.model.available)')
      } else {
        facts.catalogStatus = 'no-channel-models'
        hardFailures.push('no-channel-models')
        io.fail(`   FAIL: no models matched the selected channel (${options.accountMode ?? 'standalone'}); standalone app-server reported ${probe.rawCatalog.length} model(s) (${accountCount} account:* model(s))`)
      }
      if (accountCount === 0) io.detail(`cause: ${HOST_FED_CATALOG_CAUSE}`)
    } else {
      facts.catalogStatus = 'available'
      const entries = options.accountMode === 'start-plan' ? probe.catalog : collapseCatalog(probe.catalog)
      for (const entry of entries) {
        io.detail(`${entry.providerId} / ${entry.modelId} — ctx ${String(entry.contextWindow ?? '?')}, max out ${String(entry.maxOutputTokens ?? '?')}${entry.supportsImage ? ', image' : ''}`)
      }
      if (accountCount === 0 && hasBuiltinAccountProviders) {
        io.warn('   WARN: 0 account:* plan models were reported (only personal providers from provider_config.json are available)')
        io.detail(`cause: ${HOST_FED_CATALOG_CAUSE}`)
      }
      facts.catalog = entries.map((entry) => ({
        providerId: entry.providerId,
        modelId: entry.modelId,
        contextWindow: entry.contextWindow ?? null,
        maxOutputTokens: entry.maxOutputTokens ?? null,
        reasoningLevels: entry.reasoningLevels,
      }))
    }
  }
  if (hardFailures.length > 0) facts.hardFailures = hardFailures
  io.info('')
  if (ok) io.info('The native catalog is available. `turn` verifies generation and consumes quota.')
  else io.fail('FAIL: one or more required checks failed; fix the hard failures above before using DSH or trying `turn`.')
  const summary = { command: 'doctor', ok, facts }
  io.report(summary)
  return summary
}

/** @param {any} created @param {DiagnosticOptions} options */
function channelCatalog(created, options) {
  const catalog = readModelCatalog(created)
  return options.accountMode === 'start-plan' ? catalog.filter(entry => isStartPlanProvider(entry.providerId)) : catalog
}

/** Resolve the requested native route before a diagnostic turn can spend quota. @param {any} created @param {DiagnosticOptions} options */
function probeRoute(created, options) {
  const catalog = channelCatalog(created, options)
  const wanted = options.model ?? ''
  if (options.accountMode !== 'start-plan') return pickCatalogEntry(catalog, wanted)
  if (wanted) {
    const providers = new Set(catalog.filter(entry => entry.modelId === wanted).map(entry => entry.providerId))
    if (providers.size > 1) throw new Error('Several Start Plan providers advertise that model. Pass --model <providerId>/<modelId>.')
    return pickCatalogEntry(catalog, wanted)
  }
  const current = readCurrentModel(created)
  const selected = catalog.find(entry => entry.providerId === current?.providerId && entry.modelId === current.modelId)
  if (selected) return selected
  if (new Set(catalog.map(entry => entry.providerId)).size > 1) throw new Error('Several Start Plan providers are available. Pass --model <providerId>/<modelId>.')
  return catalog[0]
}

/**
 * Structured result of a read-only `session/create` catalogue probe.
 *
 * @typedef {object} CatalogProbeResult
 * @property {import('./zcode-runtime.js').CatalogEntry[]} rawCatalog Unfiltered entries from `settings.model.available`.
 * @property {import('./zcode-runtime.js').CatalogEntry[]} catalog Entries matching the requested channel.
 * @property {boolean} explicitEmpty Whether `settings.model.available` was explicitly an empty array.
 * @property {string | undefined} error Probe error message when `session/create` failed.
 */

/**
 * Ask a throwaway app-server session for its model catalogue, then close the session.
 *
 * `listModels` in the bridge does the same thing, so this doubles as a check that the
 * catalogue path works at all. No turn is sent, so no quota is spent.
 *
 * @param {string} cliPath Path to zcode.cjs.
 * @param {DiagnosticOptions} options Probe configuration.
 * @returns {Promise<CatalogProbeResult>} Catalogue probe result.
 */
async function probeCatalog(cliPath, options) {
  const server = new ProbeServer(cliPath, options)
  try {
    const created = await server.request('session/create', {
      workspace: { workspacePath: os.homedir(), workspaceKey: 'dsh-zcode-plan-bridge-diagnostics' },
    })
    const rawCatalog = readModelCatalog(created)
    const catalog = channelCatalog(created, options)
    const explicitEmpty = Array.isArray(created?.settings?.model?.available) && created.settings.model.available.length === 0
    const sessionId = created?.session?.sessionId
    if (typeof sessionId === 'string' && sessionId !== '') {
      // Close it: the probe must not leave a ghost session in the client's GUI session list.
      try {
        await server.request('session/close', { sessionId }, 15_000)
      } catch {
        /* Closing is best-effort. */
      }
    }
    return { rawCatalog, catalog, explicitEmpty, error: undefined }
  } catch (/** @type {any} */ error) {
    return { rawCatalog: [], catalog: [], explicitEmpty: false, error: String(error?.message ?? error) }
  } finally {
    server.kill()
  }
}

/**
 * `models`: print the model catalogue the CLI reports, i.e. exactly what DSH will offer.
 *
 * @param {DiagnosticIo} io Output sink.
 * @param {DiagnosticOptions} [options] Configuration overrides.
 * @returns {Promise<DiagnosticSummary>} Collected facts.
 */
export async function models(io, options = {}) {
  const cliPath = locateZcodeCli(options.zcodeCliPath)
  if (cliPath === '') {
    io.fail('no ZCode CLI found (set zcodeCliPath or ZCODE_CLI_PATH)')
    const failed = { command: 'models', ok: false, facts: {} }
    io.report(failed)
    return failed
  }
  const probe = await probeCatalog(cliPath, options)
  const accountCount = probe.rawCatalog.filter((entry) => entry.providerId.startsWith('account:')).length
  if (probe.catalog.length === 0) {
    const catalogStatus = probe.error !== undefined ? 'probe-failed' : probe.rawCatalog.length === 0 ? 'empty' : 'no-channel-models'
    if (probe.error !== undefined) {
      io.fail(`FAIL: Could not read the native catalog: ${probe.error}`)
    } else if (probe.rawCatalog.length === 0) {
      io.fail(probe.explicitEmpty
        ? 'FAIL: The native catalog is empty (settings.model.available = []).'
        : 'FAIL: The native catalog is empty (no usable models reported in settings.model.available).')
      io.detail(`cause: ${HOST_FED_CATALOG_CAUSE}`)
    } else {
      io.fail(`FAIL: The native catalog has no models for the selected channel (${options.accountMode ?? 'standalone'}); standalone app-server reported ${probe.rawCatalog.length} model(s) (${accountCount} account:* model(s)).`)
      if (accountCount === 0) io.detail(`cause: ${HOST_FED_CATALOG_CAUSE}`)
    }
    const failed = {
      command: 'models',
      ok: false,
      facts: {
        zcodeCliPath: cliPath,
        catalogStatus,
        nativeCatalogCount: probe.rawCatalog.length,
        accountChannelCount: accountCount,
        models: [],
      },
    }
    io.report(failed)
    return failed
  }
  const catalog = probe.catalog
  io.info(`models reported by ${cliPath}`)
  io.info('')
  const collapsed = options.accountMode === 'start-plan' ? catalog : collapseCatalog(catalog)
  for (const entry of collapsed) {
    io.info(`${entry.providerId} / ${entry.modelId}`)
    io.detail(`label     ${entry.label}${entry.providerLabel === entry.label ? '' : ` (${entry.providerLabel})`}`)
    io.detail(`context   ${String(entry.contextWindow ?? 'unreported')} tokens`)
    io.detail(`max out   ${String(entry.maxOutputTokens ?? 'unreported')} tokens`)
    io.detail(`reasoning ${entry.reasoningLevels.length === 0 ? 'unreported' : entry.reasoningLevels.join(' / ')}${entry.defaultReasoningLevel === undefined ? '' : ` (default ${entry.defaultReasoningLevel})`}`)
    io.detail(`image     ${entry.supportsImage ? 'supported' : 'not supported'}`)
  }
  io.info('')
  io.info(options.accountMode === 'start-plan'
    ? 'For a model listed by multiple Start Plan providers, use <providerId>/<modelId>.'
    : `DSH model ids are the modelIds above (${collapsed.length} after collapsing duplicate providers).`)
  const summary = {
    command: 'models',
    ok: true,
    facts: {
      zcodeCliPath: cliPath,
      catalogStatus: 'available',
      nativeCatalogCount: probe.rawCatalog.length,
      accountChannelCount: accountCount,
      models: collapsed.map((entry) => ({
        providerId: entry.providerId,
        modelId: entry.modelId,
        contextWindow: entry.contextWindow ?? null,
        maxOutputTokens: entry.maxOutputTokens ?? null,
        reasoningLevels: entry.reasoningLevels,
        supportsImage: entry.supportsImage,
      })),
    },
  }
  io.report(summary)
  return summary
}

/**
 * One decoded JSON-RPC message.
 *
 * @typedef {object} ProbeMessage
 * @property {number | string | undefined} [id] Request/response id.
 * @property {string | undefined} [method] Method name.
 * @property {any} [params] Parameters.
 * @property {any} [result] Response result.
 * @property {{ message?: unknown } | undefined} [error] Response error.
 */

/** Handle on a spawned app-server used by the probes. */
class ProbeServer {
  /**
   * @param {string} cliPath Path to zcode.cjs.
   * @param {DiagnosticOptions} [settings] Spawn settings.
   */
  constructor(cliPath, settings = {}) {
    /** Whether probes auto-approve tool permission requests (opt-in only). */
    this.allowTools = settings.allowTools === true
    this.nextId = 1
    /** @type {Map<number, { resolve: (value: any) => void, reject: (error: any) => void }>} */
    this.pending = new Map()
    /** @type {ProbeMessage[]} */
    this.events = []
    /** @type {Set<(message: ProbeMessage) => void>} */
    this.listeners = new Set()
    const env = buildChildEnv([])
    const base = settings.zcodeDataBaseDir?.trim() || process.env.ZCODE_DATA_BASE_DIR?.trim()
    if (base) env.ZCODE_DATA_BASE_DIR = path.resolve(base)
    const catalog = desktopStandaloneCatalog(cliPath)
    if (catalog) env.ZCODE_BUILTIN_PROVIDER_CONFIG_FILE = catalog
    this.child = spawn(process.execPath, [cliPath, 'app-server', '--surface', 'terminal', '--no-color'], {
      cwd: os.homedir(),
      env,
      windowsHide: true,
    })
    this.child.stdout.setEncoding('utf8')
    const reader = createInterface({ input: this.child.stdout })
    reader.on('line', (line) => this.onLine(line))
    this.child.stderr.setEncoding('utf8')
    this.child.stderr.on('data', (/** @type {string} */ chunk) => {
      const text = chunk.trim()
      if (text !== '') this.events.push({ method: 'stderr', params: text.slice(0, 400) })
    })
    this.child.on('exit', (/** @type {number | null} */ code) => {
      for (const entry of this.pending.values()) entry.reject(new Error(`app-server exited (code=${code})`))
      this.pending.clear()
    })
  }

  /**
   * Parse one stdout line.
   *
   * @param {string} line One line of stdout.
   * @returns {void}
   */
  onLine(line) {
    const text = line.trim()
    if (text === '') return
    /** @type {ProbeMessage} */
    let message
    try {
      message = JSON.parse(text)
    } catch {
      this.events.push({ method: 'raw', params: text.slice(0, 400) })
      return
    }
    if (message.id !== undefined && message.method === undefined) {
      const entry = this.pending.get(Number(message.id))
      if (entry !== undefined) {
        this.pending.delete(Number(message.id))
        if (message.error !== undefined) entry.reject(new Error(String(message.error.message ?? 'rpc error')))
        else entry.resolve(message.result)
      }
      return
    }
    // A server-initiated request must be answered, or the agent stalls.
    if (message.method !== undefined && message.id !== undefined) {
      this.events.push({ method: `server-request:${message.method}`, params: message.params })
      this.write({ id: message.id, result: this.automaticReply(message.method, message.params) })
      return
    }
    if (message.method !== undefined) {
      this.events.push(message)
      for (const listener of this.listeners) listener(message)
    }
  }

  /**
   * Reply used by the probes for server-initiated requests.
   *
   * @param {string} method Requested method.
   * @param {any} params Request parameters.
   * @returns {any} Reply payload.
   */
  automaticReply(method, params) {
    if (method === 'session/requestRuntimePreferences') {
      return {
        nativeSearchEnhancementsEnabled: false,
        memoryEnabled: false,
        askUserQuestionAutoResolutionEnabled: true,
        modelContextBudgetStrategy: 'preflight-v1',
      }
    }
    // Diagnostic probes start a real app-server agent with this user's account, so they
    // follow the same fail-closed default as the plugin: a probe run is not a reason to
    // grant unattended tool execution. Pass `--allow-tools` to the probe commands to opt
    // in explicitly. Unknown `approvalMode` values fail closed here too (3.15+ kernels
    // may attach `user-once`, which a bare decision already satisfies).
    if (method === 'interaction/requestPermission') {
      const approvalMode = typeof params?.approvalMode === 'string' ? params.approvalMode : ''
      if (approvalMode !== '' && approvalMode !== 'user-once') {
        return { decision: 'deny', reason: `Unknown approvalMode "${approvalMode}"; denied by the diagnostic probe.` }
      }
      return this.allowTools
        ? { decision: 'allow' }
        : { decision: 'deny', reason: 'Diagnostic probes deny tool permission by default.' }
    }
    if (/approval|permission/i.test(method)) {
      return { decision: 'deny', reason: 'Unknown permission method; denied by the diagnostic probe.' }
    }
    if (method === 'interaction/browserList') return { browsers: [] }
    if (method === 'interaction/requestProviderRuntimeHeaders') {
      return { headersApplied: false, errorMessage: 'Provider authentication is managed by the ZCode CLI.' }
    }
    return {}
  }

  /**
   * Write one message to the child.
   *
   * @param {Record<string, unknown>} message Message to send.
   * @returns {void}
   */
  write(message) {
    this.child.stdin.write(JSON.stringify(message) + '\n')
  }

  /**
   * Send a request and await its response.
   *
   * @param {string} method Method name.
   * @param {unknown} params Parameters.
   * @param {number} [timeoutMs] Timeout (default 30s).
   * @returns {Promise<any>} Response result.
   */
  request(method, params, timeoutMs = 30_000) {
    const id = this.nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`${method} timed out after ${timeoutMs}ms`))
      }, timeoutMs)
      this.pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer)
          resolve(value)
        },
        reject: (error) => {
          clearTimeout(timer)
          reject(error)
        },
      })
      this.write({ id, method, params })
    })
  }

  /**
   * Run `action` and collect the notifications that arrive meanwhile.
   *
   * @param {(record: (message: ProbeMessage) => void) => Promise<void>} action Work to run.
   * @returns {Promise<ProbeMessage[]>} Notifications observed during the action.
   */
  async collect(action) {
    /** @type {ProbeMessage[]} */
    const collected = []
    /** @param {ProbeMessage} message */
    const listener = (message) => collected.push(message)
    this.listeners.add(listener)
    try {
      await action((message) => collected.push(message))
    } finally {
      this.listeners.delete(listener)
    }
    return collected
  }

  /**
   * Kill the child.
   *
   * @returns {void}
   */
  kill() {
    try {
      this.child.kill()
    } catch {
      /* Already gone. */
    }
  }
}

/**
 * Create a session the same way the bridge does, for probes that need one.
 *
 * @param {ProbeServer} server Spawned app-server.
 * @param {DiagnosticOptions} options Probe configuration.
 * @returns {Promise<string>} The created sessionId.
 */
async function createProbeSession(server, options) {
  const workspacePath = os.homedir()
  const created = await server.request('session/create', {
    workspace: { workspacePath, workspaceKey: 'dsh-zcode-plan-bridge-diagnostics' },
  })
  const sessionId = created?.session?.sessionId
  if (typeof sessionId !== 'string' || sessionId === '') throw new Error('session/create returned no sessionId')
  await server.request('session/subscribe', {
    sessionId,
    deliveryKind: 'desktop-continuous',
    afterSeq: 0,
    includeSnapshot: true,
  })
  if (options.accountMode === 'start-plan') {
    const route = probeRoute(created, options)
    if (!route) throw new Error('The native catalog has no matching Start Plan model.')
    await selectProbeModel(server, sessionId, route)
  }
  return sessionId
}

/** @param {ProbeServer} server @param {string} sessionId @param {import('./zcode-runtime.js').CatalogEntry} route */
function selectProbeModel(server, sessionId, route) {
  const level = route.reasoningLevels.includes(DEFAULT_REASONING_LEVEL)
    ? DEFAULT_REASONING_LEVEL
    : (route.defaultReasoningLevel ?? route.reasoningLevels[0] ?? DEFAULT_REASONING_LEVEL)
  return server.request('session/setModel', {
    sessionId, model: { providerId: route.providerId, modelId: route.modelId, options: { reasoningLevel: level } },
  })
}

/**
 * `protocol`: start an app-server and report the message shapes it actually emits.
 *
 * This is the command that answers "did the client change its protocol?" -- the ten
 * original probe scripts existed because the envelope has no `jsonrpc` field, the event
 * type sits at `params.type` for GUI events but at `payload.type` for telemetry events,
 * and `session/setModel` needs its object form. Run this after a ZCode upgrade.
 *
 * @param {DiagnosticIo} io Output sink.
 * @param {DiagnosticOptions} [options] Configuration overrides.
 * @returns {Promise<DiagnosticSummary>} Collected facts.
 */
export async function protocol(io, options = {}) {
  const cliPath = locateZcodeCli(options.zcodeCliPath)
  if (cliPath === '') {
    io.fail('no ZCode CLI found (set zcodeCliPath or ZCODE_CLI_PATH)')
    const failed = { command: 'protocol', ok: false, facts: {} }
    io.report(failed)
    return failed
  }
  const server = new ProbeServer(cliPath, options)
  try {
    io.info(`app-server ${cliPath}`)
    const startup = await server.collect(async () => {
      await new Promise((/** @type {(value?: void) => void} */ resolve) => setTimeout(resolve, 2500))
    })
    io.info(`startup notifications (${startup.length}):`)
    for (const message of startup.slice(0, 12)) {
      io.detail(String(message.method))
    }

    io.info('')
    io.info('session/create:')
    const sessionId = await createProbeSession(server, options)
    io.detail(`sessionId ${sessionId}`)

    const shapes = new Map()
    const afterCreate = await server.collect(async () => {
      await new Promise((/** @type {(value?: void) => void} */ resolve) => setTimeout(resolve, 1500))
    })
    for (const message of afterCreate) {
      const type = message.params?.type ?? message.params?.payload?.type ?? '(none)'
      shapes.set(`${message.method}:${String(type)}`, (shapes.get(`${message.method}:${String(type)}`) ?? 0) + 1)
    }
    io.info('event shapes (method:type -> count):')
    for (const [shape, count] of shapes) io.detail(`${shape} -> ${count}`)

    io.info('')
    io.info('session/setModel (object form, reasoning level required):')
    try {
      const probe = await probeCatalog(cliPath, options)
      if (probe.error !== undefined) {
        io.warn(`   could not read the catalogue: ${probe.error}`)
      }
      const entry = pickCatalogEntry(probe.catalog, '')
      if (entry === undefined) {
        io.warn(probe.explicitEmpty
          ? '   skipped: the CLI explicitly returned an empty model catalog (settings.model.available = [])'
          : '   skipped: the CLI reported no models to select')
      } else {
        await selectProbeModel(server, sessionId, entry)
        io.detail(`ok: ${entry.providerId}/${entry.modelId}`)
      }
    } catch (/** @type {any} */ error) {
      io.warn(`   refused: ${error?.message ?? error}`)
    }
    const facts = { eventShapes: Object.fromEntries(shapes), sessionId }
    const summary = { command: 'protocol', ok: true, facts }
    io.report(summary)
    return summary
  } finally {
    server.kill()
  }
}

/**
 * `turn`: run one real turn through the channel and report where it routed.
 *
 * This is the only check that proves the whole chain works (spawn -> create ->
 * subscribe -> send -> stream -> usage), and the reported `providerId`/`baseURL` is
 * what tells you which quota it actually spent.
 *
 * @param {DiagnosticIo} io Output sink.
 * @param {string} prompt Prompt text.
 * @param {DiagnosticOptions} [options] Configuration overrides and model selection.
 * @returns {Promise<DiagnosticSummary>} Collected facts.
 */
export async function turn(io, prompt, options = {}) {
  const cliPath = locateZcodeCli(options.zcodeCliPath)
  if (cliPath === '') {
    io.fail('no ZCode CLI found (set zcodeCliPath or ZCODE_CLI_PATH)')
    const failed = { command: 'turn', ok: false, facts: {} }
    io.report(failed)
    return failed
  }
  const server = new ProbeServer(cliPath, options)
  /** @type {Record<string, unknown>} */
  const facts = {}
  try {
    io.info(`app-server ${cliPath}`)
    await new Promise((/** @type {(value?: void) => void} */ resolve) => setTimeout(resolve, 2500))
    const created = await server.request('session/create', {
      workspace: { workspacePath: os.homedir(), workspaceKey: 'dsh-zcode-plan-bridge-diagnostics' },
    })
    const sessionId = created?.session?.sessionId
    if (typeof sessionId !== 'string' || sessionId === '') {
      io.fail('session/create returned no sessionId')
      const failed = { command: 'turn', ok: false, facts: { zcodeCliPath: cliPath } }
      io.report(failed)
      return failed
    }
    await server.request('session/subscribe', {
      sessionId,
      deliveryKind: 'desktop-continuous',
      afterSeq: 0,
      includeSnapshot: true,
    })
    io.detail(`session ${sessionId}`)
    await new Promise((/** @type {(value?: void) => void} */ resolve) => setTimeout(resolve, 1500))

    // Pick the route from the catalogue the CLI just reported, exactly like the bridge:
    // `options.model` may be a bare model id (matched against the catalogue) or empty, in
    // which case the account's own default provider wins.
    const route = probeRoute(created, options)
    if (route === undefined) {
      const explicitEmpty = Array.isArray(created?.settings?.model?.available) && created.settings.model.available.length === 0
      if (options.accountMode === 'start-plan' || options.model) {
        const emptyHint = readModelCatalog(created).length === 0 ? ` (${HOST_FED_CATALOG_CAUSE})` : ''
        throw new Error(`The native catalog has no model matching the requested channel and model.${emptyHint}`)
      }
      if (readModelCatalog(created).length === 0 && readCurrentModel(created) === undefined) {
        io.fail(explicitEmpty
          ? 'FAIL: native model catalog is empty (settings.model.available = []) and session.model is unset; refusing to send a turn.'
          : 'FAIL: native model catalog has no usable models and session.model is unset; refusing to send a turn.')
        io.detail(`cause: ${HOST_FED_CATALOG_CAUSE}`)
        const failed = { command: 'turn', ok: false, facts: { ...facts, catalogStatus: 'empty', sessionId } }
        io.report(failed)
        return failed
      }
      io.warn('   the CLI did not report a model; using the native session default')
    } else {
      await selectProbeModel(server, sessionId, route)
      io.detail(`model ${route.providerId}/${route.modelId}`)
    }

    /** @type {{ response?: string, resultType?: string, providerId?: unknown, modelId?: unknown, baseURL?: unknown, usage?: any }} */
    const observed = {}
    let chunks = 0
    /** @param {ProbeMessage} message */
    const watch = (message) => {
      if (message.method !== 'session/event') return
      const payload = message.params?.payload
      const type = message.params?.type ?? payload?.type
      if (type === 'session.updated' && typeof payload?.baseURL === 'string') {
        observed.providerId = payload.providerId
        observed.modelId = payload.modelId
        observed.baseURL = payload.baseURL
      } else if (type === 'model.streaming' && payload?.done !== true) {
        chunks += 1
      } else if (type === 'turn.completed') {
        observed.response = payload?.response
        observed.resultType = payload?.resultType
        observed.usage = payload?.usage
      } else if (type === 'turn.failed') {
        observed.resultType = 'failed'
        observed.response = String(payload?.error?.message ?? payload?.error?.code ?? 'unknown')
      }
    }
    server.listeners.add(watch)
    io.info('')
    io.info(`sending: ${prompt}`)
    await server.request('session/send', { sessionId, content: prompt }, 60_000)
    const deadline = Date.now() + 180_000
    while (observed.resultType === undefined && Date.now() < deadline) {
      await new Promise((/** @type {(value?: void) => void} */ resolve) => setTimeout(resolve, 500))
    }
    server.listeners.delete(watch)
    if (observed.resultType === undefined) {
      io.fail('the turn did not finish within 180s')
      const timeout = { command: 'turn', ok: false, facts: { ...facts, streamingChunks: chunks } }
      io.report(timeout)
      return timeout
    }
    io.info(`result ${String(observed.resultType)}, ${chunks} streaming deltas`)
    io.detail(`providerId ${String(observed.providerId ?? '?')}`)
    io.detail(`model      ${String(observed.modelId ?? '?')}`)
    io.detail(`baseURL    ${String(observed.baseURL ?? '?')}`)
    if (observed.usage !== undefined) io.detail(`usage      ${JSON.stringify(observed.usage)}`)
    if (typeof observed.response === 'string' && observed.response !== '') {
      io.info('response:')
      io.detail(observed.response.slice(0, 600))
    }
    const summary = {
      command: 'turn',
      ok: observed.resultType === 'success',
      facts: { ...facts, ...observed, streamingChunks: chunks, sessionId },
    }
    io.report(summary)
    return summary
  } finally {
    server.kill()
  }
}

/**
 * `image`: verify the image-attachment route.
 *
 * Measured constraint the bridge works around: neither a data URL inside `content` nor
 * `session/send`'s attachments parameter works, so the bridge writes local files and
 * tells the agent to `Read` them. This command checks that a real file reaches the
 * model, which is exactly what that workaround depends on.
 *
 * @param {DiagnosticIo} io Output sink.
 * @param {string} imagePath Absolute path to a PNG/JPEG/WebP/GIF.
 * @param {DiagnosticOptions} [options] Configuration overrides.
 * @returns {Promise<DiagnosticSummary>} Collected facts.
 */
export async function image(io, imagePath, options = {}) {
  const cliPath = locateZcodeCli(options.zcodeCliPath)
  if (cliPath === '') {
    io.fail('no ZCode CLI found (set zcodeCliPath or ZCODE_CLI_PATH)')
    const failed = { command: 'image', ok: false, facts: {} }
    io.report(failed)
    return failed
  }
  if (!fs.existsSync(imagePath)) {
    io.fail(`image not found: ${imagePath}`)
    const failed = { command: 'image', ok: false, facts: { imagePath } }
    io.report(failed)
    return failed
  }
  const server = new ProbeServer(cliPath, options)
  try {
    io.info(`app-server ${cliPath}`)
    await new Promise((/** @type {(value?: void) => void} */ resolve) => setTimeout(resolve, 2500))
    const sessionId = await createProbeSession(server, options)
    await new Promise((/** @type {(value?: void) => void} */ resolve) => setTimeout(resolve, 1500))
    const content = [
      'Read the image file below with your Read tool, then describe it in one sentence.',
      `Path: ${imagePath}`,
    ].join('\n')
    io.info(`sending image path: ${imagePath}`)
    /** @type {{ response?: string, resultType?: string }} */
    const observed = {}
    /** @param {ProbeMessage} message */
    const watch = (message) => {
      if (message.method !== 'session/event') return
      const type = message.params?.type ?? message.params?.payload?.type
      if (type === 'turn.completed') {
        observed.response = String(message.params?.payload?.response ?? '')
        observed.resultType = String(message.params?.payload?.resultType ?? 'success')
      } else if (type === 'turn.failed') {
        observed.resultType = 'failed'
        observed.response = String(message.params?.payload?.error?.message ?? 'failed')
      }
    }
    server.listeners.add(watch)
    await server.request('session/send', { sessionId, content }, 60_000)
    const deadline = Date.now() + 180_000
    while (observed.resultType === undefined && Date.now() < deadline) {
      await new Promise((/** @type {(value?: void) => void} */ resolve) => setTimeout(resolve, 500))
    }
    server.listeners.delete(watch)
    const ok = observed.resultType === 'success'
    if (observed.resultType === undefined) io.fail('the turn did not finish within 180s')
    else if (ok) {
      io.info('the model processed the image path:')
      io.detail(String(observed.response ?? '').slice(0, 600))
    } else {
      io.fail(`the turn failed: ${String(observed.response ?? '')}`)
    }
    const summary = { command: 'image', ok, facts: { imagePath, ...observed } }
    io.report(summary)
    return summary
  } finally {
    server.kill()
  }
}

/**
 * Subcommands accepted by the CLI, with a one-line description each.
 *
 * @type {readonly { name: string, summary: string, usage: string }[]}
 */
export const COMMANDS = [
  { name: 'login', summary: 'Open official browser sign-in for an independent DSH account', usage: 'login --account <id> --provider zai|bigmodel [--bind-unverified] [--cli-path <zcode.cjs>] [--zswitch-path <executable>]' },
  { name: 'status', summary: 'Local toolkit status and scoped preferences (no agent)', usage: 'status [--json] [--account-mode standalone|start-plan]' },
  { name: 'capabilities', summary: 'Implemented capability boundaries (no agent)', usage: 'capabilities [--json]' },
  { name: 'doctor', summary: 'Inspect environment and app-server catalog; --share stays local', usage: 'doctor [--data-dir <dir>] [--share]' },
  { name: 'models', summary: 'Query the app-server model catalogue without sending a generation turn', usage: 'models [--cli-path <zcode.cjs>]' },
  { name: 'protocol', summary: 'Start an app-server and report the message shapes it emits (free)', usage: 'protocol' },
  { name: 'turn', summary: 'Run one real turn and report the channel and usage (spends quota)', usage: 'turn [prompt] [--model <id>]' },
  { name: 'image', summary: 'Verify a local image reaches the model (spends quota)', usage: 'image <path>' },
]

/**
 * The one flag that applies to every command, described once.
 *
 * Probes spawn a real agent with this user's account, so tool permission requests are
 * denied unless this flag is present; without it a `turn`/`image` run cannot use Bash,
 * file writes or networking.
 */
export const TOOL_FLAG_NOTE =
  '--allow-tools  let the probed agent run tools (Bash, files, network); denied by default'

/**
 * Parse `--flag value` pairs and positionals.
 *
 * @param {readonly string[]} argv Raw arguments after the subcommand.
 * @returns {{ options: Record<string, string>, positional: string[] }} Parsed arguments.
 */
function parseArgs(argv) {
  /** @type {Record<string, string>} */
  const options = {}
  /** @type {string[]} */
  const positional = []
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i]
    if (token.startsWith('--')) {
      const name = token.slice(2)
      const next = argv[i + 1]
      if (next !== undefined && !next.startsWith('--')) {
        options[name] = next
        i += 1
      } else {
        options[name] = 'true'
      }
    } else {
      positional.push(token)
    }
  }
  return { options, positional }
}

/**
 * CLI entry point.
 *
 * @param {readonly string[]} argv Arguments after the script path.
 * @param {{ info?: (line: string) => void, json?: boolean }} [settings] Output settings.
 * @returns {Promise<number>} Process exit code.
 */
export async function runCli(argv, settings = {}) {
  const json = settings.json === true || argv.includes('--json')
  // Boolean flags are stripped before positional parsing: parseArgs treats any `--name`
  // followed by a non-flag token as taking a value, so leaving `--allow-tools image x.png`
  // in place would consume the path.
  const allowTools = argv.includes('--allow-tools')
  const share = argv.includes('--share')
  const clean = argv.filter((token) => token !== '--json' && token !== '--allow-tools' && token !== '--share')
  const command = clean[0]
  const rest = clean.slice(1)
  const { options, positional } = parseArgs(rest)
  /** @type {DiagnosticSummary | undefined} */
  let last
  /** @type {DiagnosticIo} */
  const io = {
    ...consoleIo,
    ...(json ? { warn: () => {}, fail: () => {}, detail: () => {} } : {}),
    info: json ? () => {} : settings.info ?? consoleIo.info,
    report: (summary) => {
      last = summary
    },
  }
  const config = {
    zcodeCliPath: options['cli-path'],
    zcodeDataBaseDir: options['data-dir'],
    model: options.model,
    allowTools,
    accountMode: options['account-mode'] === 'start-plan' ? 'start-plan' : 'standalone',
  }
  if (command === 'login') {
    const fields = new Set(['--account', '--provider', '--cli-path', '--zswitch-path'])
    const bindUnverified = rest.includes('--bind-unverified')
    const pairs = rest.filter(token => token !== '--bind-unverified')
    const login = parseArgs(pairs).options
    const valid = rest.length === pairs.length + Number(bindUnverified) && pairs.length % 2 === 0
      && pairs.every((token, index) => index % 2 === 0 ? fields.has(token) : !!token && !token.startsWith('--'))
      && Object.keys(login).length === pairs.length / 2
    if (!valid || json || share || allowTools || !accountId(login.account) || !['zai', 'bigmodel'].includes(login.provider)) {
      consoleIo.fail(`usage: ${COMMANDS[0].usage}`)
      return 2
    }
    try {
      const result = await loginProfile({ zcodeCliPath: login['cli-path'], zSwitchPath: login['zswitch-path'], bindUnverified }, login.account, login.provider)
      io.info(`Official sign-in completed for ${login.account}. Select this account in the DSH toolkit to use it.`)
      if (result.binding === 'user-selected') io.info('The profile is linked by your account selection. Z·SWITCH had no comparable identity.')
    } catch (error) {
      const code = /** @type {any} */ (error)?.code
      /** @type {Record<string, string>} */
      const guidance = {
        'account-identity-unavailable': 'Z·SWITCH has no comparable identity for this account. To link the browser login to this ID yourself, repeat the command with --bind-unverified.',
        'account-identity-mismatch': 'The browser signed in to a different account. Sign in with the account saved under the selected Z·SWITCH ID.',
        'account-provider-mismatch': 'Use the provider associated with this Z·SWITCH account.',
        'account-not-found': 'Copy an existing Z·SWITCH account ID from the DSH toolkit.',
        'zswitch-unavailable': 'Check the Z·SWITCH installation or pass its executable with --zswitch-path.',
        'account-isolation-unavailable': 'Install a compatible ZCode Desktop CLI or pass its zcode.cjs path with --cli-path.',
        'storage-busy': 'Another sign-in owns this profile. Wait for it to finish before trying again.',
      }
      io.fail(`Sign-in failed (${code || 'login-failed'}). ${guidance[code] ?? 'Check the ZCode browser sign-in and the independent profile directory.'}`)
      return 1
    }
    return 0
  }
  if (options['account-mode'] !== undefined && !['standalone', 'start-plan'].includes(options['account-mode'])) {
    consoleIo.fail('--account-mode requires standalone or start-plan')
    return 2
  }
  if (['status', 'capabilities'].includes(command) || (command === 'doctor' && share)) {
    const status = localStatus(config)
    const safe = shareableStatus(status)
    let report = command === 'capabilities' ? { ...safe, capabilities: status.capabilities } : safe
    if (command === 'status') {
      try { report = { ...report, settings: new ToolkitSettingsStore(defaultSettingsPath()).read(accountScope(config)) } }
      catch { report = { ...report, settingsState: 'unavailable' } }
    }
    console.log(JSON.stringify(report, null, 2))
    return 0
  }
  let code = 0
  switch (command) {
    case 'doctor':
      code = (await doctor(io, config)).ok ? 0 : 1
      break
    case 'models':
      code = (await models(io, config)).ok ? 0 : 1
      break
    case 'protocol':
      code = (await protocol(io, config)).ok ? 0 : 1
      break
    case 'turn': {
      const prompt = positional.join(' ').trim() || 'Reply with exactly: pong'
      code = (await turn(io, prompt, config)).ok ? 0 : 1
      break
    }
    case 'image': {
      const imagePath = positional[0]
      if (imagePath === undefined) {
        consoleIo.fail('usage: image <path>')
        return 2
      }
      code = (await image(io, path.resolve(imagePath), config)).ok ? 0 : 1
      break
    }
    default:
      consoleIo.info('dsh-zcode-plan-bridge — diagnostics for the ZCode Start Plan channel')
      consoleIo.info('')
      consoleIo.info('Commands:')
      for (const entry of COMMANDS) {
        consoleIo.info(`  ${entry.usage}`)
        consoleIo.detail(entry.summary)
      }
      consoleIo.info('')
      consoleIo.info(`  ${TOOL_FLAG_NOTE}`)
      return command === undefined || command === 'help' || command === '--help' ? 0 : 2
  }
  if (json && last !== undefined) console.log(JSON.stringify(last, null, 2))
  return code
}
