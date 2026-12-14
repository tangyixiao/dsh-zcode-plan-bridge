# DSH ZCode Plan Bridge 0.7.3

ZCode 提供方与账户工具箱现已支持在 DSH `0.3.0-rc.2` 中加载。

- 扩展 `engines.dsh` 与 `@deepseek-ai/dsh-llm` peer 兼容范围至 `>=0.1.5 <0.3.0-0 || ^0.1.5-rc.1 || ^0.1.7-rc.1 || ^0.2.0-rc.1 || ^0.2.1-rc.1 || 0.2.2-rc.1 || 0.2.2-rc.3 || 0.2.2-rc.5 || 0.3.0-rc.2`。
- 对齐 DSH `0.3.0-rc.2` 类型与开发依赖（`@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/schemastery@3.20.0`、`@deepseek-ai/dsh-llm@0.3.0-rc.2`、`@deepseek-ai/dsh-attachment@0.3.0-rc.2`、`@deepseek-ai/dsh-typert-protocol@0.3.0-rc.2`）。
- 保留既有独立账号登录、自动切换、流式与任务进度映射及工具箱宿主准入校验。真实模型生成仍取决于本机 ZCode CLI 登录状态与账号额度。

[发行版本与安装方式](https://github.com/tangyixiao/dsh-zcode-plan-bridge/releases/tag/v0.7.3)
