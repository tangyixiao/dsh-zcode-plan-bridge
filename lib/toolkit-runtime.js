/** One authority for owner controls, adapter preferences and bounded observations. */
import os from 'node:os'
import path from 'node:path'
import { ToolkitSettingsStore, ObservationLog, accountScope, toolkitError, validateSettingsPatch } from './toolkit-state.js'
import { localStatus, shareableStatus } from './toolkit-diagnostics.js'
import { resolveCommunityRetry } from './community-retry.js'
import { pickCatalogEntry, isStartPlanProvider } from './zcode-runtime.js'

export class ToolkitRuntime {
  /** @param {{adapter:import('./app-server.js').ZcodeAppServerAdapter, options:()=>import('./index.js').ResolvedOptions, store?:ToolkitSettingsStore,accounts?:import('./zswitch-accounts.js').ZSwitchAccounts}} deps */
  constructor({ adapter, options, store, accounts }) {
    this.adapter = adapter
    this.baseOptions = options
    this.accounts = accounts
    this.store = store ?? new ToolkitSettingsStore(defaultSettingsPath())
    this.log = new ObservationLog()
    this.pending = false
    this.disposed = false
    /** @type {{scope:string, value:any}|undefined} */
    this.plan = undefined
    this.adapter.preferences = () => this.preferences()
    this.adapter.observe = (scope, result) => this.log.record(scope, result)
    // Shared authoritative overlay; CLI reads this same store through diagnostics.
    this.options = () => {
      const base = this.accountOptions()
      const settings = this.preferences()
      return { ...base, authorizationPolicy: settings.authorizationPolicy ?? base.authorizationPolicy,
        communityRetry: settings.retry === null ? base.communityRetry : resolveCommunityRetry({ ...base.communityRetry?.config, dataDirectory: base.communityRetry?.dataDirectory, enabled: base.communityRetry?.enabled, ...settings.retry }) }
    }
    this.adapter.options = this.options
    this.adapter.client.options = this.options
    this.adapter.toolkitIdentity = this.adapter.currentToolkitIdentity()
  }

  /** @returns {import('./index.js').ResolvedOptions} */
  accountOptions() { const base = this.baseOptions(); return this.accounts?.effectiveOptions(base) ?? base }
  /** @returns {string} */
  scope() { return accountScope(this.accountOptions()) }
  preferences() { return this.store.read(this.scope()) }

  /** Read uses cached models and account-manager metadata; generation is explicit. @returns {Promise<any>} */
  async state() {
    let profileUnavailable = false
    try { await this.accounts?.hydrate() } catch { profileUnavailable = true /* Keep follow/recapture controls usable for recovery. */ }
    if (!this.adapter.toolkitBusy() && !this.accounts?.managing) this.adapter.syncToolkitIdentity()
    const scope = this.scope()
    const options = this.options()
    const settings = this.store.read(scope)
    const status = localStatus(options)
    if (profileUnavailable) status.credentials = 'unavailable'
    const useConfigured = options.accountMode !== 'start-plan' && options.cliModels.length > 0
    const hasCatalog = this.adapter.catalog !== undefined && !this.accounts?.managing
    const emptyNativeCatalog = hasCatalog && this.adapter.catalog?.length === 0
    const available = profileUnavailable ? [] : useConfigured ? options.cliModels : hasCatalog ? (emptyNativeCatalog ? [] : await this.adapter.allModels()) : []
    const models = available.slice(0, 256).map(model => {
      const entry = pickCatalogEntry(this.adapter.catalog ?? [], model.cliModelId)
      return { id: model.id, name: model.name, contextWindow: model.contextWindow, maxTokens: model.maxTokens, image: model.inputModalities.includes('image'),
        reasoningLevels: entry?.reasoningLevels ?? [], defaultReasoning: settings.reasoning[model.id] ?? entry?.defaultReasoningLevel,
        visible: !settings.hiddenModels.includes(model.id) }
    })
    if (scope !== this.scope()) throw toolkitError('account-changed')
    const retry = options.communityRetry
    let accounts
    if (this.accounts) {
      try { accounts = { ...await this.accounts.state(), profileUnavailable } }
      catch { accounts = { available: false, reason: 'zswitch-unavailable' } }
    }
    return { ...status, scope, settings, models, modelSource: profileUnavailable ? 'not-read' : useConfigured ? 'configured' : hasCatalog ? 'cli' : 'not-read',
      runtime: this.adapter.toolkitStatus(), busy: this.adapter.toolkitBusy() || this.pending || this.accounts?.managing === true,
      ...(accounts ? { accounts } : {}),
      authorizationPolicy: options.authorizationPolicy,
      retry: { enabled: retry.enabled, mode: retry.config.mode, intervalMs: retry.config.intervalMs, maxRetries: retry.config.maxRetries,
        baseDelayMs: retry.config.baseDelayMs, maxDelayMs: retry.config.maxDelayMs, backoffFactor: retry.config.backoffFactor, jitter: retry.config.jitter, budgetMs: retry.config.budgetMs },
      observations: this.log.read(scope), ...(!profileUnavailable && this.plan?.scope === scope ? { plan: this.plan.value } : {}), diagnostic: shareableStatus(status) }
  }

  /** @param {any} action @returns {Promise<{state:string}>} */
  async action(action) {
    if (this.disposed) throw toolkitError('runtime-disposed')
    if (action.scope !== this.scope()) throw toolkitError('account-changed')
    if (action.revision !== this.preferences().revision) throw toolkitError('stale-state')
    if (this.pending || this.adapter.toolkitBusy() || this.accounts?.managing) throw toolkitError('runtime-busy')
    this.pending = true
    const scope = action.scope
    /** @returns {void} */
    const check = () => {
      if (this.disposed) throw toolkitError('runtime-disposed')
      if (scope !== this.scope()) throw toolkitError('account-changed')
      if (action.revision !== this.preferences().revision) throw toolkitError('stale-state')
    }
    try {
      if (action.action === 'accounts') {
        if (!this.accounts) throw toolkitError('zswitch-unavailable')
        await this.accounts.action(action.account)
      } else if (action.action === 'settings') {
        validateSettingsPatch(action.patch)
        // Retry and permission controls must work when sign-in/catalog discovery fails.
        const modelPatch = 'hiddenModels' in action.patch || 'reasoning' in action.patch
        const models = modelPatch ? await this.adapter.allModels() : []
        check()
        if (this.adapter.toolkitBusy()) throw toolkitError('runtime-busy')
        const next = { ...this.preferences(), ...action.patch }
        if (models.length && models.every(model => next.hiddenModels.includes(model.id))) throw toolkitError('no-selectable-models')
        for (const [id, effort] of Object.entries(action.patch.reasoning ?? {})) {
          const model = models.find(model => model.id === id)
          const entry = pickCatalogEntry(this.adapter.catalog ?? [], model?.cliModelId ?? id)
          if (!model || !entry?.reasoningLevels.includes(/** @type {string} */ (effort))) throw toolkitError('unsupported-reasoning')
        }
        this.store.update(scope, action.revision, action.patch)
        // Retry changes take effect on a new idle child before another request.
        this.adapter.syncToolkitIdentity()
      } else if (action.action === 'refresh-catalog') {
        await this.adapter.refreshCatalog(); check()
      } else if (action.action === 'clear-cache') {
        await this.adapter.clearIdleCaches(); check()
      } else if (action.action === 'refresh-plan') {
        this.plan = undefined
        await this.accounts?.hydrate()
        const options = this.options()
        if (options.accountMode !== 'start-plan') throw toolkitError('unsupported-channel')
        const catalog = await this.adapter.refreshCatalog()
        check()
        const models = [...new Set(catalog.filter(entry => isStartPlanProvider(entry.providerId)).map(entry => entry.modelId))]
        this.plan = { scope, value: { source: 'native-catalog', observedAt: Date.now(), models, balances: [] } }
      } else throw toolkitError('invalid-action')
      return { state: 'applied' }
    } catch (error) {
      if (['refresh-plan', 'refresh-catalog'].includes(action.action)) this.log.record(scope, { result: 'failure', error })
      throw error
    } finally { this.pending = false }
  }

  dispose() { this.disposed = true; this.plan = undefined; this.log.clear(); this.adapter.observe = undefined; this.accounts?.dispose() }
}

/** A per-DSH-home store; account and channel keys remain isolated inside it. */
export function defaultSettingsPath() { return path.join(process.env.DSH_HOME?.trim() || path.join(os.homedir(), '.dsh'), 'dsh-zcode-plan-bridge', 'toolkit.json') }
