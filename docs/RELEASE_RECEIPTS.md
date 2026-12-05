# 发布收据

按 `atlas/PLAN.md` 的收据格式记录 monorepo 级发布。各子项目自身收据在各自 `PLAN.md` / `PROVENANCE.md`。

## 整合首发（2026-12-05）

- 仓库：https://github.com/zjgulai/agent-opc（public，main）
- 内容提交：`931f0f35c42ff4d495c2ce66cfbd288831ea0285`（ci: enable Pages on first deploy for fresh repositories）
- Pages workflow：[`47501175438`](https://github.com/zjgulai/agent-opc/actions/runs/47501175438)，结论 `success`（第 2 次执行；第 1 次失败于 Pages 站点创建，见下方事故记录）
- Pages deployment：`8306726934`，状态 `success`，2026-12-05T08:52:09Z
- 公网入口：https://zjgulai.github.io/agent-opc/
- 安全门：`verify-public-safety.mjs` 于 CI 内通过（85 tracked files，0 阻断）
- 公网 `/`：3,185,750 bytes；SHA-256 `13d39658e06a11ebe33f203bf1d0f9dc908b9eface7e2e9fcc84d4a1817e589e`，与本地 `atlas/public/index.html` 逐字节一致（同时等于 atlas Phase 12 发布收据 SHA）
- 公网 `/intelligence/`：19,697,532 bytes；SHA-256 `5d6348da78e18e9c62295eecf84dee1b14ffd2a654336ff5c1f6f7da625e833a`，与本地 `intelligence/Codex-Plugin-Intelligence-4184.html` 逐字节一致（同时等于 PROVENANCE 记录 SHA）
- 公网 `/intelligence/integrity.json`：200，399 bytes
- handbook：不在 Pages 上，阅读入口为 GitHub 仓内 `handbook/`（23 books + 17 cards，Apache-2.0）

### 事故记录

- 首次 workflow 执行失败于 `configure-pages` 创建站点：新仓库 Pages 站点不存在，workflow 内 GITHUB_TOKEN 无权创建（"Resource not accessible by integration"）。修复：以属者身份 `POST /repos/zjgulai/agent-opc/pages`（build_type=workflow）启用站点后重跑同一 run，成功。此后新 commit 触发的部署不再经过该路径。
