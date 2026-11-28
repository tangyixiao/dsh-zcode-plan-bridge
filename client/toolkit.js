/** Browser-only source. The deterministic wrapper requires React from the DSH host. */
export const messages = {
  zh: {
    accounts: '账号管理 · Z·SWITCH', accountUnavailable: '未连接 Z·SWITCH。请先安装并保存账号；可在插件配置中填写程序路径，然后刷新。',
    accountIndependent: '独立模式：只在 DSH 使用所选账号（默认）', accountShared: '共同模式：DSH 与 ZCode 同步换号',
    accountScope: '切换范围', accountScopeHint: '独立模式保留 ZCode 当前登录；共同模式会更改 ZCode 登录，不会强制退出或重启客户端。',
    accountCurrent: 'DSH 当前账号', accountPrimary: '主选账号', accountDesktop: 'ZCode 当前登录', accountFollow: '跟随 ZCode', accountSave: '保存 ZCode 当前登录',
    accountName: '账号名称', accountSwitch: '使用此账号', accountRename: '改名', accountUpdate: '更新保存的登录', accountDelete: '删除', accountQuota: '查额度',
    accountDeleteConfirm: '从 Z·SWITCH 账号库删除这个账号？', accountExpired: '登录可能已过期', accountExhausted: '已确认额度耗尽', accountReset: '恢复参与轮换',
    accountAutomatic: '额度耗尽后自动换号', accountOrder: '参与顺序', accountParticipate: '参与自动换号', accountUp: '提前', accountDown: '后移',
    accountPending: '当前回合结束后，等待下一次独立请求换号', accountReplayHint: '共同模式在下一条新请求换号。独立模式启用自动续跑时，会先等待后台工作结束，再从已记录的进度继续。',
    loginRequired: '需要首次登录', loginRecorded: '本机已保存授权记录', noQuotaValues: '没有可展示的额度数据。', accountLogin: '在这台电脑上登录此独立账号', accountLoginProvider: '按账号注册地选择一条命令运行，再在浏览器完成授权。', accountAddHint: 'Z·SWITCH 提供账号列表。独立模式下，每个账号需要在本机单独登录 ZCode。', accountEmpty: '还没有保存的账号。', accountHistory: '最近自动切换',
    accountIsolationUnavailable: '请展开账号的登录说明，完成 ZCode 授权后重新选择账号。', accountError: '账号操作未完成，请刷新状态后重试；不会强制重启 ZCode。',
    credentialReadable: '已找到登录文件', credentialUnavailable: '未找到登录文件', runtimeStopped: '尚未启动', runtimeStarting: '正在启动', runtimeRunning: '运行中', runtimeDisposed: '已停用',
    authentication: '认证失败', channelFailure: '通道或边缘拦截', quota: '额度限制', throttled: '请求限流', entitlement: '权限或套餐权益', timeout: '请求超时', provider: '上游错误', noBalances: '原生目录只提供模型。可在账号卡片中查询 Z·SWITCH 额度。',
    title: 'ZCode 工具箱', intro: '管理账号、模型与原生通道，查看实际运行状态。', refresh: '刷新状态', refreshCatalog: '刷新模型目录', refreshPlan: '刷新 Start Plan 模型',
    status: '状态与套餐', version: '插件版本', kernel: 'ZCode 内核', channel: '套餐通道', credentials: '登录文件', runtime: '运行时', localOnly: '登录文件状态来自本机。远端登录与额度由 ZCode 核验。',
    models: '模型管理', noModels: '尚未读取目录。刷新会启动原生 app-server 查询目录，不发送生成请求。', emptyCatalog: '已读取原生目录，但当前通道没有可用模型（目录为空）。若刚升级 ZCode 桌面端，可能与新内核改为桌面端投喂账号配置有关；可运行 dsh-zcode-plan-bridge doctor 自查。', visible: '显示', context: '上下文', output: '输出上限', image: '图片输入', reasoning: '默认推理', upstream: '沿用原生默认值',
    sessions: '会话与 Retry', active: '活跃', queued: '排队或处理中', cached: '缓存会话', clear: '清理空闲缓存', clearHint: '正在运行或排队时不可清理。只清理桥接缓存，不删除 DSH 对话。',
    retryEnabled: '启用社区 Retry', mode: '模式', bounded: '有限重试', unlimited: '无限重试', interval: '固定间隔（秒）', retries: '额外重试次数', budget: '累计恢复时限（秒）', base: '初始延迟（秒）', maxDelay: '最大延迟（秒）', factor: '退避倍数', jitter: '随机抖动', save: '保存设置', reset: '恢复插件配置',
    retryHint: '保存后在下一次请求前重启空闲原生进程；运行中的请求会阻止修改。无限重试仍可取消。', tools: '原生工具权限', follow: '沿用插件配置', deny: '拒绝工具请求', allow: '允许无人值守执行', toolHint: '允许无人值守执行会自动批准原生工具请求。当前未接入逐项宿主审批；默认拒绝。',
    observations: '近期用量与错误', empty: '暂无本次插件运行期间的请求记录。', unknown: '未知', usageHint: '仅保存最近最多 50 条、24 小时以内的观测，不保存提示词和回答；未知用量不按 0 计，也不换算费用。', input: '输入', outputTokens: '输出', cacheTokens: '缓存读取',
    diagnostic: '可分享诊断', copy: '复制诊断报告', copied: '诊断报告已复制', reportHint: '报告不含凭据、账号标识、用户路径或对话内容。', loading: '正在读取…', unavailable: '工具箱暂不可用。请确认当前宿主已加载插件，并提供 webServer 与主人身份认证服务。模型接入与命令行仍可独立使用。',
    failed: '操作未完成', applied: '设置已应用', busy: '有请求运行、排队或目录刷新，待空闲后再操作。', stale: '账号或设置已变化，已刷新状态，请重新选择。', actionFailed: '操作未完成，请检查本地诊断；未自动重试。', unsupported: '所选配置不受当前目录或通道支持。', unit: '单位', remaining: '剩余', used: '已用', total: '总量', observed: '观察时间', generationScope: '设置按账号凭证与通道隔离；凭证更新后使用新的设置空间。', true: '支持', false: '未声明', success: '成功', failure: '失败', cancelled: '已取消', incomplete: '未完成',
  },
  en: {
    accounts: 'Accounts · Z·SWITCH', accountUnavailable: 'Z·SWITCH is unavailable. Install it and save accounts, or configure its executable path, then refresh.',
    accountIndependent: 'Independent: use the selected account only in DSH (default)', accountShared: 'Shared: switch both DSH and ZCode login',
    accountScope: 'Switch scope', accountScopeHint: 'Independent mode preserves the ZCode login. Shared mode changes it without forcing Desktop to exit or restart.',
    accountCurrent: 'Serving DSH account', accountPrimary: 'Primary account', accountDesktop: 'ZCode login', accountFollow: 'Follow ZCode', accountSave: 'Save current ZCode login',
    accountName: 'Account name', accountSwitch: 'Use account', accountRename: 'Rename', accountUpdate: 'Update saved login', accountDelete: 'Delete', accountQuota: 'Check quota',
    accountDeleteConfirm: 'Delete this account from the Z·SWITCH library?', accountExpired: 'Login may have expired', accountExhausted: 'Confirmed quota exhaustion', accountReset: 'Re-enable for rotation',
    accountAutomatic: 'Switch accounts after quota exhaustion', accountOrder: 'Participation order', accountParticipate: 'Include in automatic switching', accountUp: 'Earlier', accountDown: 'Later',
    accountPending: 'Waiting for the next independent request after this turn drains', accountReplayHint: 'Shared mode switches on the next new request. With independent automatic continuation enabled, the bridge waits for background work and continues from the recorded progress.',
    loginRequired: 'Sign-in required', loginRecorded: 'Local sign-in recorded', noQuotaValues: 'No quota counters were returned.', accountLogin: 'Sign in to this independent account', accountLoginProvider: 'Run the command for your provider on this computer and finish in your browser.', accountAddHint: 'Z·SWITCH supplies the account list. Sign in to each independent profile on this computer.', accountEmpty: 'No saved accounts.', accountHistory: 'Recent automatic switches',
    accountIsolationUnavailable: 'Open the account sign-in instructions, authorize through ZCode, then select the account again.', accountError: 'Account action incomplete. Refresh state before retrying; ZCode will not be forcibly restarted.',
    credentialReadable: 'Login file present', credentialUnavailable: 'Login file unavailable', runtimeStopped: 'Not started', runtimeStarting: 'Starting', runtimeRunning: 'Running', runtimeDisposed: 'Disposed',
    authentication: 'Authentication failure', channelFailure: 'Channel or edge failure', quota: 'Quota limit', throttled: 'Throttled', entitlement: 'Permission or plan entitlement', timeout: 'Timed out', provider: 'Provider error', noBalances: 'The native catalog lists models. Use the account card for quota information.',
    title: 'ZCode Toolkit', intro: 'Manage accounts, models and native channels; inspect observed runtime state.', refresh: 'Refresh status', refreshCatalog: 'Refresh model catalog', refreshPlan: 'Refresh Start Plan models',
    status: 'Status and plan', version: 'Plugin version', kernel: 'ZCode kernel', channel: 'Plan channel', credentials: 'Login file', runtime: 'Runtime', localOnly: 'File presence is checked locally. ZCode verifies the remote login and plan.',
    models: 'Models', noModels: 'Catalog not read yet. Refresh starts the native app-server for discovery and sends no generation turn.', emptyCatalog: 'The native catalog was read, but no models are available for the selected channel. Newer ZCode Desktop kernels require Desktop host delivery for account:* providers; run dsh-zcode-plan-bridge doctor to inspect.', visible: 'Visible', context: 'Context', output: 'Output limit', image: 'Image input', reasoning: 'Default reasoning', upstream: 'Use native default',
    sessions: 'Sessions and Retry', active: 'Active', queued: 'Queued or processing', cached: 'Cached sessions', clear: 'Clear idle caches', clearHint: 'Unavailable while requests are active or queued. Clears bridge caches without deleting DSH conversations.',
    retryEnabled: 'Enable community Retry', mode: 'Mode', bounded: 'Bounded', unlimited: 'Unlimited', interval: 'Fixed interval (seconds)', retries: 'Additional retries', budget: 'Recovery budget (seconds)', base: 'Initial delay (seconds)', maxDelay: 'Maximum delay (seconds)', factor: 'Backoff factor', jitter: 'Jitter', save: 'Save settings', reset: 'Use plugin configuration',
    retryHint: 'Saving restarts an idle native process before the next request. Active requests prevent changes. Unlimited retry remains cancellable.', tools: 'Native tool permissions', follow: 'Use plugin configuration', deny: 'Deny tool requests', allow: 'Allow unattended execution', toolHint: 'Unattended execution automatically approves native tool requests. Per-tool host approval is unavailable. The default is deny.',
    observations: 'Recent usage and failures', empty: 'No request observations in this plugin lifetime.', unknown: 'Unknown', usageHint: 'At most 50 observations from the last 24 hours, without prompts or responses. Missing usage is unknown and is never converted to a price.', input: 'Input', outputTokens: 'Output', cacheTokens: 'Cache read',
    diagnostic: 'Shareable diagnostics', copy: 'Copy diagnostic report', copied: 'Diagnostic report copied', reportHint: 'No credentials, account identifiers, user paths or conversation content.', loading: 'Loading…', unavailable: 'Toolkit unavailable. The active host must load this plugin and provide webServer and owner authentication. The model provider and CLI remain independently usable.',
    failed: 'Action incomplete', applied: 'Settings applied', busy: 'Requests or catalog discovery are active. Try again when idle.', stale: 'The account or settings changed. Status refreshed; select the action again.', actionFailed: 'Action incomplete. Check local diagnostics. No automatic retry was made.', unsupported: 'The current catalog or channel does not support this selection.', unit: 'Unit', remaining: 'Remaining', used: 'Used', total: 'Total', observed: 'Observed at', generationScope: 'Settings are isolated by credential generation and channel. Credential updates start a fresh preference space.', true: 'Supported', false: 'Unreported', success: 'Success', failure: 'Failure', cancelled: 'Cancelled', incomplete: 'Incomplete',
  },
}
const route = '/plugins/dsh-zcode-plan-bridge/toolkit'
/** @param {any} value @returns {any|undefined} */
export function parseToolkitState(value) {
  if (!value || !/^[a-f0-9]{64}$/u.test(value.scope) || typeof value.key !== 'string' || value.key.length < 1 || value.key.length > 128
    || !value.settings || !/^(initial|[a-f0-9-]{36})$/u.test(value.settings.revision) || !Array.isArray(value.models) || value.models.length > 256
    || !value.runtime || !value.retry || !Array.isArray(value.settings.hiddenModels) || !value.settings.reasoning || !value.diagnostic) return undefined
  if (value.accounts?.available === true && (!/^[a-f0-9]{64}$/u.test(value.accounts.revision) || !['independent','shared'].includes(value.accounts.mode)
    || !Array.isArray(value.accounts.accounts) || value.accounts.accounts.length > 100 || !value.accounts.accounts.every((/** @type {any} */ item) => /^[A-Za-z0-9-]{1,100}$/u.test(item.id) && typeof item.name === 'string' && item.name.length <= 120)
    || !['order','exhausted','history'].every(key => Array.isArray(value.accounts[key])))) return undefined
  return value
}
/** @param {any} state @param {string} operation @param {any} [params] */
export function makeAccountAction(state, operation, params = {}) {
  return { action: 'accounts', scope: state.scope, revision: state.settings.revision, account: { operation, revision: state.accounts.revision, ...params } }
}
/** @param {any} state @param {string} action @param {any} [patch] */
export function makeAction(state, action, patch) {
  return { action, scope: state.scope, revision: state.settings.revision, ...(action === 'settings' ? { patch } : {}) }
}

/** @param {any} React */
export function createToolkitClient(React) {
  const h = React.createElement
  const column = { display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }
  const row = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }
  const small = { margin: 0, fontSize: 12, lineHeight: '1.7', color: 'var(--dsw-alias-label-secondary)', overflowWrap: 'anywhere' }
  const control = { font: 'inherit', fontSize: 13, minHeight: 36, borderRadius: 8, padding: '6px 12px', color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-1)', border: '1px solid var(--dsw-alias-border-l2)', maxWidth: '100%' }
  /** @param {any} t @param {string} key @param {any} value */
  const fact = (t, key, value) => h('div', { key, style: { ...column, gap: 3, padding: '10px 12px', background: 'var(--dsw-alias-bg-layer-1)', borderRadius: 8 } }, h('span', { style: small }, t(key)), h('span', { style: { fontSize: 14, overflowWrap: 'anywhere' } }, String(value ?? t('unknown'))))
  /** @param {string} title @param {any[]} children */
  const section = (title, ...children) => h('section', { key: title, style: { ...column, padding: '18px 0', borderTop: '1px solid var(--dsw-alias-border-l2)' } }, h('h3', { style: { margin: 0, fontSize: 15 } }, title), ...children)
  /** @param {any} props */
  function RetryForm({ state, disabled, save, t }) {
    const [draft, setDraft] = React.useState(state.retry)
    React.useEffect(() => { setDraft(state.retry) }, [state.settings.revision, state.scope])
    /** @param {string} key @param {any} value */
    const edit = (key, value) => setDraft((/** @type {any} */ previous) => ({ ...previous, [key]: value }))
    /** @param {string} key @param {number} scale @param {number} min @param {number} max */
    const numeric = (key, scale, min, max) => h('label', { key, style: { ...column, gap: 5 } }, h('span', { style: small }, t(({ intervalMs: 'interval', maxRetries: 'retries', budgetMs: 'budget', baseDelayMs: 'base', maxDelayMs: 'maxDelay', backoffFactor: 'factor' })[key])), h('input', {
      style: { ...control, width: '100%', boxSizing: 'border-box' }, type: 'number', min, max, step: 1, value: draft[key] / scale, disabled,
      onChange: (/** @type {any} */ event) => edit(key, Number(event.target.value) * scale),
    }))
    const valid = Number.isSafeInteger(draft.intervalMs) && draft.intervalMs >= 0 && draft.intervalMs <= 86400000
      && Number.isSafeInteger(draft.maxRetries) && draft.maxRetries >= 0 && draft.maxRetries < Number.MAX_SAFE_INTEGER
      && Number.isSafeInteger(draft.budgetMs) && draft.budgetMs >= 1 && draft.budgetMs <= 3600000
      && Number.isSafeInteger(draft.baseDelayMs) && draft.baseDelayMs >= 0 && draft.baseDelayMs <= 300000
      && Number.isSafeInteger(draft.maxDelayMs) && draft.maxDelayMs >= 0 && draft.maxDelayMs <= 300000
      && Number.isInteger(draft.backoffFactor) && draft.backoffFactor >= 1 && draft.backoffFactor <= 10
    return h('form', { style: column, onSubmit: (/** @type {any} */ event) => { event.preventDefault(); if (valid) save({ retry: draft }) } },
      h('label', { style: row }, h('input', { type: 'checkbox', checked: draft.enabled, disabled, onChange: (/** @type {any} */ event) => edit('enabled', event.target.checked) }), t('retryEnabled')),
      h('label', { style: row }, t('mode'), h('select', { style: control, value: draft.mode, disabled, onChange: (/** @type {any} */ event) => edit('mode', event.target.value) }, h('option', { value: 'bounded' }, t('bounded')), h('option', { value: 'unlimited' }, t('unlimited')))),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,180px),1fr))', gap: 12 } }, ...(draft.mode === 'unlimited' ? [numeric('intervalMs', 1000, 0, 86400)] : [numeric('maxRetries', 1, 0, Number.MAX_SAFE_INTEGER - 1), numeric('budgetMs', 1000, 0.001, 3600), numeric('baseDelayMs', 1000, 0, 300), numeric('maxDelayMs', 1000, 0, 300), numeric('backoffFactor', 1, 1, 10)])),
      draft.mode === 'bounded' ? h('label', { style: row }, h('input', { type: 'checkbox', checked: draft.jitter, disabled, onChange: (/** @type {any} */ event) => edit('jitter', event.target.checked) }), t('jitter')) : null,
      h('p', { style: small }, t('retryHint')), h('div', { style: row }, h('button', { style: control, type: 'submit', disabled: disabled || !valid }, t('save')), h('button', { style: control, type: 'button', disabled, onClick: () => save({ retry: null }) }, t('reset'))))
  }

  /** @param {any} props */
  function AccountsPanel({ state, busy, request, t }) {
    const [name, setName] = React.useState('')
    const [names, setNames] = React.useState({})
    const a = state.accounts
    if (!a?.available) return section(t('accounts'), h('p', { style: small }, t('accountUnavailable')))
    const label = (/** @type {string} */ id) => a.accounts.find((/** @type {any} */ item) => item.id === id)?.name ?? t('unknown')
    const act = (/** @type {string} */ operation, /** @type {any} */ params = {}) => { void request(makeAccountAction(state, operation, params)) }
    const policy = (/** @type {any} */ changes) => act('policy', { enabled: a.enabled, order: a.order, mode: a.mode, ...changes })
    const button = (/** @type {string} */ key, /** @type {()=>void} */ click, disabled = false) => h('button', { type: 'button', style: control, disabled: busy || disabled, onClick: click }, t(key))
    const move = (/** @type {string} */ id, /** @type {number} */ delta) => {
      const order = [...a.order], index = order.indexOf(id)
      if (index < 0 || index + delta < 0 || index + delta >= order.length) return
      ;[order[index], order[index + delta]] = [order[index + delta], order[index]]
      policy({ order })
    }
    return section(t('accounts'),
      a.profileUnavailable ? h('p', { style: small, role: 'alert' }, t('accountIsolationUnavailable')) : null,
      h('label', { style: column }, t('accountScope'), h('select', { style: control, value: a.mode, disabled: busy, onChange: (/** @type {any} */ event) => policy({ mode: event.target.value, enabled: false }) },
        h('option', { value: 'independent' }, t('accountIndependent')), h('option', { value: 'shared' }, t('accountShared')))),
      h('p', { style: small }, t('accountScopeHint')),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,170px),1fr))', gap: 8 } }, fact(t, 'accountCurrent', label(a.activeId)), fact(t, 'accountPrimary', label(a.primaryId)), fact(t, 'accountDesktop', label(a.desktopId))),
      h('div', { style: row }, button('accountFollow', () => act('follow'), a.following && !a.enabled)),
      h('form', { style: row, onSubmit: (/** @type {any} */ event) => { event.preventDefault(); if (name.trim()) act('capture', { name: name.trim() }) } },
        h('input', { style: { ...control, flex: '1 1 160px', minWidth: 0 }, value: name, maxLength: 80, disabled: busy, placeholder: t('accountName'), 'aria-label': t('accountName'), onChange: (/** @type {any} */ event) => setName(event.target.value) }),
        h('button', { type: 'submit', style: control, disabled: busy || !name.trim() }, t('accountSave'))),
      h('p', { style: small }, t('accountAddHint')),
      !a.accounts.length ? h('p', { style: small }, t('accountEmpty')) : h('div', { style: column }, ...a.accounts.map((/** @type {any} */ item) => {
        const index = a.order.indexOf(item.id)
        return h('div', { key: item.id, style: { ...column, padding: 12, border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 10 } },
          h('div', { style: { ...row, justifyContent: 'space-between' } }, h('strong', { style: { overflowWrap: 'anywhere' } }, `${item.id === a.activeId ? '● ' : ''}${item.name}`), h('span', { style: small }, item.provider)),
          a.mode === 'independent' ? h('details', null, h('summary', null, t('accountLogin')), h('p', { style: small }, t('accountLoginProvider')),
            ...(['zai', 'bigmodel'].includes(item.provider) ? [item.provider] : ['zai', 'bigmodel']).map(provider =>
              h('pre', { key: provider, style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, `npx --yes dsh-zcode-plan-bridge@0.7.0 login --account ${item.id} --provider ${provider}`))) : null,
          a.mode === 'independent' && item.profileLogin ? h('p', { style: small }, t(item.profileLogin === 'recorded' ? 'loginRecorded' : item.profileLogin === 'required' ? 'loginRequired' : 'credentialUnavailable')) : null,
          (item.expired && (a.mode === 'shared' || (a.following && item.id === a.desktopId))) || a.exhausted.includes(item.id) ? h('p', { style: small }, t(a.exhausted.includes(item.id) ? 'accountExhausted' : 'accountExpired')) : null,
          h('div', { style: row }, button('accountSwitch', () => act('select', { id: item.id }), item.id === a.activeId && !a.following), button('accountQuota', () => act('quota', { id: item.id })), button('accountUpdate', () => act('update', { id: item.id })),
            button('accountDelete', () => { if (window.confirm(t('accountDeleteConfirm'))) act('delete', { id: item.id }) }, [a.activeId, a.desktopId].includes(item.id)),
            a.exhausted.includes(item.id) ? button('accountReset', () => act('reset', { id: item.id })) : null),
          h('div', { style: row }, h('input', { style: { ...control, flex: '1 1 160px', minWidth: 0 }, value: names[item.id] ?? item.name, maxLength: 80, disabled: busy, 'aria-label': `${t('accountName')} ${item.name}`, onChange: (/** @type {any} */ event) => setNames({ ...names, [item.id]: event.target.value }) }), button('accountRename', () => act('rename', { id: item.id, name: (names[item.id] ?? item.name).trim() }), !(names[item.id] ?? item.name).trim())),
          h('div', { style: row }, h('label', { style: row }, h('input', { type: 'checkbox', disabled: busy || (a.enabled && a.order.length === 1 && index >= 0), checked: index >= 0, onChange: (/** @type {any} */ event) => policy({ order: event.target.checked ? [...a.order, item.id] : a.order.filter((/** @type {string} */ id) => id !== item.id) }) }), t('accountParticipate')),
            index >= 0 ? h('span', { style: small }, `${index + 1}`) : null, index >= 0 ? button('accountUp', () => move(item.id, -1), index === 0) : null, index >= 0 ? button('accountDown', () => move(item.id, 1), index === a.order.length - 1) : null),
          item.quota ? h('div', { style: column }, h('p', { style: small }, `${t('observed')}: ${new Date(item.quota.observedAt).toLocaleString()}`), ...(item.quota.items ?? []).map((/** @type {any} */ q, /** @type {number} */ qi) => h('p', { key: qi, style: small }, `${q.name ?? t('unknown')}: ${t('remaining')} ${q.remaining ?? t('unknown')} / ${q.total ?? t('unknown')} ${q.unit ?? ''}${q.reset ? ` · ${q.reset}` : ''}`)), !item.quota.items?.length ? (['remaining', 'used', 'total'].some(key => Number.isFinite(item.quota[key])) ? h('div', { style: row }, ...['remaining', 'used', 'total'].map(key => fact(t, key, item.quota[key]))) : h('p', { style: small }, t('noQuotaValues'))) : null) : null)
      })),
      h('label', { style: row }, h('input', { type: 'checkbox', disabled: busy || !a.order.length, checked: a.enabled, onChange: (/** @type {any} */ event) => policy({ enabled: event.target.checked }) }), t('accountAutomatic')),
      h('p', { style: small }, `${t('accountOrder')}: ${a.order.map(label).join(' → ') || t('empty')}`),
      a.pending ? h('p', { style: small, role: 'status' }, t('accountPending')) : null,
      h('p', { style: small }, t('accountReplayHint')),
      a.history.length ? h('details', null, h('summary', null, t('accountHistory')), ...a.history.slice().reverse().map((/** @type {any} */ event, /** @type {number} */ index) => h('p', { key: index, style: small }, `${new Date(event.at).toLocaleString()} · ${label(event.from)} → ${label(event.to)} · ${t('quota')}`))) : null)
  }

  /** @param {any} props */
  function ToolkitPanel({ t, view }) {
    const [state, setState] = React.useState(null)
    const [pending, setPending] = React.useState(false)
    const [notice, setNotice] = React.useState('')
    const [failed, setFailed] = React.useState(false)
    const requestRef = React.useRef(null)
    const current = React.useRef(null)
    /** @param {string} value */
    const display = value => t(({ present: 'credentialReadable', readable: 'credentialReadable', unavailable: 'credentialUnavailable', 'not-started': 'runtimeStopped', starting: 'runtimeStarting', running: 'runtimeRunning', disposed: 'runtimeDisposed', channel: 'channelFailure' })[value] ?? value)
    /** @param {any} [action] */
    const request = async (action = undefined) => {
      if (requestRef.current) return
      const controller = new AbortController(); requestRef.current = controller
      setPending(true); setFailed(false); setNotice('')
      try {
        if (action) {
          const response = await fetch(route, { method: 'POST', credentials: 'same-origin', signal: controller.signal,
            headers: { 'content-type': 'application/json', 'x-zcode-toolkit-key': current.current.key }, body: JSON.stringify(action) })
          if (!response.ok) {
            const error = await response.json().catch(() => ({}))
            setFailed(true); setNotice(['stale-state', 'account-changed'].includes(error.error) ? 'stale' : error.error === 'runtime-busy' ? 'busy' : ['account-login-required','account-isolation-unavailable','account-profile-invalid','account-profile-boundary'].includes(error.error) ? 'accountIsolationUnavailable' : action.action === 'accounts' ? 'accountError' : ['unsupported-reasoning', 'unsupported-channel', 'no-selectable-models'].includes(error.error) ? 'unsupported' : ['authentication', 'quota', 'throttled', 'entitlement', 'timeout', 'provider'].includes(error.category) ? error.category : error.category === 'channel' ? 'channelFailure' : 'actionFailed')
          } else setNotice('applied')
        }
        const response = await fetch(route, { credentials: 'same-origin', signal: controller.signal })
        const next = response.ok ? parseToolkitState(await response.json()) : undefined
        if (!next) throw new Error('unavailable')
        current.current = next; setState(next)
      } catch {
        if (!controller.signal.aborted) { setFailed(true); setNotice('unavailable') }
      } finally { if (requestRef.current === controller) { requestRef.current = null; setPending(false) } }
    }
    React.useEffect(() => { void request(); return () => { requestRef.current?.abort() } }, [])
    if (view === 'summary') return t('intro')
    /** @param {string} key @param {()=>void} onClick @param {boolean} [disabled] */
    const button = (key, onClick, disabled = false) => h('button', { type: 'button', style: control, disabled: pending || disabled, onClick }, t(key))
    /** @param {any} patch */
    const save = patch => { void request(makeAction(current.current, 'settings', patch)) }
    /** @param {string} action */
    const act = action => { void request(makeAction(current.current, action)) }
    const busy = pending || state?.busy
    const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,170px),1fr))', gap: 8 }
    return h('div', { style: { ...column, color: 'var(--dsw-alias-label-primary)', padding: '0 4px', width: '100%', boxSizing: 'border-box', fontSize: 13, lineHeight: 1.6 } },
      h('div', { style: { ...row, justifyContent: 'space-between' } }, h('h2', { style: { fontSize: 19, margin: 0 } }, t('title')), button('refresh', () => { void request() })),
      h('p', { style: small }, t('intro')),
      notice ? h('p', { role: failed ? 'alert' : 'status', style: { ...small, padding: 10, border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 8 } }, t(notice)) : null,
      !state ? h('p', { style: small, role: 'status' }, t(pending ? 'loading' : 'unavailable')) : h(React.Fragment, null,
        section(t('status'), h('div', { style: grid }, fact(t, 'version', state.version), fact(t, 'kernel', state.kernelVersion), fact(t, 'channel', state.accountMode === 'start-plan' ? 'Start Plan' : 'Coding Plan / CLI'), fact(t, 'credentials', display(state.credentials)), fact(t, 'runtime', display(state.runtime.runtime))),
          h('p', { style: small }, t('localOnly')), h('p', { style: small }, t('generationScope')),
          state.accountMode === 'start-plan' ? h('div', { style: row }, button('refreshPlan', () => act('refresh-plan'), busy)) : null,
          state.plan ? h('div', { style: column }, h('p', { style: small }, `${t('observed')}: ${new Date(state.plan.observedAt).toLocaleString()}`), state.plan.models?.length ? h('p', null, state.plan.models.join(' · ')) : null, !state.plan.balances.length ? h('p', { style: small }, t('noBalances')) : null, ...(state.plan.balances.length ? state.plan.balances : []).map((/** @type {any} */ balance, /** @type {number} */ index) => h('div', { key: index, style: { ...column, gap: 6 } }, h('strong', null, balance.name ?? t('unknown')), h('div', { style: grid }, ...['remaining', 'used', 'total'].map(key => fact(t, key, balance[`${key}Units`]))), h('p', { style: small }, `${t('unit')}: ${balance.unitType ?? t('unknown')}`)))) : null),
        h(AccountsPanel, { state, busy, request, t }),
        section(t('models'), h('div', { style: row }, button('refreshCatalog', () => act('refresh-catalog'), busy)),
          state.models.length === 0 ? h('p', { style: small }, t(state.modelSource === 'cli' ? 'emptyCatalog' : 'noModels')) : h('div', { style: column }, ...state.models.map((/** @type {any} */ model) => h('div', { key: model.id, style: { ...column, padding: 12, border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 10 } },
            h('div', { style: { ...row, justifyContent: 'space-between' } }, h('strong', { style: { overflowWrap: 'anywhere' } }, model.name), h('label', { style: row }, h('input', { type: 'checkbox', checked: model.visible, disabled: busy || (model.visible && state.models.filter((/** @type {any} */ item) => item.visible).length === 1), 'aria-label': `${t('visible')} ${model.name}`,
              onChange: (/** @type {any} */ event) => save({ hiddenModels: event.target.checked ? state.settings.hiddenModels.filter((/** @type {string} */ id) => id !== model.id) : [...state.settings.hiddenModels, model.id] }) }), t('visible'))),
            h('p', { style: small }, `${model.id} · ${t('context')}: ${model.contextWindow ?? t('unknown')} · ${t('output')}: ${model.maxTokens ?? t('unknown')} · ${t('image')}: ${t(model.image ? 'true' : 'false')}`),
            h('label', { style: row }, t('reasoning'), h('select', { style: control, value: state.settings.reasoning[model.id] ?? '', disabled: busy || !model.reasoningLevels.length, 'aria-label': `${t('reasoning')} ${model.name}`,
              onChange: (/** @type {any} */ event) => { const reasoning = { ...state.settings.reasoning }; if (event.target.value) reasoning[model.id] = event.target.value; else delete reasoning[model.id]; save({ reasoning }) } }, h('option', { value: '' }, t('upstream')), ...model.reasoningLevels.map((/** @type {string} */ level) => h('option', { value: level, key: level }, level)))))))),
        section(t('sessions'), h('div', { style: grid }, fact(t, 'active', state.runtime.active), fact(t, 'queued', state.runtime.queuedOrActive), fact(t, 'cached', state.runtime.cached)), h('div', { style: row }, button('clear', () => act('clear-cache'), busy)), h('p', { style: small }, t('clearHint')), h(RetryForm, { state, disabled: busy, save, t })),
        section(t('tools'), h('select', { style: control, value: state.settings.authorizationPolicy ?? '', disabled: busy, 'aria-label': t('tools'), onChange: (/** @type {any} */ event) => save({ authorizationPolicy: event.target.value || null }) }, h('option', { value: '' }, `${t('follow')} (${state.authorizationPolicy})`), h('option', { value: 'deny' }, t('deny')), h('option', { value: 'allow-all' }, t('allow'))), h('p', { style: small }, t('toolHint'))),
        section(t('observations'), h('p', { style: small }, t('usageHint')), !state.observations?.length ? h('p', { style: small }, t('empty')) : h('ul', { style: { ...column, margin: 0, paddingLeft: 20 } }, ...state.observations.map((/** @type {any} */ observation, /** @type {number} */ index) => h('li', { key: index, style: small }, `${new Date(observation.observedAt).toLocaleString()} · ${observation.model ?? ''} · ${t(observation.result)}${observation.category ? ` (${display(observation.category)})` : ''}`, h('div', null, ['inputTokens', 'outputTokens', 'cacheReadTokens'].map(key => `${t(({ inputTokens: 'input', outputTokens: 'outputTokens', cacheReadTokens: 'cacheTokens' })[key])}: ${observation.usage?.[key] ?? t('unknown')}`).join(' · ')))))),
        section(t('diagnostic'), h('p', { style: small }, t('reportHint')), button('copy', () => { void navigator.clipboard.writeText(JSON.stringify(state.diagnostic, null, 2)).then(() => { setFailed(false); setNotice('copied') }, () => { setFailed(true); setNotice('actionFailed') }) }), h('details', null, h('summary', null, t('diagnostic')), h('pre', { style: { ...small, padding: 12, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, JSON.stringify(state.diagnostic, null, 2))))))
  }

  /** @param {any} ctx */
  function apply(ctx) {
    const namespace = 'settings.zcode-toolkit'
    ctx.effect(() => ctx.locale.register(namespace, messages), 'zcode: toolkit copy')
    const t = ctx.locale.bind(namespace)
    ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({ name: 'plugins.bundle.config', key: 'dsh-zcode-plan-bridge', locale: namespace, inject: () => ({ t }) }, ToolkitPanel))
  }
  return { name: 'dsh-zcode-plan-bridge-client', inject: ['slots', 'locale'], apply }
}
