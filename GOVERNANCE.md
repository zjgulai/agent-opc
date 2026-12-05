# 治理边界

本文件约束整个 monorepo 的私密边界、许可分区与发布流程。与各子目录规则冲突时，子目录规则在其目录内优先，本文件在仓库级事务上优先。

## 1. 证据纪律（继承自 Atlas）

以下每种是不同证据，不得互相升级：

`README 声明` → `存在 SKILL.md` → `静态结构检查` → `安装成功` → `任务实测` → `生产可用`；`已安装`、`已认证`、`调用通过`、`生产可用` 四种状态分开陈述。能力收录可以早于验证晋级，`candidate-only` 是默认结论上限。发布收据必须包含可复核的产物（commit、workflow run、字节数、SHA-256）。

## 2. 私密内容硬挡清单

以下内容禁止进入本仓库任何提交（根 `.gitignore` 同步硬挡，`scripts/verify-public-safety.mjs` 为强制门）：

| 内容 | 位置（源） | 原因 |
|---|---|---|
| `_raw/`、`_archive/`、`_template/` | experience-distill | 原始语料含真实会话、凭据、邮箱、本地路径 |
| `books/凭据泄漏清单-2026-11-06.md` | experience-distill | token 指纹与账号 |
| `books/实战演练-场景E-公开前审查.md` | experience-distill | 安全漏洞细节 |
| plugin-intelligence-site 全部源码 | 本地 `codex-research/plugin-intelligence-site` | 受保护运行时，无许可文件，未获再分发授权 |
| `.openai/hosting.json` | plugin-intelligence-site | 发布绑定配置 |
| `benchmarks/.runs/` | atlas | 原始 benchmark 运行记录（atlas 自身 .gitignore 已挡） |

## 3. 许可分区

本仓库未设统一 LICENSE（待定项）。各目录内容按其自身边界理解：

- **`atlas/`**：不替外部插件说明、上游 Skill 仓库或第三方数据声明新许可；短元数据与研究映射的边界见 `atlas/README.md` 许可一节。
- **`handbook/`**：Apache-2.0（`handbook/LICENSE`，随 Session_Agent 已发布边界迁入）；引用的外部会话内容已按蒸馏方法脱敏。handbook 的公开边界以 Session_Agent 发布仓为准，不包含本地未发布的 `PLAN.md` 与 7 个语料构建脚本。
- **`intelligence/`**：成品由受保护运行时的本地应用生成，运行时许可未确认。仓库只分发成品 HTML 供浏览，不包含、也不暗示源码或运行时的再分发授权。
- **顶层**（README、AGENTS、GOVERNANCE、scripts）：仓库结构与治理文档，许可随待定项一并决定。

## 4. 发布流程

1. `node scripts/verify-public-safety.mjs` 通过（私密零泄漏）。
2. `node scripts/assemble-pages.mjs` 组装 `.pages-dist/`（Atlas 在根，intelligence 在 `/intelligence/`，输出完整性清单）。
3. push `main` 触发 Pages workflow；确认 workflow 与 deployment success。
4. 核对公网入口 SHA 与本地一致，按 `atlas/PLAN.md` 收据格式写发布收据。

安全门失败即挡发布，不产出残缺站点。

## 5. 事实与推断的标注

页面与文档中的研究映射是推断，不是官方定位；外部项目的 Stars、README 声明、Skill 存在与安装、运行、生产可用是七种不同证据。任何文档改动不得把推断写成已验证事实。
