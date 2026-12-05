# Codex Plugin Intelligence · 成品来源与边界

本目录只包含仪表盘成品，不包含其源码。

## 成品

- 文件：`Codex-Plugin-Intelligence-4184.html`（离线单文件，含全部内嵌数据）
- SHA-256：`5d6348da78e18e9c62295eecf84dee1b14ffd2a654336ff5c1f6f7da625e833a`
- 大小：19,697,532 bytes
- 数据时点：研究快照 `generatedAt` 2026-09-15T18:01:19.457Z（与 `../research/plugin-research-snapshot.json` 同源时点）
- 导出时间：2026-09-16 03:58 +08:00

## 来源

由 `/Users/lute/project/codex-research/plugin-intelligence-site`（本地 Data 插件复制的 React 数据应用）经 `export-offline` 生成。该应用的源码与其受保护运行时（protected runtime）**不进入本仓库**，原因与许可边界见 `../GOVERNANCE.md` §2、§3。

## 再生成

本仓库不做再构建。再生成需要本地源项目与 Data 插件运行时环境；成品一经覆盖，需重新记录 SHA-256。

## 验证记录

- 2026-12-05 迁入：`cmp` 逐字节一致，SHA 与源文件一致。
- 2026-12-05 本地 HTTP 预览：页面标题 `Codex Plugin Intelligence`，四个页签与图表渲染完整，浏览器控制台 0 error / 0 warning（截图存 `.audit/intelligence-verify.png`，不入库）。
