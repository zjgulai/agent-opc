# 整合方案：codex-research 三子项目 → 新仓库

> 用 figure-it-out 方法设计。本文件是执行前的完整计划，也是决策留痕。
> 制定时间：2026-12-05。执行前四个分叉决策已由用户冻结（见下）。
> 2026-12-05 补记：整合已完成，本副本为随仓库保存的正本；迁移源 `/Users/lute/project/codex-research/INTEGRATION_PLAN.md` 保留原始一份。执行轨迹见 `.audit/integration.todo.md`（本地，不入库）。

---

## 1. 目标复述

把 `/Users/lute/project/codex-research` 下三个性质不同的子项目整合成一个完整项目，构建一个新的公开 GitHub 仓库。用户目标：一个仓库承载全部成果，对外有统一入口，对内保留各自已有的证据纪律和验证门。

三个子项目的现状：

| 子项目 | 性质 | 大小 | git | 公开状态 |
|---|---|---|---|---|
| `codex_research_site` | 静态单文件站点（Agent OPC Atlas），纯 node 构建 | 33M（.git 占 27M） | 有，→ zjgulai/codex_research，12 个 Phase 发布收据 | 已公开 + Pages |
| `experience-distill` | Markdown 手册（17 卡 + 16 本 + 脚本），含 2 份必须保密的内部文件 | 108M（107M 是不入库的 `_raw`） | 无本地仓 | 已发布到 zjgulai/Session_Agent |
| `plugin-intelligence-site` | 从 Data 插件复制的 React 数据应用（Codex Plugin Intelligence 仪表盘），受保护运行时，无许可文件 | 56M（源码 18M + dist 19M + 离线导出 19.7M） | 无本地仓 | 未公开 |

辅助资产：`research/`（16M，Atlas 构建的数据输入与生成脚本）和顶层两份审计文档（MECE 清单 540KB、Skill 审计 37KB）。

## 2. 已冻结的决策

| # | 分叉 | 决策 |
|---|---|---|
| D1 | 整合形态 | **Monorepo 分区共存**：三个子项目独立目录、各自结构不动，顶层加统一导航与治理层 |
| D2 | Git 历史 | **保留完整历史**：用 `git subtree` 把 codex_research_site 全部提交带进新仓库 |
| D3 | 发布 | **公开仓 + GitHub Pages**：Atlas 为 Pages 首页，intelligence 离线导出挂 `/intelligence/` 子路径，handbook 以 GitHub 仓内 Markdown 阅读 |
| D4 | intelligence 源码 | **不进新仓**：只迁离线导出 HTML 成品 + 来源说明；protected runtime 的许可风险就此规避 |

## 3. 目标仓库结构

建议仓名 `agent-opc`（zjgulai/agent-opc），可改。目录结构：

```
agent-opc/
├── README.md                  ← 顶层总览：三个子项目是什么、相互关系、各入口
├── AGENTS.md                  ← 顶层 agent 导航：先读本文件，再按目录进入各子项目规则
├── GOVERNANCE.md              ← 统一边界：证据纪律、私密清单、发布流程、分区许可说明
├── .gitignore                 ← 合并三份既有规则 + 私密内容硬挡
├── .github/workflows/deploy.yml  ← 统一 Pages 部署（assemble 脚本 + upload artifact）
├── scripts/
│   ├── assemble-pages.mjs     ← 组装 Pages 发布目录，输出完整性清单（SHA-256）
│   └── verify-public-safety.mjs ← 私密内容扫描门（进 CI）
├── atlas/                     ← codex_research_site 原样迁入（subtree，历史保留）
│   ├── README.md METHODOLOGY.md PLAN.md CONTEXT.md design-qa.md AGENTS.md
│   ├── public/index.html      ← 主站（Pages 首页来源）
│   ├── scripts/ benchmarks/ data/
│   └── .gitignore             ← 随 subtree 保留
├── handbook/                  ← experience-distill 公开子集
│   ├── README.md PLAN.md 05-support-全量.md
│   ├── books/                 ← 16 本公开（剔除 2 份内部文件）
│   ├── cards/                 ← 17 张经验卡
│   └── scripts/               ← 抽取、校验、敏感扫描脚本
├── intelligence/
│   ├── Codex-Plugin-Intelligence-4184.html  ← 19.7MB 离线单文件成品
│   └── PROVENANCE.md          ← 来源、生成时间、SHA-256、再生成路径说明
├── research/                  ← Atlas 构建数据输入与生成脚本（原样迁入）
│   ├── plugin-research-snapshot.json (16.8M) github-signals.json
│   ├── build-plugin-research.mjs sync-site-data.mjs plugin-research-audit.json
└── docs/audits/               ← 顶层两份审计文档（MECE 清单、Skill 审计）
```

不进入仓库的内容（硬挡名单）：

- `experience-distill/_raw/`（107M 原始语料，含真实会话与凭据）、`_archive/`、`_template/`
- `books/凭据泄漏清单-2026-11-06.md`（token 指纹与账号）
- `books/实战演练-场景E-公开前审查.md`（安全漏洞细节）
- `plugin-intelligence-site/` 全部源码（含 `AGENTS.md`、`protected-runtime.json`、`src/`、`dist/`、`.openai/hosting.json`）
- Atlas 的 `benchmarks/.runs/`（原 .gitignore 已挡，随 subtree 保留）

## 4. 完成谓词（Definition of Done）

每条都可证伪，执行完逐条核对：

| # | 谓词 | 验证方法 |
|---|---|---|
| P1 | Atlas 历史完整保留 | `git rev-list --count 0ae03c2` = 原仓 commit 数（19）且 0ae03c2 为 main 祖先；`atlas/PLAN.md` 收据引用的 commit SHA 全部能在新仓解析；文件级历史用 `git log 0ae03c2 -- PLAN.md`（原路径侧）与 `git log -- atlas/PLAN.md`（新路径侧）查询。注：`git log --follow` 无法跨 subtree 合并提交，属工具限制，不作为门槛（执行时发现并修正的口径，见 §6.1） |
| P2 | 迁移不改字节 | `atlas/public/index.html`、handbook 全部公开文件、intelligence 导出 HTML：迁移前后 SHA-256 一致（脚本比对，不用肉眼） |
| P3 | 私密内容零泄漏 | `verify-public-safety.mjs` 通过；该脚本有负向测试证明种入已知坏样本时会失败 |
| P4 | 各子项目验证门在新位置通过 | Atlas：`build-site.mjs` + `verify-artifact.mjs` + ELI5 checker；handbook：`verify_handbook.py` + `prepublish_scan.py`；intelligence：导出 HTML SHA 与 2026-09-16 03:58 本地文件一致。无法满足输入的检查（见 §7 边界）如实标 INCONCLUSIVE，不谎报通过 |
| P5 | Pages 发布可用 | workflow conclusion success；公网 `/`、`/intelligence/`、`/intelligence/integrity.json` 可达且 SHA 与本地一致；浏览器打开三入口无控制台错误 |
| P6 | 统一入口可读 | 顶层 README 让一个新读者 5 分钟内理解三者关系与入口（人工复核） |

## 5. 执行 Phase（每阶段一个可验证单元）

**Phase 0 决策与脚手架冻结**
建本地新仓 `git init`；`git subtree add --prefix=atlas` 迁入 codex_research_site 全部历史；写根 `.gitignore`（合并三份既有规则 + §3 硬挡名单）；顶层 `README.md` / `AGENTS.md` / `GOVERNANCE.md` 初稿。
验证门：`git log --follow` 验证 P1；`git ls-files | wc -l` 与原仓一致。
原则依据：脚手架先于内容（scaffold first），`.gitignore` 和验证脚本是后续每个阶段都受益的地基。

**Phase 1 handbook 迁入**
复制公开子集到 `handbook/`（排除硬挡名单两份文件与 `_raw` 等）；跑 `verify_handbook.py` 与 `prepublish_scan.py`。
验证门：P2 的 handbook 部分（逐文件 SHA 比对）+ P4 的 handbook 部分。
注意：两个脚本若依赖 `_raw/` 语料，在无语料环境的运行结果要如实记录（见 §7）。

**Phase 2 intelligence 迁入**
只复制 `.data-app-offline/exports/Codex-Plugin-Intelligence-4184.html`；写 `PROVENANCE.md`（来源项目路径、生成时间 2026-09-16 03:58、SHA-256、"源码保留在本地未公开、再生成需本地 Data 插件应用"）。
验证门：P2 的 intelligence 部分 + 浏览器打开导出文件确认可用。

**Phase 3 research 与顶层审计文档迁入**
`research/` 原样迁入；两份审计 md 进 `docs/audits/`；Atlas 构建链在新路径重跑：`build-site.mjs` 指向仓库内 `research/` 快照 → `verify-artifact.mjs` → ELI5 checker → 浏览器桌面/窄屏抽查。
验证门：P4 的 Atlas 部分。产物 index.html 必须与迁入时 SHA 一致（构建不改产物才说明数据链完好）。

**Phase 4 统一发布层**
写 `scripts/assemble-pages.mjs`（组装 `.pages-dist/`：Atlas public 在根、intelligence 导出为 `/intelligence/index.html`、输出 `integrity.json`）；写根 `.github/workflows/deploy.yml`；删除随 subtree 带入的 `atlas/.github/`（原 `pages.yml` 在子目录不生效，留着会误导）。
验证门：本地跑 assemble 后用静态服务器预览，三入口可达（P5 的本地部分）。
原则依据：assemble 和 integrity 清单是可重跑的工具，不是一次性手工操作（build the lever）。

**Phase 5 安全门**
写 `scripts/verify-public-safety.mjs`：断言 `git ls-files` 不含任何硬挡路径、对全部入库文本跑 secret 模式扫描（复用 `prepublish_scan.py` 的模式集）；先做负向测试（种入已知坏样本确认脚本报错），再正向通过。
验证门：P3。脚本报错时输出具体命中的文件与模式，不输出模糊失败。

**Phase 6 建远端仓、推送、发布收据**
`gh repo create zjgulai/agent-opc --public`；push main；确认 Pages workflow conclusion success、deployment status success；逐字节核对公网 `/`、`/intelligence/` SHA 与本地一致；按 Atlas `PLAN.md` 的收据格式写整合发布收据（commit、workflow run、deployment、字节数、SHA-256）。
验证门：P5 + P6。
注意：公开建仓与推送是外向动作，用户已通过 D3 授权公开仓 + Pages，但执行时点在推进前再向用户确认一次仓名。

**Phase 7 原仓库收尾（用户执行项）**
原 zjgulai/codex_research 归档（GitHub 仓库 Settings → Archive），README 顶部加一行指向新仓。Session_Agent 同理：新仓的 handbook 成为唯一源后，在 Session_Agent README 加"已并入"说明，归档时点由用户定。这一步只影响外部入口，不影响新仓完整性。

## 6. 技术路线细节

### 6.1 历史保留（subtree）

```bash
mkdir /Users/lute/project/agent-opc && cd /Users/lute/project/agent-opc
git init -b main
git remote add atlas-src /Users/lute/project/codex-research/codex_research_site
git fetch atlas-src main
git subtree add --prefix=atlas atlas-src/main
git remote remove atlas-src
```

`git subtree add` 保留全部提交对象与原始 SHA（这使 `atlas/PLAN.md` 收据引用的 commit 在新仓仍可解析）。已知限制：`git log --follow` 不能跨 subtree 合并提交，文件级历史查询按 P1 修正口径执行。handbook、intelligence、research 没有历史，作为后续普通 commit 进入，commit message 写明来源路径与时间点。

### 6.2 assemble-pages.mjs 契约

- 输入：`atlas/public/`、`intelligence/Codex-Plugin-Intelligence-4184.html`
- 输出：`.pages-dist/`（gitignore），结构 = Atlas public 内容在根 + `intelligence/index.html` + `intelligence/integrity.json`
- 行为：逐文件记录 SHA-256 与字节数；任何输入缺失即退出非零，不产出残缺站点；输出总计大小

### 6.3 verify-public-safety.mjs 契约

- 断言 1：`git ls-files` 与硬挡名单（§3）无交集，命中即逐条报出
- 断言 2：全部入库文本文件过 secret 模式扫描（模式集取自 handbook 的 `prepublish_scan.py`，保持单一来源）
- 断言 3：`intelligence/` 目录只允许出现白名单内的文件名
- 负向测试：临时种入一个含 token 样式字符串与硬挡路径的文件，确认脚本报错，测试后清理
- CI 中在部署前运行；失败即挡发布

### 6.4 deploy.yml 草案

```yaml
on:
  push: { branches: [main] }
  workflow_dispatch:
permissions: { contents: read, pages: write, id-token: write }
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v4
      - run: node scripts/verify-public-safety.mjs
      - run: node scripts/assemble-pages.mjs
      - uses: actions/upload-pages-artifact@v5
        with: { path: .pages-dist }
      - uses: actions/deploy-pages@v4
```

## 7. 风险与边界（如实声明）

| 风险/边界 | 处理 |
|---|---|
| Atlas 构建需要 `--catalog`（remote-plugin-catalog.json），该文件不在 `research/` 内，可能只存在于当时的本地路径 | Phase 3 执行时先找本地是否有；找不到则构建复验标 INCONCLUSIVE，收据写明缺口，用 SHA 比对（迁移不改字节）作为替代证据 |
| handbook 的 `verify_handbook.py` / `prepublish_scan.py` 可能依赖 `_raw/` 语料 | 无语料环境下跑不通的部分如实记录为未验证；`prepublish_scan` 的模式集仍可作为新仓安全门的扫描来源 |
| intelligence 导出 19.7MB 单文件进 Pages artifact | 低于 GitHub Pages 上限（单文件 100MB / 站点 1GB），可行；首推与部署时间会变长 |
| Pages 不渲染 Markdown | handbook 在 Pages 上仅作为文件存在，阅读入口是 GitHub 仓内渲染；README 写明。后续可选做单文件 md 渲染器，不在本批 |
| protected runtime 无许可文件 | D4 已规避（源码不进仓）；`PROVENANCE.md` 写明成品由本地应用生成，避免"这是开源产物"的误读 |
| 双公开仓并存（Session_Agent 与新仓 handbook） | Phase 7 收尾：Session_Agent 加"已并入"横幅并归档，避免内容漂移；时点由用户定 |
| 原 `atlas/.github/workflows/pages.yml` 随 subtree 带入但不生效 | Phase 4 移除，根 workflow 接管，路径参数改为 `atlas/public` |

## 8. 工作量与 rigor 级别

- 工作量：Phase 0–5 为本地脚本化迁移，一个工作会话内可完成；Phase 6 依赖 GitHub 远端；预计半天内。
- rigor：**中高**。理由：本地迁移完全可逆（源目录不动），但"公开建仓 + 保留历史"接近一次性动作，且涉及私密内容泄漏风险，所以每个 Phase 设独立验证门、私密门带负向测试、发布留 SHA 收据。gates 与 artifacts 是 rigor 的载体，不是"更努力"。
- 决策留痕：本文件即 Phase A/B 产物；执行期按 show-me-your-work 追加审计轨迹。

## 9. 待用户确认的遗留项

1. ~~仓名 `agent-opc`~~（已确认并建仓：zjgulai/agent-opc）
2. ~~Phase 6 建仓推送~~（已完成 2026-12-05：workflow `47501175438` success，deployment `8306726934`，公网 SHA 与本地逐字节一致，收据 `docs/RELEASE_RECEIPTS.md`）
3. Phase 7 原两仓归档时点（只影响外部入口，不阻塞新仓）：zjgulai/codex_research 与 zjgulai/Session_Agent 在 GitHub 上归档 + README 顶部加指向新仓的说明；Session_Agent 的 README 存在内容漂移（本地较新），归档前可顺带同步一次
