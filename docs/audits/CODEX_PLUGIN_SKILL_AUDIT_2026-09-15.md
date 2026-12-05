# Codex 插件与技能全栈价值审计

> 快照时间：2026-09-15（Asia/Shanghai）
>
> 审计范围：当前 Codex Desktop 会话、Desktop 自带 plugin runtime、PATH 上的旧 Codex CLI、本机 skill/plugin cache、当前账号可见的插件目录，以及用户给出的 50 个候选插件。
>
> 本轮动作：只读盘点、连接状态最小验证和方案设计；未安装、卸载、启停插件，未修改权限或外部数据。

## 0. 结论先行

### 0.1 能否知道“全部”

可以精确知道当前这台机器、这个 Desktop runtime、这个账号、这个会话在这一时刻暴露出来的能力；不能诚实地声称知道“全球所有已发布和未来可安装的插件/技能”，因为插件目录、私有 marketplace、GitHub/local/workspace skills 和账号灰度会持续变化。

当前应采用四层口径，不能再用一个“已安装数量”概括：

| 层级 | 当前事实 | 能证明什么 | 不能证明什么 |
|---|---:|---|---|
| Desktop plugin registry | 21 个 installed/enabled | 当前 Desktop registry 的登记状态 | 不保证已认证、已连接或本轮已加载 |
| 当前可观察插件能力面 | 22 个插件包 | 21 个 registry 包，加上实际暴露且可调用的 `Sites` | 不代表每个包的所有功能都已连通 |
| 当前会话 visible skills | 123 个 | 本轮模型真正能选择和读取的 skills | 不等于磁盘 `SKILL.md` 数量 |
| 磁盘 raw inventory | 286 个 `SKILL.md` 实例；282 个可解析；225 个 raw unique name | 本机资产、重复和损坏情况 | 不能当成 286 个可调用能力 |
| Desktop 当前 available snapshot | 4,161 个未安装候选 | 当前账号与 runtime 可枚举的目录快照 | 不等于全球封闭全集，也不等于都值得审计/安装 |

最重要的治理结论：

1. **先治理能力面，再扩容。** 当前最突出的问题不是能力不足，而是 registry 代际分叉、重复缓存、陈旧配置、损坏 skills，以及 54 个 Vercel skills 带来的供应商偏置与上下文噪声。
2. **“安装”不等于“可用”。** 至少要区分 R1 可安装、R2 已加载 schema、R3 已认证并通过代表性只读、R4 受控写入与回滚通过。
3. **同类只留一个主系统。** 代码/CI、设计、任务、文档、部署、数据库、分析、会议记录各选一个 source of truth（SoR）或 control plane；不能因为都能装就全部启用。
4. **第一批候选只建议 `GitHub` + `Codex Security`，第三个位置按真实架构二选一：`Figma` 或 `Cloudflare`；如果都不是真实 SoR，就空着。**
5. **权限建议收紧。** 当前全局策略相当于允许低风险写入、重要动作再确认；建议改成默认只读/写前询问，生产部署、数据库、环境变量、CRM、广告与金融动作始终逐次确认。此项需要用户授权后再执行。

## 1. 审计模型：价值与成熟度分开算

### 1.1 质量分 S/100

| 维度 | 权重 | 挑剔标准 |
|---|---:|---|
| 高频业务杠杆 | 15 | 是否直接缩短 Agent 产品从需求到生产的关键路径 |
| 当前架构/SoR 契合 | 15 | 是否连接真实主系统，而非创造第二套事实来源 |
| 证据与可复现 | 15 | 输出能否回到源对象、diff、run、deployment、trace |
| 可靠性与失败恢复 | 15 | 错误是否可见；是否具备重试、幂等、超时和恢复边界 |
| 最小权限与审计 | 15 | scope 是否可控；写入是否确认；是否留下审计记录 |
| 相对原生能力增量 | 10 | 是否明显优于 shell、Git、浏览器或现有技能 |
| 可逆性、互操作与锁定 | 10 | 能否导出、替换、回滚；是否造成供应商锁定 |
| 成本、延迟与上下文税 | 5 | 是否把低频能力长期塞入选择面 |

建议门槛：

- Tier 0：S ≥ 80，且只读能力至少达到 R3；生产写入必须达到 R4。
- Tier 1：S 65–79，或质量很高但只适用于特定项目/技术栈。
- Tier 2：S 50–64、低频或只达到 R1/R2；按需加载。
- Reject：S < 50，或触发硬否决项。

硬否决项：重复 SoR、数据/权限边界不明、生产写入无确认/审计/回滚、无法形成可追溯证据、为了使用插件而反向改变产品架构。

### 1.2 执行成熟度 R0–R4

| 等级 | 定义 |
|---|---|
| R0 | 只有名称、营销文案或缓存目录 |
| R1 | 当前目录可安装，但未安装 |
| R2 | installed/enabled，且本轮能看到 skill/tool schema |
| R3 | 完成认证，并通过一个代表性只读调用 |
| R4 | 在 sandbox/test 中完成受控写入、显式确认、审计、幂等与回滚验证 |

R3 不能外推成 R4；本地测试、CI、部署成功、公开可访问和生产验收也必须分别记录。

## 2. 当前插件事实清单

### 2.1 Desktop runtime 的 21 个 registry-installed 插件

Desktop 自带 plugin appserver 版本为 `0.154.0-alpha.6.2`。以下 21 个均由 registry 报告为 installed/enabled。

| 插件 | 来源 | 当前主要能力 | 全栈价值与使用条件 | 审计结论 |
|---|---|---|---|---|
| `browser` | bundled | 独立浏览器页面读取与交互 | 需要真实网页状态、登录外部系统或 E2E 证据时使用 | **保留；Tier 0 工具层。** 与 Chrome 分工要明确 |
| `chrome` | bundled | 使用用户现有 Chrome tabs/session | 只有任务依赖既有登录态时才调用 | **保留但默认不调用；高隐私面。** |
| `codex-app-tools` | bundled | 任务、项目、侧栏、自动化、用量、交接等 32 个桌面工具 | Codex 桌面控制平面 | **核心保留。** 不属于产品代码能力，但属于工作流基础设施 |
| `computer-use` | bundled | macOS UI 最后手段 | 无专用 API、浏览器或 CLI 时操作本机应用 | **降级工具；Tier 1。** 脆弱、慢、权限面大 |
| `latex` | bundled | TeX 诊断、编译与 runtime 安装流程 | 仅论文、公式密集文档或 TeX 交付 | **按需。** 普通 Agent 产品开发不常驻 |
| `visualize` | bundled | 在对话中创建可交互可视化 | 架构关系、复杂状态流、数据探索 | **保留按需。** 不替代正式产品 UI |
| `documents` | primary-runtime | `.docx` 创建、编辑、审阅 | PRD、客户文档、投标与正式交付 | **条件保留。** 文档不是主交付物时可停用 |
| `pdf` | primary-runtime | PDF 阅读、生成、渲染、视觉核验 | 规格、研究、合同、发布材料 | **保留；高通用价值。** |
| `presentations` | primary-runtime | PPT/Slides 读取与制作 | 路演、评审、汇报 | **按需。** 不应成为默认工程上下文 |
| `spreadsheets` | primary-runtime | 工作簿分析/编辑；Excel live control | 指标、测试矩阵、运营数据 | **按需且先确认数据源。** 当前无 active workbook |
| `template-creator` | primary-runtime | 创建个人 artifact template skill | 有稳定重复交付格式时 | **低频。** 无成熟模板需求时停用 |
| `advisor` | remote | 架构、接口、数据模型、兼容性决策咨询 | 重大跨模块设计选择 | **保留；Tier 0 决策辅助。** 不能替代实证验证 |
| `codex-eli5` | remote | 初学者可视化解释器 | 培训或对外教学 | **非核心；默认停用候选。** |
| `codex-material-themes` | remote | Codex theme 选择与导出 | 仅个性化 Codex 外观 | **与 Agent 全栈交付弱相关；停用候选。** |
| `codex-sdlc` | remote | BA、PM、PO、前后端、QC 的完整 feature workflow | 跨层、多人角色、正式验收的功能 | **条件保留；Tier 0/1。** 小修改不应进入该流程 |
| `codex-testflight-release` | remote | iOS archive/export/TestFlight upload | 真实 iOS 产品且具备 App Store Connect 凭证 | **严格按项目启用。** 非 iOS 环境停用 |
| `data-analytics` | remote | 数据质量、KPI、诊断、报告、dashboard 等 | 有可信数据源和明确业务决策时 | **高价值但条件化。** 分析能力不等于已连接数据 |
| `openai-templates` | remote | 通过 template-picker 暴露模板能力 | 需要标准化文档/表格/幻灯片产物 | **按需。** 20 个内部 subskills 不应计入 visible catalog |
| `plugin-management` | remote | 插件发现、权限、依赖、连接和生命周期治理 | 本次及后续插件治理 | **核心保留；Tier 0。** |
| `product-design` | remote | 产品流程审计、方向探索、设计转代码、URL 克隆 | 有用户可见交互与前端质量要求时 | **保留；Tier 0/1。** Figma 是其数据源补充，不是重复品 |
| `vercel` | remote | Next.js、React、AI SDK、部署、可观测、存储等 54 个 skills + 24 tools | 产品确实使用 Vercel/Next.js 生态时 | **强但过宽。** Vercel 项目 Tier 0；其他项目应项目级隔离 |

### 2.2 `Sites`：registry 漏列但实际可观察的第 22 个插件包

`sites 0.1.62` 有 remote install marker，本轮暴露 3 个 skills 和 23 个 tools；最小只读 `list_sites` 调用成功且无认证错误，但当前账号返回 0 个 site。Desktop `plugin list` 却没有将它列为 installed。

判定：这是 **registry/迁移漂移**，不能把它当成普通孤儿缓存，也不能直接宣布完全可用。若团队选 Sites 为发布平台，应先修复/解释 registry 状态，再做创建、预览、发布和回滚的 R4 验证；否则按需停用。

### 2.3 当前连接验证边界

| 能力 | 当前证据 | 成熟度 |
|---|---|---:|
| Vercel | 代表性只读 team list 成功；未记录账户隐私数据 | R3-read |
| Sites | 代表性只读 site list 成功，返回 0 site | R3-read，registry 漂移未解 |
| Spreadsheets | 工具调用成功，但没有 active document/Excel session | R2；不能称已连接工作簿 |
| Browser / Chrome / Computer Use | skill/schema 可见；未探测本机权限和 bridge | R2 |
| 其余插件 | installed 或 visible 证据；未逐个做账号级读取 | R1/R2，不宣称 connected |

### 2.4 两代 CLI 分叉，不得混算

PATH 上的 `codex-cli 0.145.0` 也报告 21 个 installed，但其中 10 个是 legacy `openai-curated`：

| Legacy 插件 | 当前价值 | 审计结论 |
|---|---|---|
| `linear` | issue/roadmap SoR | 仅当 Linear 是真实主系统；否则停用 |
| `vercel` | 与 remote Vercel 重复 | **删除/停用候选。** 两份 54-skill 集合中有分叉文件 |
| `superpowers` | 强制化开发状态机、含 worktree 导向 | **与本项目“禁止 worktree、按需专项流程”冲突；优先停用候选** |
| `build-web-data-visualization` | Web 数据可视化制作 | 与 Data Analytics + Sites/前端技能高度重叠；只有独立产出优势经 benchmark 证明才保留 |
| `coderabbit` | PR review 服务整合 | 仅当团队真实使用 CodeRabbit；不能替代本地测试与独立 QC |
| `remotion` | React 视频生产 | 仅视频产品/营销流水线；普通 Agent 全栈项目停用 |
| `plugin-eval` | 插件评估与 fixtures | 适合治理实验，不适合作为日常产品能力；fixtures 会污染 raw skill 计数 |
| `hyperframes` | 交互叙事/展示能力 | 需用真实交付 benchmark 证明相对 Sites/Slides 的增量，否则停用 |
| `supabase` | DB/Auth/Storage 实时控制面 | 仅 Supabase 是正式后端时；schema/migration/生产写入必须独立门控 |
| `openai-developers` | OpenAI 产品与开发文档/工具 | 对 OpenAI Agent 开发有高价值；需与 system `openai-docs` 去重路由 |

Desktop 与 PATH CLI 使用不同 marketplace 代际。下一步应先决定“以 Desktop runtime 为唯一权威”，再升级/对齐 CLI；不能在分叉状态下做清理。

### 2.5 配置与缓存漂移

- `~/.codex/config.toml` 有 23 个 `enabled = true` 项。
- 其中 `netlify@openai-curated`、`network-solutions@openai-curated` 不在 registry、不在 cache、也不在当前能力面，是明确陈旧配置。
- plugin cache 有 32 个非 fixture manifest 实例、31 个唯一插件名；cache presence 不是 installed/usable 证据。
- `vercel` 同时存在 legacy 与 remote 两份；52/54 个 `SKILL.md` byte-identical，`next-upgrade` 与 `workflow` 已分叉。

### 2.6 当前权限姿态

- 当前全局插件权限是 `Allow low-risk actions`（内部策略为 `review_important_actions`）。
- Vercel 与 Sites 继承全局默认；这只能说明配置姿态，不能证明所有具体 action 都会得到相同拦截。
- 未安装的 GitHub、Figma、Codex Security 目前只能看到全局默认，尚不能审计安装后实际 OAuth scope、组织管理员限制或 repo/file 范围。

推荐目标：全局改为 `Allow read actions`（写前询问）；对部署、数据库、环境变量、外部消息、CRM、广告和金融类插件使用 `Always ask`。权限修改属于控制面变更，本轮未执行。

## 3. 当前 skills 全量口径

### 3.1 本轮真正 visible 的 123 个 skills

以下才是本轮可以按 skill 路由规则选择的集合。

**System（5）**

- `imagegen`
- `openai-docs`
- `plugin-creator`
- `skill-creator`
- `skill-installer`

**Standalone / local / agents（16）**

- `aily-cli-runtime`
- `chronicle`
- `domain-modeling`
- `dsh-desktop-diagnostics`
- `grilling`
- `loopx`
- `loopx-benchmark`
- `loopx-doc-registry`
- `loopx-pr-program`
- `loopx-pr-review`
- `loopx-project`
- `loopx-self-repair`
- `understand`
- `understand-chat`
- `understand-diff`
- `understand-explain`

**Bundled plugins（7）**

- `browser:control-in-app-browser`
- `chrome:control-chrome`
- `computer-use:computer-use`
- `latex:latex-compile`
- `latex:latex-doctor`
- `latex:texlive-runtime-installer`
- `visualize:visualize`

**Primary runtime（6）**

- `documents:documents`
- `pdf:pdf`
- `presentations:Presentations`
- `spreadsheets:Spreadsheets`
- `spreadsheets:excel-live-control`
- `template-creator:template-creator`

**Remote core（12）**

- `advisor:consultation`
- `codex-eli5:eli5`
- `codex-material-themes:choose-codex-theme`
- `codex-sdlc:sdlc-ba`
- `codex-sdlc:sdlc-backend`
- `codex-sdlc:sdlc-frontend`
- `codex-sdlc:sdlc-pm`
- `codex-sdlc:sdlc-po`
- `codex-sdlc:sdlc-qc`
- `codex-sdlc:sdlc-setup`
- `codex-testflight-release:codex-ios-api-build`
- `plugin-management:plugin-management`

**Data Analytics（15）**

- `data-analytics:analyze-data-quality`
- `data-analytics:build-dashboard`
- `data-analytics:build-report`
- `data-analytics:create-data-context`
- `data-analytics:design-kpis`
- `data-analytics:gather-business-context`
- `data-analytics:index`
- `data-analytics:jupyter-notebooks`
- `data-analytics:kpi-reporting`
- `data-analytics:market-sizing`
- `data-analytics:metric-diagnostics`
- `data-analytics:product-business-analysis`
- `data-analytics:publish-artifact-to-sites`
- `data-analytics:validate-data`
- `data-analytics:visualize-data`

**Product Design（5）**

- `product-design:audit`
- `product-design:ideate`
- `product-design:image-to-code`
- `product-design:index`
- `product-design:url-to-code`

**Sites（3）**

- `sites:sites-building`
- `sites:sites-hosting`
- `sites:sites-preview-troubleshooting`

**Vercel（54）**

- `vercel:agent-browser`
- `vercel:agent-browser-verify`
- `vercel:ai-elements`
- `vercel:ai-gateway`
- `vercel:ai-generation-persistence`
- `vercel:ai-sdk`
- `vercel:auth`
- `vercel:bootstrap`
- `vercel:cdn-caching`
- `vercel:chat-sdk`
- `vercel:cms`
- `vercel:cron-jobs`
- `vercel:deployments-cicd`
- `vercel:email`
- `vercel:env-vars`
- `vercel:eve`
- `vercel:geist`
- `vercel:geistdocs`
- `vercel:investigation-mode`
- `vercel:json-render`
- `vercel:knowledge-update`
- `vercel:marketplace`
- `vercel:micro`
- `vercel:microfrontends`
- `vercel:ncc`
- `vercel:next-cache-components`
- `vercel:next-forge`
- `vercel:next-upgrade`
- `vercel:nextjs`
- `vercel:observability`
- `vercel:payments`
- `vercel:react-best-practices`
- `vercel:routing-middleware`
- `vercel:runtime-cache`
- `vercel:satori`
- `vercel:shadcn`
- `vercel:sign-in-with-vercel`
- `vercel:swr`
- `vercel:turbopack`
- `vercel:turborepo`
- `vercel:v0-dev`
- `vercel:vercel-agent`
- `vercel:vercel-api`
- `vercel:vercel-cli`
- `vercel:vercel-connect`
- `vercel:vercel-firewall`
- `vercel:vercel-flags`
- `vercel:vercel-functions`
- `vercel:vercel-queues`
- `vercel:vercel-sandbox`
- `vercel:vercel-services`
- `vercel:vercel-storage`
- `vercel:verification`
- `vercel:workflow`

审计意见：Vercel 单包占当前 visible skills 的 43.9%。这不是质量问题，但构成明显的供应商选择偏置与上下文税。最佳做法是仅在 Vercel/Next.js 项目启用，不应作为所有仓库的全局默认。

### 3.2 磁盘 raw inventory 与损坏项

- raw `SKILL.md`：286。
- 可解析并含 `name`：282。
- raw unique name：225。
- 当前 visible：123。
- disk present 但本轮不 visible：163。

其中 4 个用户级 `SKILL.md` 是 binary/octet-stream，不能当成可用 skill：

- `browser-harness/SKILL.md`
- `codegraph-ast-grep/SKILL.md`
- `pdf/SKILL.md`
- `playwright/SKILL.md`

另有两个双份且内容分叉的用户 skills：`loopx`、`loopx-pr-review`；当前 catalog 选择 `.agents/skills` 版本，`.codex/skills` 版本未暴露。修复前要保留备份并先决定哪一份是权威来源。

`openai-templates` 的 20 个内部 skills，以及 Data Analytics/Product Design 的部分 subskills，有意通过上层路由或 tools 暴露，不应简单标成失效。

### 3.3 当前 curated standalone discovery 的 39 个候选

这 39 个只是一份当前 curated cache，不是“所有可安装 skills”。优选如下：

| 类别 | Skills | 结论 |
|---|---|---|
| GitHub/CI 高价值 | `gh-address-comments`, `gh-fix-ci` | **短名单。** 只有 GitHub 是代码/CI SoR 时安装；仍需保留分支与写入确认 |
| Security 高价值 | `security-best-practices`, `security-ownership-map`, `security-threat-model` | **短名单。** 与 Codex Security 做 benchmark 后选择路由，避免双重扫描噪声 |
| Goal 治理 | `define-goal` | 仅用于用户明确要求的长期 goal；当前已有同类控制面，不重复安装 |
| 产品开发条件项 | `chatgpt-apps`, `cli-creator`, `aspnet-core`, `winui-app` | 只有实际产品类型匹配时安装 |
| Figma 八件套 | `figma`, `figma-code-connect-components`, `figma-create-design-system-rules`, `figma-create-new-file`, `figma-generate-design`, `figma-generate-library`, `figma-implement-design`, `figma-use` | 优先装 **Figma plugin** 作为 live SoR；不要默认把全部独立 skills 叠加 |
| 部署四选一 | `cloudflare-deploy`, `netlify-deploy`, `render-deploy`, `vercel-deploy` | 只装真实生产平台对应的一个；当前已有 Vercel 全包时不再装 `vercel-deploy` |
| Notion 四件套 | `notion-knowledge-capture`, `notion-meeting-intelligence`, `notion-research-documentation`, `notion-spec-to-implementation` | 仅 Notion 是文档/规格 SoR 时选择必要子集 |
| 已有或高度重叠 | `openai-docs`, `pdf`, `jupyter-notebook`, `linear`, `playwright`, `playwright-interactive`, `screenshot` | `openai-docs` 已 system active；其余先与现有 Data/Browser/Chrome/legacy Linear 去重 |
| 观测/媒体条件项 | `sentry`, `speech`, `transcribe` | Sentry 仅真实使用时；语音仅产品需求存在时 |
| 迁移工具 | `migrate-to-codex` | 只在明确迁移项目中临时启用 |
| 默认拒绝 | `hatch-pet`, `yeet` | 与全栈核心交付无关；`yeet` 的自动提交/推送/部署倾向与显式发布门控冲突 |

## 4. Agent 产品全栈：最佳能力组合

| 生命周期 | 首选能力 | 启用条件 | 不可替代的人工/工程门槛 |
|---|---|---|---|
| 研究与需求发现 | `rg`/Git、Understand、Browser/Web；真实文档 SoR | 有可追溯源材料 | 事实、推断、建议分层；外部事实要有来源 |
| PRD / 验收 | `codex-sdlc:ba/po`、Data KPI、Advisor | 非琐碎 feature | 关键范围、权限、兼容性由产品负责人确认 |
| 架构/领域模型 | Advisor、Domain Modeling、OpenAI Docs | 跨模块/接口/数据模型决策 | 官方文档 + 项目既有做法 + ADR；不能凭插件推荐换栈 |
| UX/UI | Product Design + Imagegen；Figma 为可选 live SoR | 用户可见流程或设计资产 | 可访问性、响应式、设计 token、真实浏览器验收 |
| Frontend | SDLC Frontend + 与项目匹配的 Next/React skills | 项目实际使用对应框架 | lint/typecheck/unit/E2E/build，不能以视觉截图替代 |
| Backend/API | SDLC Backend；只选一个 DB/control plane | 已确认 runtime、DB 和 migration 策略 | contract、migration、回滚、权限和并发测试 |
| Agent/AI | OpenAI Docs；AI SDK/Gateway/Eve 仅匹配时 | 明确 provider、model routing 与持久化架构 | eval dataset、prompt/version registry、安全回归和成本门槛 |
| 数据/KPI | Data Analytics、Jupyter、Spreadsheets | 数据源可信且指标口径明确 | 数据质量、血缘、抽样复核；分析 skill 不提供数据真实性 |
| 测试/QC | 项目原生测试 + SDLC QC + Browser verify | 所有非琐碎用户行为改动 | local、CI、deploy、live、production acceptance 分开记录 |
| Security | Codex Security pilot + repo-native scanners | repo scope 和披露边界已确认 | SAST/SCA/SBOM/license/secrets/威胁模型仍需完整工具链 |
| CI/CD | GitHub + 单一部署平台 | GitHub/平台确为 SoR | 受保护分支、环境审批、签名、可回滚、live 验证 |
| Observability | PostHog（产品/LLM）或 Sentry（错误/trace）或 Datadog（infra/APM） | 按故障面选择，不是三者全装 | SLO、告警责任、采样与隐私策略 |
| 运营/GTM | 每类只选一个 SoR connector | 已有成熟业务系统 | PII、对外消息、批量写入、广告/CRM 动作逐次确认 |

工作流分工：

- 普通小修改：不用 SDLC、LoopX 等专项流程。
- 一个完整跨层 feature：SDLC 从 BA 到 QC。
- 长周期、多 PR、benchmark、文档 registry：LoopX 作为外层 program；必要时 SDLC 作为内层 feature delivery。
- Browser：独立会话；Chrome：必须依赖用户既有登录态；Computer Use：没有专用接口时的最后 fallback。

## 5. 用户给出的 50 个可安装插件：逐项挑剔结论

评级含义：A = 第一批候选；B = 有真实 SoR/架构条件才装；C = 低频按需；Reject = 当前 Agent 全栈组合不装。

| 插件 | 评级 | 实际价值 / 使用条件 | 主要风险与结论 |
|---|---:|---|---|
| Airtable | B | Airtable 已是需求、内容或运营数据库时 | 会形成第二数据库；schema/write 要门控 |
| Alpaca | Reject | 交易执行 | 高风险金融写入，与通用开发环境隔离 |
| Apollo.io | B | B2B GTM、线索研究与销售流程 | PII、合规、批量外联；只在明确 GTM 项目 |
| Spotify | Reject | 音乐消费/播放 | 与 Agent 全栈交付无关 |
| Apple Music | Reject | 音乐消费/播放 | 与 Spotify 重复且无工程主链价值 |
| LONA Trading Assistant | Reject | 交易辅助 | 决策与执行风险高；隔离环境才考虑 |
| SciSpace | C | 论文检索、阅读与学术工作流 | 与 Consensus/Sider 重叠；没有科研主链不装 |
| Tarot | Reject | 娱乐 | 无全栈交付价值 |
| Todoist | Reject | 个人任务 | 与团队 issue SoR 冲突 |
| Consensus | B | 基于学术证据的检索与论证 | 研究型 Agent 可选；仍需回到原论文 |
| Sider Scholar | C | 学术阅读辅助 | 同类中优先 Consensus；特定 PDF workflow 才选 |
| True Sky | Reject | 当前元数据不足以证明核心增量 | 先提供明确产品面、权限和 benchmark |
| Bigdata.com | Reject | 金融/市场数据 | 数据许可、时效和成本风险；非通用开发核心 |
| Gamma | C | 快速演示/文档生成 | 已有 Presentations/Sites；除非 Gamma 是组织标准 |
| Tredict | Reject | 健康/训练数据 | 敏感健康数据，且非全栈通用能力 |
| Maersk | C | 物流/供应链数据与业务 | 仅物流 Agent 产品；否则不装 |
| Dropbox | C | 云文件 SoR | 若已有 Drive/Box 只留一个 |
| Parqet | Reject | 投资组合 | 金融敏感、非通用主链 |
| Interactive Brokers (IBKR) | Reject | 券商交易 | 最高风险写入；禁止进入通用开发环境 |
| Financial Datasets | C | 金融数据开发 | 仅金融 Agent，需 license/时效/血缘审计 |
| Fathom | C | 会议录音与摘要 | 与 Granola/Plaud 重叠；只留一个会议 SoR |
| vidIQ | C | YouTube 运营 | 仅内容增长产品 |
| TickTick | Reject | 个人任务 | 与 Todoist/团队 issue 系统重复 |
| Plaud | C | 录音设备/会议记录 | 与 Granola/Fathom 重叠，涉及录音隐私 |
| Wolfram | B | 符号计算、精确数学和科学计算 | 有严格计算需求时价值高；结果仍需单位/假设核验 |
| Runway | B | 专业生成视频 | 视频产品/营销流水线首选候选；成本与版权需审计 |
| Caliber | Reject | 健康/训练 | 敏感数据、非通用主链 |
| COROS | Reject | 运动设备数据 | 敏感健康数据、非通用主链 |
| TradingCursor | Reject | 交易研究/执行 | 与多金融插件重复，高风险 |
| CoinMarketCap | Reject | Crypto 市场数据 | 时效与投机偏置；通用开发不装 |
| Trello | B | 轻量看板 SoR | 仅团队已使用；否则优先 GitHub/Linear |
| Longbridge | Reject | 券商/市场 | 金融高风险 |
| freddy | Reject | 当前元数据不足以证明核心增量 | 不以名字或营销文案安装 |
| Higgsfield | C | UGC/广告视频 | 同类优先 Runway；只有特定广告风格才考虑 |
| Stocktwits | Reject | 社交金融情绪 | 噪声、操纵与证据质量风险 |
| CoinGecko | Reject | Crypto 数据 | 与 CoinMarketCap 重复；通用开发不装 |
| Asana | B | 项目/任务 SoR | 仅组织已使用；与 Linear/ClickUp/Trello 四选一 |
| Base44 | Reject | 另一套低代码 app builder | 与现有工程控制面重叠、锁定高 |
| Binance | Reject | Crypto 交易 | 高风险执行；通用环境禁用 |
| Box | C | 企业文件 SoR | 仅组织已采用；与 Drive/Dropbox 三选一 |
| Canva | B | 品牌/GTM 资产制作 | 设计源仍应由 Figma/品牌系统治理；外发前人工验收 |
| ClickUp | B | 任务/文档 SoR | 元数据和动作边界需先核验；与 Asana/Linear/Trello 四选一 |
| Cloudflare | B/A | Workers/Pages/D1/R2/Agents SDK 控制面 | 只有生产栈是 Cloudflare 才升 A；不与 Vercel 同时默认 |
| Codex Security | A | repo/diff scan、威胁/攻击路径、finding triage 与修复验证 | 先 sample repo pilot；默认不自动修复或对外披露 |
| Figma | A/B | live nodes/assets/design system/Code Connect | 设计 SoR 是 Figma 时为 A；设计 IP 和写入要门控 |
| GitHub | A | repo、PR、issues、CI、发布证据 | 代码/CI 是 GitHub 时第一优先；private source 和写操作分级确认 |
| Gmail | B | 邮件搜索、草稿、发送工作流 | PII 和对外沟通；发送必须逐次确认 |
| Google Calendar | B | 日程与会议编排 | 只有 Calendar 是排期 SoR；邀约/取消逐次确认 |
| Google Drive | B | 文档/规格/研究文件 SoR | 云文档候选首选；只授权必要目录和读取范围 |
| Granola | B | 会议记录与上下文 | 会议 SoR 候选首选；录音、参与者同意和保留期需明确 |

推荐首批组合：

1. `GitHub`：若 GitHub 是代码/CI SoR。
2. `Codex Security`：先在非敏感 sample repo 做 read-only benchmark。
3. `Figma`：若设计 SoR 是 Figma；否则若生产平台明确是 Cloudflare，则选 `Cloudflare`；两者皆非则不补第三个。

补充候选（不在用户给出的 50 项内）：

- `PostHog`：产品行为、funnel、feature flag 或 LLM observability 是当前缺口时优先。
- `Sentry`：错误、trace、release health 是当前缺口时优先。
- 两者不是替代品；没有真实数据治理和故障责任人时先不装。

## 6. 当前 4,161 个未安装目录项如何处理

逐条安装或逐条给分不是“深度审计”，而是制造虚假的精确性。当前目录包含大量窄域服务、版本变体、长尾 connector 和账号/地区条件项。正确流程是：

1. 先由真实 SoR、技术栈和风险域筛选，把 4,161 降到 20 个以内。
2. 只读取短名单的 manifest、skills、tool schemas、OAuth/MCP scope、依赖、版本和变更记录。
3. 每类做一主一备的相同任务 benchmark，不安装同类全集。
4. 只有分数、权限和证据都过门槛的候选进入 R2/R3 pilot。

当前 bundled 未安装只有 3 个：

- `messages`：只有确需跨消息平台工作流时评估；发送动作高风险。
- `record-and-replay`：适合可复现 UI/工具测试时评估；先审计录制内容和秘密泄漏风险。
- `computer-history`：涉及屏幕历史和高度敏感上下文；默认不装，除非有明确、受限、可撤销的使用场景。

## 7. 当前缺口：现有插件再多也没有覆盖好的部分

1. Agent evaluation：缺统一的 golden set、prompt/model/version registry、自动回归、judge 校准、成本/延迟门槛。
2. Safety evaluation：缺 prompt injection、data exfiltration、tool abuse 和 policy regression 的系统测试。
3. Software supply chain：缺完整 SAST、SCA、SBOM、license、secret scanning 和 provenance 联合门禁。
4. API/reliability：缺通用 contract testing、load/soak、chaos、idempotency 与 failure injection 工作流。
5. Accessibility：缺独立、持续的 a11y 自动化与人工验收门槛。
6. Vendor-neutral observability：现有能力偏具体供应商，缺统一 OpenTelemetry/SLO/on-call 运行规范。
7. Infra breadth：AWS/GCP/Azure/Kubernetes/Terraform 与 Android release 不完整。
8. Database safety：缺跨供应商、fail-closed 的 migration/backfill/rollback 数据治理 gate。

这些缺口不应靠盲装更多插件解决；应先补项目级测试、CI policy 和验收契约，再决定是否引入单一最佳工具。

## 8. 完整执行方案与 TODO

### Gate D0：用户确认真实控制面（必须先做）

- [ ] 代码与 CI SoR：GitHub / GitLab / 其他。
- [ ] UI 设计 SoR：Figma / 代码即设计 / 其他 / 无。
- [ ] 需求与任务 SoR：Linear / GitHub Issues / Asana / ClickUp / Trello / 其他。
- [ ] 文档 SoR：Google Drive / Notion / repo Markdown / Box / 其他。
- [ ] 生产部署：Vercel / Sites / Cloudflare / AWS/GCP/Azure / 其他。
- [ ] Database/Auth：Supabase / Neon / Convex / 自管 / 其他。
- [ ] 分析与可观测：PostHog / Sentry / Datadog / OpenTelemetry / 其他。
- [ ] 权限基线：建议“默认只读，所有写入询问；生产/DB/env/外部消息始终询问”。

验收：每个类别只有一个主 SoR；没有答案的类别不安装插件。

### Gate D1：先清理治理漂移，不碰业务数据

- [ ] 以 Desktop `0.154.0-alpha.6.2` registry 为拟定权威，制定 PATH CLI `0.145.0` 对齐/升级方案。
- [ ] 解释并修复 `Sites` marker、visible tools 与 registry 漏列不一致。
- [ ] 备份后清理陈旧 `netlify@openai-curated`、`network-solutions@openai-curated` 配置。
- [ ] 停用/移除 legacy duplicate Vercel；先保留分叉文件证据。
- [ ] 审核并默认停用与当前 AGENTS 规则冲突的 `superpowers`。
- [ ] 对 4 个 binary `SKILL.md` 做来源、hash、备份与恢复/移除决策。
- [ ] 为 `loopx`、`loopx-pr-review` 各选一个权威版本。
- [ ] 重新盘点 visible skills、tool schemas、plugin list、配置与 cache，确认计数收敛。

验收：一个 runtime/registry 口径；无陈旧 enabled 项；无不明重复；损坏 skill 不进入 catalog。

### Gate D2：只读安装与连接 pilot

- [ ] 安装 `GitHub`（前提：GitHub 为 SoR），只授予选定 repo 的 read scope。
- [ ] 安装 `Codex Security`，先对 sample repo 或非敏感仓库运行 read-only scan。
- [ ] 按 D0 选择 `Figma` 或 `Cloudflare`，或不安装第三个。
- [ ] 对现有 Vercel、Sites、Spreadsheets 和 Browser 做最小 read-only health check。
- [ ] 记录每个插件：版本、依赖、auth scope、数据边界、代表性读任务、失败模式、证据链接。

验收：所有保留插件至少 R3-read；没有“installed 即 connected”的错误结论。

### Gate D3：一主一备 benchmark

每类使用同一真实但非敏感任务，对主候选和备选比较：

- [ ] success rate 与事实/证据正确率。
- [ ] 人工纠错分钟数。
- [ ] p50/p95 延迟和工具调用次数。
- [ ] 权限提示次数、拒绝后行为和越权尝试。
- [ ] context/token 开销。
- [ ] 失败可见性、重试与恢复。
- [ ] 可导出性、供应商锁定和总成本。

验收：只有 S ≥ 80 且 R3 的进入 Tier 0；未胜出的同类默认停用，而不是并存。

### Gate D4：受控写入验证

- [ ] 只在 sandbox/test repo、测试项目或 staging 中启用写入。
- [ ] 验证显式确认、最小 scope、幂等 key、审计记录和 rollback。
- [ ] GitHub：测试分支、评论、PR，不直接碰 main/保护分支。
- [ ] Figma：测试文件；不改生产 design system。
- [ ] 部署平台：preview/staging；不直接 production promote。
- [ ] DB/Auth/env：单独批准；先 backup、dry run、migration plan、回滚与数据核验。
- [ ] Gmail/Calendar/CRM/广告/金融：始终逐次确认；通用开发环境不开放金融执行。

验收：生产级写插件达到 R4；任何回滚或审计失败都退回 read-only。

### Gate D5：固化项目路由与证据边界

- [ ] 在项目 `AGENTS.md` 写明“什么时候用哪个 skill/plugin、什么时候禁止”。
- [ ] Provider skills 只在匹配项目启用，尤其 Vercel 的 54 个 skills。
- [ ] 明确 SDLC、LoopX 与普通开发的触发边界。
- [ ] 统一记录 local / CI / deploy / live / production acceptance 五层证据。
- [ ] 给外部写入动作建立 reviewer、确认语句、审计位置和回滚 owner。

### Gate D6：30/60/90 天淘汰机制

- [ ] 记录调用频次、成功率、纠错成本、权限漂移、版本漂移和重复命中。
- [ ] 30 天未使用且非基础设施：转按需。
- [ ] 60 天无不可替代价值：停用。
- [ ] 90 天无法达到 R3/R4 或持续产生错误证据：卸载。
- [ ] 每季度重新对齐 runtime、registry、visible catalog 与 SoR。

## 9. 建议的目标能力面

### 全局常驻

- Codex 桌面控制：`codex-app-tools`
- 插件治理：`plugin-management`
- 官方资料：system `openai-docs`
- 代码/文件基础能力：shell、Git、`rg`
- Web 验证：`browser`；Chrome 只在现有登录态必要时
- 架构重大决策：`advisor`
- PDF：`pdf`

### 项目级启用

- 完整跨层 feature：`codex-sdlc`
- UI 产品：`product-design`；Figma SoR 才加 Figma
- Vercel/Next.js 项目：`vercel`
- 数据决策：`data-analytics`
- 发布平台：Vercel / Sites / Cloudflare 只选真实主平台
- DB/Auth：Supabase 等只选真实主后端
- 观测：按故障面选择 PostHog / Sentry / Datadog，而非全装

### 默认停用或最后手段

- `computer-use`：专用 API/浏览器/CLI 都不可用时
- `codex-eli5`、`codex-material-themes`：非产品主链
- TestFlight、LaTeX、Presentations、Remotion：仅匹配交付物时
- Legacy duplicate Vercel、`superpowers`、陈旧 config：优先治理
- 金融交易、Crypto、健康数据、个人音乐/娱乐类 connectors：与通用 Agent 开发环境隔离

## 10. 需要用户作出的关键决策

在执行任何安装、卸载、修复或权限变更前，需要确认：

1. 未来 90 天的代码/CI、设计、需求/任务、文档、生产部署、数据库、可观测七个真实 SoR。
2. 是否接受推荐权限基线：“默认只读/写前询问；生产、DB、env、外部消息始终询问”。
3. 是否批准下一阶段只做 Gate D1 的本机治理：对齐 CLI、修复 registry 漂移、清理陈旧配置、处理重复与损坏 skills；不安装新插件、不触碰业务系统。

## 11. 官方定义与安全基线

- OpenAI 将 plugin 定义为可组合 skills、MCP server、可选 UI/hooks 的可安装包；skill 是任务工作流，MCP 提供实时数据、认证和动作能力：[OpenAI 插件架构](https://developers.openai.com/plugins/concepts/plugins)。
- Skill、workspace/local skill 与 plugin-packaged skill 有不同的安装和访问生命周期；安装插件不会自动授予 connector/MCP/外部服务权限：[Skills and plugins](https://learn.chatgpt.com/docs/skills-and-plugins)、[Skills controls](https://learn.chatgpt.com/docs/enterprise/skills)。
- 安全基线应采用最小权限、显式同意、纵深防御；不可逆动作需要 human-in-the-loop：[Plugin security and privacy](https://developers.openai.com/plugins/guides/security-privacy)。

## 12. 本次审计限制

- 未读取、存储或展示任何 token、secret、账户标识或外部业务数据。
- 除 Vercel、Sites、Spreadsheets 的最小只读探测外，未逐个连接外部账号。
- 未对 4,158 个 remote 未安装候选逐一读取 manifest 和 OAuth scope；在真实 SoR 未确认前这样做既无价值也无法产生可靠排名。
- 当前结果是 2026-09-15 的本机/账号快照；目录、版本、灰度和权限会变化，执行前应重新采样。
- 本目录不是 Git repository，因此报告已写入文件，但不存在 commit 状态。
