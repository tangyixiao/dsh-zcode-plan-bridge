<p align="center"><img src="assets/logo.webp" width="192" height="192" alt="ZCode Plan Bridge logo"></p>

<h1 align="center">ZCode Plan Bridge</h1>

<p align="center">Run DSH model requests through your signed-in ZCode CLI, with real streaming, image input and account-derived model catalogs.</p>

<p align="center"><a href="https://github.com/tangyixiao/dsh-zcode-plan-bridge"><img src="docs/assets/banner-en.svg" width="100%" alt="ZCode Plan Bridge — Project and usage guide"></a></p>

<p align="center"><a href="README.md">简体中文</a> · <a href="README.en.md">English</a></p>

[![Stars](https://img.shields.io/github/stars/tangyixiao/dsh-zcode-plan-bridge?style=flat)](https://github.com/tangyixiao/dsh-zcode-plan-bridge/stargazers) [![CI](https://img.shields.io/github/actions/workflow/status/tangyixiao/dsh-zcode-plan-bridge/check.yml?branch=main)](https://github.com/tangyixiao/dsh-zcode-plan-bridge/actions/workflows/check.yml) [![License](https://img.shields.io/github/license/tangyixiao/dsh-zcode-plan-bridge)](LICENSE) [![npm](https://img.shields.io/npm/v/dsh-zcode-plan-bridge)](https://www.npmjs.com/package/dsh-zcode-plan-bridge)

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/feature-1-en-dark.svg"><img src="docs/assets/feature-1-en-light.svg" width="260" alt="Native account modes: Coding Plan and Start Plan stay explicit"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/feature-2-en-dark.svg"><img src="docs/assets/feature-2-en-light.svg" width="260" alt="Streaming and images: Resident app-server and session reuse"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/feature-3-en-dark.svg"><img src="docs/assets/feature-3-en-light.svg" width="260" alt="Dynamic catalogs: Capabilities from CLI and account evidence"></picture>
</p>

## Get started

Desktop: install the release `.tgz` through Extensions → Plugin Management → Add Plugin. For a Web profile you explicitly control:

```sh
dsh plugin --profile web add dsh-zcode-plan-bridge@0.7.8
```

Select the ZCode CLI provider in DSH and set `accountMode: start-plan` for Start Plan. When upgrading from 0.6.x, authorize each independent account once through ZCode. The toolkit shows the login command for each account. Your account order and rotation settings carry forward. [Independent account setup](docs/zswitch-accounts.md)

## Status and compatibility

| Item | Current source of truth |
| --- | --- |
| Source version | `0.7.8` · see [package.json](package.json) |
| Distribution | `npm` · [Releases](https://github.com/tangyixiao/dsh-zcode-plan-bridge/releases) |
| DSH | `>=0.1.5 <0.3.0-0 \|\| ^0.1.5-rc.1 \|\| ^0.1.7-rc.1 \|\| ^0.2.0-rc.1 \|\| ^0.2.1-rc.1 \|\| 0.2.2-rc.1 \|\| 0.2.2-rc.3 \|\| 0.2.2-rc.5 \|\| 0.3.0-rc.2 \|\| 0.3.0-rc.3 \|\| 0.3.0-rc.4 \|\| 0.3.0-rc.5 \|\| 0.4.0-rc.1 \|\| 0.4.0-rc.2` |
| Node.js | `>=22` |
| Development | [Open issues](https://github.com/tangyixiao/dsh-zcode-plan-bridge/issues?q=is%3Aissue+is%3Aopen) · [CI](https://github.com/tangyixiao/dsh-zcode-plan-bridge/actions) |

A readable catalog, a loaded plugin and successful inference are separate facts. On newer ZCode Desktop kernels where `account:*` provider config is delivered by the Desktop host (such as bundled CLI `0.18.0`), a standalone-spawned `app-server` can return an empty catalog; `doctor` and `models` report that as a hard failure and DSH stops before generation with an `INVALID_CONFIG` empty-catalog diagnostic. Preserve an existing `0.6.0-community.*` preview installation rather than replacing it with a stable channel.

[Native Retry guide](community/README.md)

## ZCode toolkit and accounts

`0.6.5` provides a bilingual DSH plugin configuration panel: local status and Start Plan model discovery, model visibility and default reasoning, session and Retry controls, recent token/failure observations, and shareable diagnostics. It preserves the `zcode-cli` provider; missing UI or authenticated host services leave CLI and model-provider use intact.

Session title requests ask the model for a summary through a separate disposable native session, which closes when the request settles. They do not return a prompt prefix or reuse the main chat's native session. The original host title plugin still owns its input limit and timeout.

`0.6.5` explicitly calls the host's `connection.requestRejection` at the toolkit entry before the existing owner, same-origin and control-key checks. Missing, throwing or contract-invalid host checks deny access; authenticated Desktop forwarding may still omit Origin. See the [changelog](CHANGELOG.md).

Account controls reuse the Z·SWITCH library. When independent rotation is enabled, a confirmed quota failure waits for native tools to drain and continues the current task on the next eligible account by default. Shared rotation switches on the next new request. See the [account guide](docs/zswitch-accounts.md).

Preferences are scoped to the account profile, sign-in state and plan channel. An explicit per-request reasoning effort wins. Active/queued requests block cache clearing and preference mutations. `status`, `capabilities`, and `doctor --share` inspect local state without starting generation; ordinary `doctor` and `models` start app-server catalog discovery and are not fully offline.

[Toolkit guide / 工具箱说明](docs/toolkit.md) · [Acceptance record](docs/toolkit-acceptance.md). Source tests, installation/activation and live inference remain separate evidence. Historical acceptance records describe the versions actually tested.

## Development and participation

```sh
npm ci --ignore-scripts
npm run test:offline
npm run typecheck
node tools/check-repository.mjs
```

[Contributing](CONTRIBUTING.md) · [Support](SUPPORT.md) · [Questions](https://github.com/tangyixiao/dsh-zcode-plan-bridge/discussions) · [Report a bug](https://github.com/tangyixiao/dsh-zcode-plan-bridge/issues/new/choose) · [Security](SECURITY.md) · [Maintenance](docs/maintenance.md)

## Star History

<picture><source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/chart?repos=tangyixiao/dsh-zcode-plan-bridge&amp;type=date&amp;theme=dark&amp;legend=top-left"><img src="https://api.star-history.com/chart?repos=tangyixiao/dsh-zcode-plan-bridge&amp;type=date&amp;legend=top-left" width="900" alt="ZCode Plan Bridge Star History"></picture>

[Interactive chart](https://www.star-history.com/?repos=tangyixiao%2Fdsh-zcode-plan-bridge&type=date) · [GitHub Stars](https://github.com/tangyixiao/dsh-zcode-plan-bridge/stargazers)

The external chart uses real star records and may be cached or unavailable; no development percentage is inferred.

## Origin and licenses

[Software license](LICENSE) · [Logo artwork and attribution](assets/NOTICE.md)

Software retains its existing license. Whale-girl derivative artwork is separately CC BY-NC-SA 4.0 with the attribution chain for 上善, ZipZipPipe and Small-tailqwq.

Derived from [kyle123740/dsh-zcode-cli-proxy](https://github.com/kyle123740/dsh-zcode-cli-proxy), under AGPL-3.0.

Offline validation: `npm run test:offline`. `npm run test:native` retains the real CLI/Desktop kernel suites and requires the corresponding installed hosts; `npm run test:all` runs full discovery.
