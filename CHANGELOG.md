# Changelog

## 0.7.9

- Qualify the ZCode provider and toolkit on DSH 0.4.0-rc.2 (Cordis 4.3.0, Schemastery 3.21.0) and include `0.4.0-rc.2` in the DSH engine and `@deepseek-ai/dsh-llm` peer ranges.

## 0.7.8

- Qualify the ZCode provider and toolkit on DSH 0.4.0-rc.1 (Cordis 4.3.0, Schemastery 3.21.0), add Cordis 4.3 `connection:authentication` fallback alongside legacy `connection.authentication`, and include `0.4.0-rc.1` in the DSH engine and `@deepseek-ai/dsh-llm` peer ranges.

## 0.7.7

- Qualify the ZCode provider and toolkit on DSH 0.3.0-rc.5 (Cordis 4.2.1, Schemastery 3.20.1) and include `0.3.0-rc.5` in the DSH engine and `@deepseek-ai/dsh-llm` peer ranges.

## 0.7.6

- Coalesce concurrent `ZSwitchAccounts.hydrate()` calls to prevent `runtime-busy`, map `zcode-switch` `zai_cn` provider to `bigmodel`, and isolate the Start Plan child runtime environment (#53).

## 0.7.5

- Qualify the ZCode provider and toolkit on DSH 0.3.0-rc.4 (Cordis 4.2.1, Schemastery 3.20.1) and include `0.3.0-rc.4` in the DSH engine and `@deepseek-ai/dsh-llm` peer ranges.

## 0.7.4

- Qualify the ZCode provider and toolkit on DSH 0.3.0-rc.3 (Cordis 4.2.1, Schemastery 3.20.1) and include `0.3.0-rc.3` in the DSH engine and `@deepseek-ai/dsh-llm` peer ranges.

## 0.7.3

- Qualify the ZCode provider and toolkit on DSH 0.3.0-rc.2 (Cordis 4.2.0, Schemastery 3.20.0, React 19 client runtime) and include `0.3.0-rc.2` in the DSH engine and `@deepseek-ai/dsh-llm` peer ranges.

## 0.7.2

- Sync `@types/node` and CI action updates (#45, #46).

## 0.7.1

- Fail before generation with an actionable `INVALID_CONFIG` diagnostic when `session/create` explicitly returns an empty native model catalog (`settings.model.available = []`), explaining that newer ZCode Desktop kernels (such as bundled CLI `0.18.0`) deliver `account:*` provider configuration from the Desktop host.
- Mark empty native catalogs, missing channel models, and catalog probe failures as explicit `FAIL:` hard failures (`ok: false`, exit code `1`) in `doctor`, `models`, and `turn`, with consistent structured `--json` status fields and host-fed cause guidance.
- Report an empty read native catalog truthfully in the DSH toolkit instead of showing static fallback entries or "catalog not read yet".

## 0.7.0

- Sign in to each independent DSH profile once through ZCode. Existing account order and rotation settings carry forward. ZCode handles authentication in its own process.
- Select Start Plan models from the catalog supplied by the active ZCode session. The toolkit displays the models on that route.
- Show completed native task lists, child tasks and message boundaries in the DSH conversation.
- Locate the Desktop 3.19.1 provider catalog and report early app-server exits promptly.

## 0.6.8

- Continue the current DSH task by default after confirmed quota exhaustion when independent account rotation is enabled. The bridge waits for native background work to drain and starts a new request with a checkpoint on the next eligible account.
- Keep explicit `resumeOnQuotaExhaustion: false`, shared-mode next-request rotation, cancellation and the unchanged-input replay guard.

## 0.6.7

- Qualify the provider and toolkit on DSH 0.2.2-rc.5 and include the exact host release in the DSH engine and model peer ranges.

## 0.6.6

- Recognize the observed Start Plan quota error `1005` / `exceed quota limit` when native attribution identifies `account:zai-start-plan`, so the next new request can rotate to another saved account after quota exhaustion.
- Preserve structured `1113` support, ordered account selection, restart persistence and failed-request replay protection. Other `1005` messages/routes, cancellation, context overflow and ordinary HTTP limits do not trigger rotation.

## 0.6.5

- Generate actual session summaries in disposable native sessions instead of returning a fabricated 24-character prompt-prefix result.
- Preserve the main conversation session and close auxiliary native sessions on settlement.
- Retain the full 0.6.4 toolkit host/owner admission protections.

## 0.6.4

- Explicitly apply the host's synchronous `connection.requestRejection(req)` contract before toolkit owner admission, request-body reads, state reads or account/runtime actions. Only `undefined` passes; `401` / `403` reject, and missing, throwing or invalid checks fail closed. Promise/thenable results are denied and their rejections consumed.
- Preserve owner authorization, method and same-origin checks, bounded JSON, the process control key, scope/revision protection and authenticated Desktop forwarding without Origin.
- Reject malformed or asynchronous owner admissions and throwing identity access before body reads or toolkit work; consume rejected async admissions.
- Add registration-level rejection/order/lifecycle regressions and keep the HTTP and existing toolkit protection tests.

工具箱先执行宿主公共准入检查；只有同步返回 `undefined` 才继续。缺少检查、异常和无效返回均拒绝，保留现有主人身份、同源、密钥、scope/revision 与 Desktop 转发保护。
