# Release Notes — 0.7.6

修复 DSH Desktop 下 `ZCode CLI` / `Start Plan` 模型目录读取与子进程环境隔离问题（合入 #53）。

- 合并并发的 `ZSwitchAccounts.hydrate()` 请求，避免同时读取目录与模型列表时触发 `runtime-busy`。
- 将 `zcode-switch` 的 `zai_cn` provider 正确映射到 `bigmodel`。
- 隔离 Start Plan 子进程运行时环境，避免外部环境变量干扰原生目录与会话状态。
