# Agent OPC

**开发节点该用什么工具（Atlas） · 这批工具整体长什么样（Intelligence） · 怎么把它们用对（handbook）**——三样东西放在一个仓库里，全部不依赖后端，可以离线打开。

来源是两条研究线：对 4,184 个 Codex 插件与 96 条 Agent 能力的研究快照（Atlas 与 Intelligence），以及从 5 个月真实 coding 会话蒸馏出的工作方法（handbook）。

![Atlas 全栈工作台地图：按开发阶段选节点，查看插件与 Agent 能力候选](docs/assets/atlas-home.png)

![Codex Plugin Intelligence：4,184 个插件的全局分布与证据边界](docs/assets/intelligence-dashboard.png)

## 30 秒快速开始

| 我想… | 去哪 |
|---|---|
| 查某个开发节点该用什么 | 打开 [Atlas](https://zjgulai.github.io/agent-opc/)，选阶段 → 选节点 → 切换「Codex 插件 / Agent 能力」 |
| 横向扫一遍 4,184 个插件的分布与声量 | 打开 [Intelligence 仪表盘](https://zjgulai.github.io/agent-opc/intelligence/) |
| 查一类工作处境的成熟处置方式（只读审计、断点恢复、收尾交接、对抗性审查…） | 从 [handbook 速查单页](handbook/books/速查单页.md)开始，三张 Mermaid 决策图会指到对应经验卡 |

Atlas 与 Intelligence 看的是同一批研究快照的不同侧面：前者回答「某个节点该用什么」，后者回答「这几千个插件的分布与声量长什么样」。handbook 与两者无数据依赖，是独立的工作方法层。

## 仓库里有什么

| 目录 | 是什么 | 打开方式 |
|---|---|---|
| `atlas/` | **Agent OPC Atlas**。4,184 个 Codex 插件与 96 条 Agent 能力映射到 M00–M13 共 14 个全栈开发节点，单文件离线站点 | https://zjgulai.github.io/agent-opc/ |
| `intelligence/` | **Codex Plugin Intelligence**。同一批研究快照的仪表盘成品，单文件离线 HTML | https://zjgulai.github.io/agent-opc/intelligence/ |
| `handbook/` | **经验蒸馏手册**。从 5 个月 coding 会话蒸馏出的 17 张经验卡 + 23 本手册（Apache-2.0） | 在本仓库内阅读，入口见[快速开始](#30-秒快速开始) |

辅助目录：`research/` 是 Atlas 的冻结数据输入与生成脚本（16.8M 研究快照）；`docs/` 是整合方案、发布收据和两份顶层审计文档。

## 使用场景

**1. 我在某个开发节点，想知道该用什么。**
打开 Atlas 首页的「全栈工作台地图」，选阶段（五个阶段），选节点（M00–M13），再在「Codex 插件 / Agent 能力」之间切换。插件侧给 Top 3 候选；Agent 侧按主执行、Review、可视化、总结交接四个角色组成一组工作包。不想翻全部数据时，这一屏就够了。

**2. 我看中某个插件或能力，想知道它到底能不能用。**
每条记录固定回答三件事：它能帮你做什么、用之前要准备什么、怎么确认它真的能用。完整目录、原始分数和审计证据在第二层，点开详情可以看到它绑定到的仓库、HEAD 和 Skill blob。

**3. 我想横向比较这 4,184 个插件。**
用 Intelligence 仪表盘，看分类、声量代理和质量分布。它适合「扫一眼全局」，不适合替代逐条验证。

**4. 我遇到一类工作处境，想知道成熟的处置方式。**
比如要做只读审计、项目要从断点恢复、收尾要交接、要对抗性审查自己的产出。翻 [handbook 速查单页](handbook/books/速查单页.md)（三张 Mermaid 决策图，日常入口），它会指到对应的经验卡。17 张卡按问题类（9）、技法（2）、纪律（6）分类。

**5. 我想把这套方法沉淀下来给团队或自己复用。**
读 [元层-蒸馏方法](handbook/books/元层-蒸馏方法.md)，它讲的是怎么从真实会话里产出经验，是最可迁移的一本。[00-总索引](handbook/books/00-总索引.md) 是完整索引。

**6. 我要在内网或离线环境用。**
Atlas 和 Intelligence 都是单文件 HTML，不加载外部脚本、字体和数据，下载后双击即可打开。Atlas 用浏览器原生 `DecompressionStream` 解压内嵌数据，需要较新的浏览器，旧浏览器会给出明确报错而不是静默白屏。

## 证据边界

这套东西刻意保守，以下几点请照原样理解：

- 节点映射是研究推断，不是插件作者或上游仓库的官方定位。插件只能为决策门提供证据，不能替人通过决策门。
- 七种状态不得互相升级：README 声明、存在 `SKILL.md`、静态结构检查、安装成功、任务实测、生产可用，加上已安装、已认证、调用通过，各自独立。
- 能力收录可以早于验证晋级。当前 `runtimeVerified = 0`、`taskBenchmarked = 0`，96 条能力是候选库，不是 96 条已验证 Skill。149 是节点工作位分配数（96 条能力分配到 14 个节点 × 四个角色的位置数），不是安装量。
- 第一版 benchmark 评分器判定为 `failed-needs-v2`（语言敏感、方差高、天花板效应），16 次 A/B 校准完成但 0 条晋级。页面会显示这次失败，而不是拿不可靠的差值做排行。

写入规矩见 [GOVERNANCE.md](GOVERNANCE.md)，Agent 修改指引见 [AGENTS.md](AGENTS.md)。

## 维护

### Atlas

```bash
# 校验现有产物，不需要任何外部输入
node atlas/scripts/verify-artifact.mjs atlas/public/index.html atlas/data/build-manifest.json

# 重新生成站点（需要冻结的快照与 catalog 输入）
node atlas/scripts/build-site.mjs --help
```

已知缺口：完整重建还需要 `remote-plugin-catalog.json`（构建清单记录其 SHA 为 `e40780b2…`），该文件目前不在本机也不在仓库内，因此重建链暂时跑不通。上面第一条校验命令不依赖它，可以正常执行，输出 `ok: true` 并给出插件、Skill、项目、能力和节点数量。

### Intelligence

仓库里只有成品（`intelligence/Codex-Plugin-Intelligence-4184.html`，19,697,532 bytes），不含生成它的源码，见 `intelligence/PROVENANCE.md`。

### handbook

```bash
python3 -I handbook/scripts/verify_handbook.py    # 17 张卡 + 23 本手册结构自检
python3 -I handbook/scripts/prepublish_scan.py    # 发布前敏感内容扫描
```

### 仓库级检查与发布

```bash
node scripts/verify-public-safety.mjs   # 私密内容门，必须通过
node scripts/assemble-pages.mjs         # 组装 Pages 发布目录并输出 SHA 清单
```

push `main` 后 GitHub Actions 会依次跑这两步再部署。安全门不通过就不发布。

## 许可

- `handbook/`：Apache-2.0，见 `handbook/LICENSE`。
- `atlas/`：不替外部插件说明、上游 Skill 仓库或第三方数据声明新许可，边界见 `atlas/README.md`。
- `intelligence/`：只分发成品供浏览。生成它的运行时许可未确认，仓库不含也不暗示源码的再分发授权。
- 仓库层尚未添加 LICENSE。

## 状态

- 2026-12-05：三个子项目整合完成并发布。Atlas 以 `git subtree` 迁入，原始 19 个 commit 与全部发布收据 SHA 在新仓库内均可解析；公网首页与 `/intelligence/` 的字节已与本地逐字节核对一致，收据见 [docs/RELEASE_RECEIPTS.md](docs/RELEASE_RECEIPTS.md)。
- 各子项目自身状态见 `atlas/PLAN.md` 与 `handbook/README.md`。
