# Agent OPC

三个互相衔接的成果组成的 monorepo：一套 Codex 插件与 Agent 能力的全栈映射研究，一个可复用的工作方法手册，一个插件情报仪表盘。

## 三个子项目

| 目录 | 是什么 | 入口 |
|---|---|---|
| `atlas/` | **Agent OPC Atlas**：4,184 个 Codex 插件与 96 条 Agent 能力到 M00–M13 全栈节点的映射，单文件离线站点 | GitHub Pages（本仓库部署后的首页 `/`） |
| `intelligence/` | **Codex Plugin Intelligence**：插件研究快照的仪表盘成品（离线单文件 HTML） | Pages 的 `/intelligence/` |
| `handbook/` | **经验蒸馏手册**：从 5 个月 coding 会话蒸馏出的 17 张经验卡 + 16 本手册 | GitHub 仓内 Markdown 渲染阅读 |

`research/` 是 Atlas 构建链的数据输入与生成脚本（16.8M 研究快照、抓取与同步脚本、审计文件）。顶层审计文档在 `docs/audits/`。

## 三者关系

```
research/（冻结的研究快照与脚本）
   ├── build-plugin-research.mjs → 同步到 atlas/ 构建链 → atlas/public/index.html
   └── 同一批快照数据（2026-09-15/16 时点）→ 本地 Data 插件应用生成 intelligence 成品

handbook/（独立产出）
   └── 蒸馏自 Codex / opencode / Claude 真实工作会话，与站点数据无依赖
```

Atlas 与 intelligence 覆盖同一批研究数据的不同侧面：Atlas 回答"某个开发节点该用什么"，intelligence 回答"这 4,184 个插件的公开声量与质量分布长什么样"。handbook 与它们无数据依赖，是工作方法层。

## 阅读与修改前必读

- 治理边界（私密清单、许可分区、发布流程）：[GOVERNANCE.md](GOVERNANCE.md)
- Agent 修改指引：[AGENTS.md](AGENTS.md)
- 各子项目规则在各目录内（如 `atlas/AGENTS.md`、`atlas/README.md`、`handbook/README.md`）

## 发布方式

push `main` 后，GitHub Actions 运行 `scripts/verify-public-safety.mjs` 与 `scripts/assemble-pages.mjs`，把组装结果部署到 GitHub Pages。handbook 不进 Pages，通过 GitHub 仓内阅读。

## 状态

- 2026-12-05：monorepo 整合启动，Atlas 以 subtree 迁入（历史完整保留，收据 SHA 均可解析）。
- Atlas 状态见 `atlas/PLAN.md`；handbook 状态见 `handbook/README.md`。
