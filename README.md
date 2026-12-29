<p align="center"><img src="assets/logo.webp" width="192" height="192" alt="ZCode Plan Bridge logo"></p>

<h1 align="center">ZCode Plan Bridge</h1>

<p align="center">把 DSH 的模型请求交给本机已登录的 ZCode CLI，提供真实流式、图片和按账号读取的模型目录。</p>

<p align="center"><a href="https://github.com/tangyixiao/dsh-zcode-plan-bridge"><img src="docs/assets/banner-zh-CN.svg" width="100%" alt="ZCode Plan Bridge — 查看项目与使用说明"></a></p>

<p align="center"><a href="README.md">简体中文</a> · <a href="README.en.md">English</a></p>

[![Stars](https://img.shields.io/github/stars/tangyixiao/dsh-zcode-plan-bridge?style=flat)](https://github.com/tangyixiao/dsh-zcode-plan-bridge/stargazers) [![CI](https://img.shields.io/github/actions/workflow/status/tangyixiao/dsh-zcode-plan-bridge/check.yml?branch=main)](https://github.com/tangyixiao/dsh-zcode-plan-bridge/actions/workflows/check.yml) [![License](https://img.shields.io/github/license/tangyixiao/dsh-zcode-plan-bridge)](LICENSE) [![npm](https://img.shields.io/npm/v/dsh-zcode-plan-bridge)](https://www.npmjs.com/package/dsh-zcode-plan-bridge)

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/feature-1-zh-CN-dark.svg"><img src="docs/assets/feature-1-zh-CN-light.svg" width="260" alt="原生账号通道: 区分 Coding Plan 与 Start Plan"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/feature-2-zh-CN-dark.svg"><img src="docs/assets/feature-2-zh-CN-light.svg" width="260" alt="流式与图片: 常驻 app-server 与会话复用"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/feature-3-zh-CN-dark.svg"><img src="docs/assets/feature-3-zh-CN-light.svg" width="260" alt="动态模型目录: 按 CLI 与账号授权读取能力"></picture>
</p>

## 开始使用

Desktop：从发行页下载 `.tgz`，在“扩展 → 插件管理 → 添加插件”中安装。命令行示例用于你明确控制的 Web profile：

```sh
dsh plugin --profile web add dsh-zcode-plan-bridge@0.7.8
```

在 DSH 选择 `ZCode CLI`，使用 Start Plan 时设置 `accountMode: start-plan`。从 0.6.x 升级后，独立模式中的每个账号需要在 ZCode 登录页授权一次。打开工具箱的账号列表，按对应账号的命令登录。原有账号顺序与自动切换设置会保留。[独立账号登录与升级](docs/zswitch-accounts.md)

## 当前状态与兼容性

| 项目 | 当前依据 |
| --- | --- |
| 源码版本 | `0.7.8` · 以 [package.json](package.json) 为准 |
| 分发方式 | `npm` · [Releases](https://github.com/tangyixiao/dsh-zcode-plan-bridge/releases) |
| DSH | `>=0.1.5 <0.3.0-0 \|\| ^0.1.5-rc.1 \|\| ^0.1.7-rc.1 \|\| ^0.2.0-rc.1 \|\| ^0.2.1-rc.1 \|\| 0.2.2-rc.1 \|\| 0.2.2-rc.3 \|\| 0.2.2-rc.5 \|\| 0.3.0-rc.2 \|\| 0.3.0-rc.3 \|\| 0.3.0-rc.4 \|\| 0.3.0-rc.5 \|\| 0.4.0-rc.1 \|\| 0.4.0-rc.2` |
| Node.js | `>=22` |
| 开发状态 | [Open issues](https://github.com/tangyixiao/dsh-zcode-plan-bridge/issues?q=is%3Aissue+is%3Aopen) · [CI](https://github.com/tangyixiao/dsh-zcode-plan-bridge/actions) |

模型目录可读、插件加载成功和真实生成成功是不同证据。若 ZCode 桌面端新内核改为由桌面主程序投喂 `account:*` 账号配置（例如 CLI `0.18.0`），独立启动的 `app-server` 可能返回空目录，此时 `doctor` / `models` 会将其标为硬失败，对话会在发送生成请求前以 `INVALID_CONFIG` 提示目录为空。保留现有 `0.6.0-community.*` 预览安装；不要用稳定渠道覆盖它。

[详细使用、配置与故障排查](docs/guide.zh-CN.md) · [原生 Retry 说明](community/README.md)

## ZCode 工具箱与多账号

`0.6.5` 提供中英文工具箱：本地状态与 Start Plan 模型目录、模型显示与默认推理、会话与 Retry 管理、近期 token / 错误观测和可分享诊断。沿用现有 `zcode-cli` 接入，缺少宿主界面或认证服务时保留命令行与模型提供方。

会话标题请求使用模型生成摘要，通过独立的临时原生会话执行并在结束后关闭；不会把提示词前缀当作生成结果，也不会复用主聊天的原生会话。宿主的标题生成输入上限与超时仍由原版标题插件控制。

`0.6.5` 在工具箱入口显式调用宿主 `connection.requestRejection`，通过后再检查主人身份、同源和控制密钥。缺少宿主准入检查、检查抛错或返回不符合合同的结果时拒绝访问；认证后的 Desktop 转发仍可省略 Origin。见[变更记录](CHANGELOG.md)。

多账号功能复用 Z·SWITCH 的账号库。启用独立账号轮换后，额度耗尽时默认等后台工具收尾，再换号继续当前任务。共同模式使用下一条新请求触发换号。操作方法见[多账号说明](docs/zswitch-accounts.md)。

设置按账号工作目录、登录状态和套餐通道隔离；单次请求明确指定的推理档位优先。活跃与排队请求会阻止清理和设置修改。`status`、`capabilities`、`doctor --share` 只读本地状态，不启动生成；普通 `doctor` / `models` 会启动 app-server 查询目录，不能称为完全离线。

[工具箱使用与边界 / Toolkit guide](docs/toolkit.md) · [本轮验收记录](docs/toolkit-acceptance.md)。源码、测试、安装加载和真实生成分别验收；历史验收记录仅描述当时实际测试的版本。

## 开发与参与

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

图表由外部服务按真实星标数据生成，可能缓存或暂时不可用；未填造开发百分比。

## 来源与许可

[Software license](LICENSE) · [Logo artwork and attribution](assets/NOTICE.md)

软件保持原许可证；鲸鱼娘衍生美术单独采用 CC BY-NC-SA 4.0，并保留上善、ZipZipPipe、Small-tailqwq 的署名链。

Derived from [kyle123740/dsh-zcode-cli-proxy](https://github.com/kyle123740/dsh-zcode-cli-proxy), under AGPL-3.0.

离线检查：`npm run test:offline`。`npm run test:native` 保留真实 CLI / Desktop 内核验收，需要对应本机安装；`npm run test:all` 运行完整发现集。
