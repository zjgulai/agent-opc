# 仓库修改指引（Agent 导航）

本文件是全仓入口规则。修改任何目录前，先读本文件，再进入对应子目录的规则。

## 阅读顺序

1. 本文件（全仓硬边界）。
2. 按任务目录进入：
   - `atlas/`：先读 `atlas/AGENTS.md`，涉及界面再读 `atlas/design-qa.md`，涉及工作流术语先读 `atlas/CONTEXT.md`。
   - `handbook/`：先读 `handbook/README.md` 与 `handbook/PLAN.md`；改动出卡口径先读 `handbook/books/元层-蒸馏方法.md`。
   - `intelligence/`：只有成品 HTML 与 PROVENANCE，无源码可改；数据问题回到本地源项目处理。
   - `research/`：改抓取或同步脚本前读 `research/build-plugin-research.mjs` 头部注释。
3. 顶层文档：`README.md`（结构）、`GOVERNANCE.md`（私密、许可、发布）。

## 全仓硬边界

- **私密内容永不入库**。硬挡清单见 `GOVERNANCE.md` §2 与根 `.gitignore`；`handbook/books/` 下的凭据清单与安全漏洞细节两份文件禁止提交。
- **intelligence/ 只允许白名单成品**（当前：离线导出 HTML + `PROVENANCE.md`）。源码、`protected-runtime.json`、`dist/` 一律不进仓。
- **证据状态不得互相升级**：`已安装`、`已认证`、`调用通过`、`生产可用` 是不同状态；`source-confirmed → static-reviewed → controlled-smoke → task-benchmarked` 逐级晋级。校准、单 fixture、一次成功输出不能升级为实测结论。
- **不改历史与收据**：`atlas/` 内的发布收据引用原始 commit SHA，这些 SHA 必须保持可解析；禁止对 `main` 做 force-push 或历史改写。

## 验证门（改动后必须重跑的清单）

| 改动 | 门 |
|---|---|
| `atlas/` 数据或站点 | `node atlas/scripts/build-site.mjs …` → `node atlas/scripts/verify-artifact.mjs atlas/public/index.html atlas/data/build-manifest.json` → ELI5 checker → 浏览器桌面/窄屏 |
| `handbook/` 内容 | `python3 -I handbook/scripts/verify_handbook.py` → `python3 -I handbook/scripts/prepublish_scan.py` |
| `intelligence/` | 导出 HTML 的 SHA-256 与 `intelligence/PROVENANCE.md` 记录一致 |
| 任何提交前 | `node scripts/verify-public-safety.mjs`（Phase 5 建成后为强制门） |
| 发布前 | `node scripts/assemble-pages.mjs` 本地通过，三入口可达 |

标注 `Phase N 建成后` 的项在对应 Phase 落地前不阻塞，落地后为强制门。

## 已知限制

- `git log --follow` 不能跨 subtree 合并提交；Atlas 文件历史查询用 `git log 0ae03c2 -- <原路径>` 与 `git log -- atlas/<路径>` 两侧进行。
- Pages 不渲染 Markdown；`handbook/` 的阅读入口是 GitHub 仓内渲染，不在 Pages 上。
