/** Host-authenticated, same-origin and revision-bound toolkit route. */
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { validateSettingsPatch, classifyFailure } from './toolkit-state.js'
import { accountId } from './zswitch.js'

export const TOOLKIT_PATH = '/plugins/dsh-zcode-plan-bridge/toolkit'
/** @param {import('node:http').ServerResponse} res @param {number} status @param {any} value */
function json(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  res.end(body)
}
/** @param {any} value @returns {any|undefined} */
export function parseToolkitAction(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const { action, scope, revision } = value
  if (!['settings', 'refresh-catalog', 'clear-cache', 'refresh-plan', 'accounts'].includes(action) || typeof scope !== 'string' || !/^[a-f0-9]{64}$/u.test(scope)
    || typeof revision !== 'string' || !/^(initial|[a-f0-9-]{36})$/u.test(revision)) return undefined
  const keys = ['action', 'scope', 'revision', ...(action === 'settings' ? ['patch'] : action === 'accounts' ? ['account'] : [])]
  if (Object.keys(value).some(key => !keys.includes(key)) || keys.some(key => !Object.hasOwn(value, key))) return undefined
  if (action === 'settings') { try { validateSettingsPatch(value.patch) } catch { return undefined } }
  if (action === 'accounts' && !validAccountAction(value.account)) return undefined
  return value
}

/** Closed owner actions: no tokens, credentials, arbitrary paths or shell arguments. @param {any} value @returns {boolean} */
export function validAccountAction(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !/^[a-f0-9]{64}$/u.test(value.revision)) return false
  const fields = { capture: ['name'], select: ['id'], follow: [], reset: ['id'], quota: ['id'], rename: ['id','name'], update: ['id'], delete: ['id'], policy: ['enabled','order','mode'] }
  if (!Object.hasOwn(fields, value.operation)) return false
  const required = /** @type {Record<string,string[]>} */ (fields)[value.operation]
  if (Object.keys(value).some(key => !['operation','revision',...required].includes(key)) || required.some(key => !Object.hasOwn(value,key))) return false
  if (required.includes('id') && !accountId(value.id)) return false
  if (required.includes('name') && (typeof value.name !== 'string' || !value.name.trim() || value.name.startsWith('--') || value.name.length > 80 || /[\u0000-\u001f\u007f]/u.test(value.name))) return false
  return value.operation !== 'policy' || (typeof value.enabled === 'boolean' && ['independent','shared'].includes(value.mode) && Array.isArray(value.order)
    && value.order.length <= 100 && value.order.every(accountId) && new Set(value.order).size === value.order.length)
}

/** @param {any} ctx @param {{state:()=>Promise<any>,action:(action:any)=>Promise<any>}} runtime @param {string} key */
export function toolkitHandler(ctx, runtime, key) {
  /** @param {import('node:http').IncomingMessage} req @param {import('node:http').ServerResponse} res */
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    let connection
    /** @type {401 | 403 | undefined} */ let rejection = 401
    try {
      connection = ctx.get('connection')
      if (connection && typeof connection.admit === 'function') {
        if (connection.requestRejection !== undefined) {
          if (typeof connection.requestRejection === 'function') {
            // DSH 0.2.x physical webServer routes rely on Connection's synchronous
            // requestRejection(req): only undefined passes; async results fail closed.
            const verdict = connection.requestRejection(req)
            if (verdict === undefined || verdict === 401 || verdict === 403) rejection = verdict
            else if (verdict && typeof verdict.then === 'function') void Promise.resolve(verdict).catch(() => {})
          }
        } else if (typeof connection.isTrustedRequest === 'function') {
          // DSH 0.3.0+ folded requestRejection into isTrustedRequest(req) + admit(req).
          const trusted = connection.isTrustedRequest(req)
          if (trusted === true) rejection = undefined
          else {
            if (trusted && typeof trusted.then === 'function') void Promise.resolve(trusted).catch(() => {})
            rejection = 403
          }
        }
      }
    } catch { /* Unavailable host trust checks must not admit or touch runtime state. */ }
    if (rejection !== undefined) { json(res, rejection, { error: rejection === 403 ? 'forbidden' : 'unauthorized' }); return }
    /** @type {401 | 403 | undefined} */ let ownerRejection = 401
    try {
      let admission
      try {
        admission = connection?.admit(req)
      } catch (error) {
        if (
          connection
          && connection.requestRejection === undefined
          && error instanceof Error
          && (error.message.includes('connection:authentication') || error.message.includes('connection.authentication'))
          && error.message.includes('without inject')
        ) {
          let auth
          try { auth = ctx.get('connection:authentication') } catch {}
          if (auth === undefined) auth = ctx.get('connection.authentication')
          if (typeof auth?.authenticate === 'function') admission = auth.authenticate(req)
          else throw error
        } else {
          throw error
        }
      }
      void Promise.resolve(admission).catch(() => {})
      if (admission && typeof admission === 'object' && !Array.isArray(admission) && !('then' in admission)) {
        ownerRejection = 'rejection' in admission
          ? admission.rejection === 403 ? 403 : 401
          : admission.peer?.principal?.kind === 'owner' ? undefined : 403
      }
    } catch { /* Invalid, asynchronous or unavailable owner identity cannot authorize work. */ }
    if (ownerRejection !== undefined) { json(res, ownerRejection, { error: ownerRejection === 403 ? 'forbidden' : 'unauthorized' }); return }
    const host = req.headers.host
    const origin = req.headers.origin
    let trusted = typeof host === 'string' && req.headers['sec-fetch-site'] !== 'cross-site'
    if (origin !== undefined) {
      try {
        const parsed = new URL(origin)
        const protocol = /** @type {any} */ (req.socket).encrypted ? 'https:' : 'http:'
        trusted &&= parsed.origin === `${protocol}//${host}`
      } catch { trusted = false }
    }
    // Desktop's authenticated forwarding removes Origin. Owner admission plus the
    // per-process custom key still applies; any supplied Origin must match exactly.
    if (!trusted) { json(res, 403, { error: 'invalid-origin' }); return }
    if (req.method === 'GET') {
      try { json(res, 200, { ...await runtime.state(), key }) } catch { json(res, 503, { error: 'state-unavailable' }) }
      return
    }
    if (req.method !== 'POST') { json(res, 405, { error: 'method-not-allowed' }); return }
    const provided = req.headers['x-zcode-toolkit-key']
    if (typeof provided !== 'string' || Buffer.byteLength(provided) !== Buffer.byteLength(key) || !timingSafeEqual(Buffer.from(provided), Buffer.from(key))) { json(res, 403, { error: 'invalid-control-key' }); return }
    if (!/^application\/json(?:;|$)/iu.test(req.headers['content-type'] ?? '')) { json(res, 415, { error: 'json-required' }); return }
    if (Number(req.headers['content-length']) > 16384) { json(res, 413, { error: 'body-too-large' }); return }
    /** @type {Buffer[]} */ const buffers = []
    let total = 0
    req.setTimeout(10000, () => req.destroy())
    try {
      for await (const chunk of req) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
        total += buffer.length
        if (total > 16384) { json(res, 413, { error: 'body-too-large' }); return }
        buffers.push(buffer)
      }
    } catch { if (!res.destroyed) json(res, 400, { error: 'incomplete-body' }); return }
    finally { req.setTimeout(0) }
    let action
    try { action = parseToolkitAction(JSON.parse(Buffer.concat(buffers).toString('utf8'))) } catch { /* Closed parsing failure. */ }
    if (!action) { json(res, 400, { error: 'invalid-action' }); return }
    try { json(res, 200, await runtime.action(action)) }
    catch (error) {
      const code = /** @type {any} */ (error)?.code
      const allowed = ['account-changed', 'stale-state', 'runtime-busy', 'unsupported-channel', 'unsupported-reasoning', 'no-selectable-models', 'invalid-settings', 'invalid-storage', 'storage-busy', 'storage-full', 'runtime-disposed',
        'zswitch-unavailable','zswitch-root-mismatch','account-not-found','account-selected','account-no-members','account-switch-unverified','account-snapshot-unavailable','account-isolation-unavailable','account-keyring-unavailable','account-model-unavailable','account-current-unknown','account-profile-invalid','account-profile-boundary']
      json(res, ['account-changed', 'stale-state', 'runtime-busy'].includes(code) ? 409 : 400, { error: allowed.includes(code) ? code : 'action-failed', category: classifyFailure(error) })
    }
  }
}

/** Missing services leave schema/CLI/provider use intact. @param {any} ctx @param {import('./toolkit-runtime.js').ToolkitRuntime} runtime */
export function registerToolkitRoute(ctx, runtime) {
  const key = randomBytes(32).toString('hex')
  ctx.inject(['webServer', 'connection'], (/** @type {any} */ scope) => {
    scope.effect(() => scope.webServer.register({ kind: 'exact', path: TOOLKIT_PATH, handler: toolkitHandler(scope, runtime, key) }), 'zcode: authenticated toolkit')
  })
}
