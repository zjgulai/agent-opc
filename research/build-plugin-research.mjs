#!/usr/bin/env node

import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, ...rest] = arg.replace(/^--/, "").split("=");
  return [key, rest.length ? rest.join("=") : true];
}));

const root = args.root || "/Users/lute/project/codex-research";
const inventoryPath = args.inventory || join(root, "CODEX_PLUGIN_PAGE_MECE_INVENTORY_2026-09-16.md");
const catalogPath = args.catalog || "/Users/lute/.codex/cache/remote_plugin_catalog/3d9b51a3a6df7de6.json";
const trancoPath = args.tranco || "/tmp/codex-plugin-research.PSYR5t/tranco.zip";
const githubPath = args.github || join(root, "research/github-signals.json");
const outputPath = args.output || join(root, "research/plugin-research-snapshot.json");
const auditPath = args.audit || join(root, "research/plugin-research-audit.json");
const snapshotAt = "2026-09-16T01:29:11+08:00";
const researchAt = new Date().toISOString();

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const round = (value, digits = 0) => Number(value.toFixed(digits));
const mean = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
const hash = (value) => createHash("sha256").update(value).digest("hex");

function parseInventory(markdown) {
  const rows = [];
  let inDetail = false;
  let category = null;
  let state = null;
  for (const line of markdown.split(/\r?\n/)) {
    if (line === "## 5. 全量明细") {
      inDetail = true;
      continue;
    }
    if (!inDetail) continue;
    if (line.startsWith("### ")) {
      category = line.slice(4).trim();
      state = null;
      continue;
    }
    if (line.startsWith("#### ")) {
      state = line.replace(/^#### /, "").replace(/（\d+）$/, "").trim();
      continue;
    }
    const match = line.match(/^- (.+?) — `([^`]+)`；v([^；]+)；auth=`([^`]+)`；visibility=`([^`]+)`(?:；source=`([^`]+)`)?.*$/);
    if (!match) continue;
    rows.push({
      displayName: match[1],
      pluginId: match[2],
      version: match[3],
      authPolicy: match[4],
      visibility: match[5],
      sourceId: match[6] || null,
      officialCategory: category,
      inventoryState: state,
    });
  }
  return rows;
}

function readRegistry() {
  const command = "/Users/lute/.codex/plugins/.plugin-appserver/codex";
  const result = spawnSync(command, ["plugin", "list", "--available", "--json"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0) return [];
  const parsed = JSON.parse(result.stdout);
  return [...(parsed.available || []), ...(parsed.installed || [])];
}

function readLocalManifest(path) {
  if (!path) return null;
  const manifestPath = join(path, ".codex-plugin", "plugin.json");
  if (!existsSync(manifestPath)) return null;
  try {
    return { ...JSON.parse(readFileSync(manifestPath, "utf8")), pluginRoot: path };
  } catch {
    return null;
  }
}

function versionParts(value) {
  return String(value).split(/[^0-9]+/).filter(Boolean).map(Number);
}

function compareVersion(a, b) {
  const aa = versionParts(a);
  const bb = versionParts(b);
  for (let index = 0; index < Math.max(aa.length, bb.length); index += 1) {
    const delta = (aa[index] || 0) - (bb[index] || 0);
    if (delta) return delta;
  }
  return String(a).localeCompare(String(b));
}

const solutionClasses = [
  ["P00", "Codex / Plugin Meta", ["plugin management", "manage plugins", "skill creator", "skill authoring", "plugin creator", "plugin directory", "agent control plane", "codex settings"]],
  ["P01", "Discovery & Research", ["deep research", "research", "literature", "paper", "academic", "citation", "web search", "search the web", "market research", "patent", "scientific", "evidence", "discover sources"]],
  ["P02", "Product Requirements", ["product requirement", "prd", "user stor", "roadmap", "requirements", "feature priorit", "product spec", "acceptance criteria"]],
  ["P03", "Architecture & Modeling", ["software architect", "system design", "architecture", "domain model", "c4 model", "dependency graph", "technical design", "adr", "interface design"]],
  ["P04", "Software Engineering & SCM", ["source code", "codebase", "repository", "github", "gitlab", "pull request", "commit", "branch", "code review", "dependency upgrade", "software engineering", "code navigation"]],
  ["P05", "UX/UI & Creative", ["figma", "canva", "design system", "ux", "ui design", "mockup", "wireframe", "image generation", "video generation", "creative", "illustration", "brand asset", "graphic design"]],
  ["P06", "Frontend & Client", ["frontend", "front-end", "react", "next.js", "vue", "svelte", "mobile app", "ios app", "android app", "web app", "ui component", "client app"]],
  ["P07", "Backend/API & Integration", ["backend", "back-end", "api integration", "webhook", "microservice", "serverless function", "rest api", "graphql api", "sdk", "service integration"]],
  ["P08", "AI/Agent/ML Runtime", ["build ai agents", "agent runtime", "agent framework", "agent orchestration", "multi-agent system", "llm", "large language model", "language model", "prompt engineering", "rag", "retrieval augmented", "embedding", "model gateway", "model inference", "machine learning", "model eval", "agent workflow"]],
  ["P09", "Data Storage & Engineering", ["database", "db", "sql", "nosql", "postgres", "mysql", "mongodb", "cosmos db", "redis", "clickhouse", "data warehouse", "etl", "data pipeline", "vector database", "vector store", "object storage", "data lake", "cache", "search index"]],
  ["P10", "Analytics & Experimentation", ["product analytics", "analytics", "business intelligence", "dashboard", "kpi", "metric", "experiment", "a/b test", "funnel", "attribution", "forecast", "tableau", "data analysis", "insight"]],
  ["P11", "Quality, Testing & Review", ["quality assurance", "testing", "test suite", "unit test", "integration test", "e2e", "debug", "verification", "lint", "benchmark", "quality gate", "review code"]],
  ["P12", "Security, Identity & Compliance", ["security", "vulnerability", "secret", "authentication", "authorization", "identity", "iam", "compliance", "privacy", "threat", "sbom", "audit", "policy", "zero trust"]],
  ["P13", "Infrastructure, CI/CD & Hosting", ["deploy", "deployment", "ci/cd", "pipeline", "hosting", "cloud infrastructure", "kubernetes", "terraform", "dns", "cdn", "vercel", "cloudflare", "digitalocean", "circleci", "github actions"]],
  ["P14", "Observability & Incident", ["observability", "monitoring", "logs", "logging", "tracing", "telemetry", "alert", "incident", "on-call", "sentry", "datadog", "apm", "error tracking"]],
  ["P15", "Knowledge, Docs & Collaboration", ["documentation", "document", "knowledge base", "wiki", "email", "gmail", "calendar", "meeting", "slack", "drive", "dropbox", "file management", "collaboration", "presentation", "spreadsheet", "notes"]],
  ["P16", "Work Management & Automation", ["project management", "task management", "todo", "to-do", "workflow automation", "approval workflow", "schedule", "asana", "trello", "clickup", "monday.com", "work management"]],
  ["P17", "GTM, Customer & Commerce", ["crm", "sales", "marketing", "customer support", "customer success", "commerce", "ecommerce", "e-commerce", "payment", "stripe", "advertising", "seo", "campaign", "lead generation"]],
  ["P18", "Vertical End-user Service", ["healthcare", "medical", "patient", "finance", "trading", "stock", "crypto", "travel", "flight", "hotel", "music", "entertainment", "sports", "fitness", "shopping", "restaurant", "weather", "tarot"]],
  ["P19", "General Utility", ["utility", "general purpose", "miscellaneous"]],
].map(([code, label, terms]) => ({ code, label, terms }));

const officialPriors = {
  "Codex Built-ins": "P00",
  "Codex Platform": "P00",
  "Developer Tools": "P04",
  Security: "P12",
  "Data & Analytics": "P10",
  "Business & Operations": "P16",
  Productivity: "P15",
  Communication: "P15",
  Creativity: "P05",
  "Education & Research": "P01",
  "Scientific Research": "P01",
  Healthcare: "P18",
  Finance: "P18",
  Travel: "P18",
  Entertainment: "P18",
  Other: "P19",
};

const officialPriorWeights = {
  "Codex Built-ins": 6,
  "Codex Platform": 6,
  Security: 3,
  Communication: 3,
  Creativity: 3,
  "Education & Research": 3,
  "Scientific Research": 3,
  "Data & Analytics": 2.5,
  Healthcare: 3,
  Finance: 3,
  Travel: 3,
  Entertainment: 3,
  Other: 0.8,
};

const stageDefinitions = [
  ["ST_DISCOVERY", "Discovery", 5, ["research", "search", "discover", "evidence", "paper", "literature", "market intelligence", "browser"]],
  ["ST_PRD", "PRD", 5, ["requirement", "prd", "user stor", "roadmap", "product spec", "acceptance criteria"]],
  ["ST_ARCHITECTURE", "Architecture", 8, ["architecture", "system design", "domain model", "dependency graph", "technical design", "schema design"]],
  ["ST_UX_UI", "UX/UI", 6, ["ux", "ui", "figma", "design system", "mockup", "wireframe", "prototype"]],
  ["ST_FRONTEND", "Frontend", 8, ["frontend", "front-end", "react", "next.js", "vue", "mobile app", "ios", "android", "component"]],
  ["ST_BACKEND_API", "Backend/API", 11, ["backend", "api", "webhook", "serverless", "microservice", "sdk", "integration"]],
  ["ST_AI_AGENT", "AI/Agent", 14, ["build ai agents", "agent runtime", "agent framework", "agent orchestration", "multi-agent system", "llm", "language model", "prompt engineering", "rag", "embedding", "model inference", "machine learning"]],
  ["ST_DATA", "Data", 10, ["database", "db", "sql", "nosql", "postgres", "mysql", "mongodb", "cosmos db", "redis", "clickhouse", "warehouse", "etl", "data pipeline", "vector", "analytics", "tableau"]],
  ["ST_TESTING", "Testing", 9, ["test", "quality", "debug", "review", "verification", "lint", "benchmark"]],
  ["ST_SECURITY", "Security", 9, ["security", "vulnerability", "secret", "identity", "auth", "compliance", "privacy", "threat", "audit"]],
  ["ST_CI_CD", "CI/CD", 6, ["deploy", "ci/cd", "pipeline", "hosting", "cloud", "kubernetes", "terraform", "dns", "cdn"]],
  ["ST_OBSERVABILITY", "Observability", 5, ["observability", "monitor", "logs", "trace", "telemetry", "alert", "incident", "on-call"]],
  ["ST_OPERATIONS_GTM", "Operations/GTM", 4, ["task", "project", "workflow", "crm", "sales", "marketing", "support", "commerce", "email", "calendar", "meeting", "document", "knowledge"]],
].map(([tag, label, weight, terms]) => ({ tag, label, weight, terms }));

const primaryStage = {
  P00: "ST_AI_AGENT", P01: "ST_DISCOVERY", P02: "ST_PRD", P03: "ST_ARCHITECTURE",
  P04: "ST_TESTING", P05: "ST_UX_UI", P06: "ST_FRONTEND", P07: "ST_BACKEND_API",
  P08: "ST_AI_AGENT", P09: "ST_DATA", P10: "ST_DATA", P11: "ST_TESTING",
  P12: "ST_SECURITY", P13: "ST_CI_CD", P14: "ST_OBSERVABILITY", P15: "ST_OPERATIONS_GTM",
  P16: "ST_OPERATIONS_GTM", P17: "ST_OPERATIONS_GTM", P18: "ST_OPERATIONS_GTM", P19: "ST_OPERATIONS_GTM",
};

const actionDefinitions = [
  ["ACT_ADVISE_EXPLAIN", 0.40, ["advise", "guidance", "explain", "recommend", "consult"]],
  ["ACT_SEARCH_DISCOVER", 0.55, ["search", "discover", "find", "browse", "research", "look up"]],
  ["ACT_READ_INSPECT", 0.50, ["read", "inspect", "view", "retrieve", "list", "summarize", "open"]],
  ["ACT_INGEST_SYNC", 0.60, ["ingest", "sync", "import", "export", "connect", "integrate"]],
  ["ACT_ANALYZE_DIAGNOSE", 0.75, ["analyze", "analyse", "diagnose", "debug", "audit", "review", "evaluate", "score", "compare"]],
  ["ACT_GENERATE_DRAFT", 0.70, ["generate", "draft", "compose", "design", "create content", "write content"]],
  ["ACT_CREATE_UPDATE", 0.85, ["create", "update", "edit", "write", "publish", "post", "send", "upload", "manage"]],
  ["ACT_EXECUTE_DEPLOY", 0.95, ["deploy", "execute", "run", "trigger", "ship", "release", "build", "automate"]],
  ["ACT_MONITOR_ALERT", 0.90, ["monitor", "alert", "watch", "track", "observe"]],
  ["ACT_ADMIN_GOVERN", 0.80, ["admin", "govern", "policy", "permission", "approve", "control"]],
  ["ACT_DELETE_REVOKE", 0.85, ["delete", "remove", "revoke", "cancel", "terminate"]],
].map(([tag, weight, terms]) => ({ tag, weight, terms }));

const resourceDefinitions = [
  ["RES_CODE_REPO", ["source code", "codebase", "repository", "github", "gitlab", "commit", "branch"]],
  ["RES_PR_ISSUE", ["pull request", "issue", "merge request"]],
  ["RES_REQUIREMENT_ROADMAP", ["requirement", "roadmap", "user story", "prd", "acceptance criteria"]],
  ["RES_DOC_KNOWLEDGE", ["document", "documentation", "knowledge", "wiki", "note", "pdf", "presentation", "spreadsheet"]],
  ["RES_DESIGN_ASSET", ["design", "figma", "image", "video", "mockup", "wireframe", "creative asset"]],
  ["RES_UI_CLIENT", ["frontend", "user interface", "ui component", "mobile app", "web app", "client"]],
  ["RES_API_SERVICE", ["api", "webhook", "service", "endpoint", "sdk", "integration"]],
  ["RES_AGENT_WORKFLOW", ["build ai agents", "agent runtime", "agent framework", "agent orchestration", "multi-agent system", "agent workflow", "plugin management", "skill authoring"]],
  ["RES_MODEL_PROMPT", ["language model", "llm", "prompt engineering", "embedding", "rag", "model inference"]],
  ["RES_DB_STORAGE", ["database", "db", "sql", "nosql", "postgres", "mysql", "mongodb", "cosmos db", "storage", "data store", "table"]],
  ["RES_WAREHOUSE_ETL", ["warehouse", "etl", "data pipeline", "data lake"]],
  ["RES_VECTOR_SEARCH_CACHE", ["vector", "search index", "cache", "redis"]],
  ["RES_ANALYTICS_EXPERIMENT", ["analytics", "metric", "kpi", "dashboard", "experiment", "funnel", "forecast"]],
  ["RES_TEST_ARTIFACT", ["test", "benchmark", "quality", "verification", "finding"]],
  ["RES_IDENTITY_SECRET", ["identity", "credential", "secret", "authentication", "authorization", "permission"]],
  ["RES_SECURITY_FINDING", ["vulnerability", "threat", "security finding", "sbom", "compliance"]],
  ["RES_BUILD_RELEASE", ["build", "release", "deployment", "pipeline", "ci/cd"]],
  ["RES_CLOUD_NETWORK", ["cloud", "network", "dns", "cdn", "kubernetes", "terraform"]],
  ["RES_LOG_TRACE_METRIC", ["log", "trace", "telemetry", "monitoring", "observability"]],
  ["RES_INCIDENT", ["incident", "on-call", "alert"]],
  ["RES_TASK_PROJECT", ["task", "project", "todo", "schedule", "approval"]],
  ["RES_CUSTOMER_CRM", ["customer", "crm", "lead", "support ticket"]],
  ["RES_MARKETING_SALES", ["marketing", "sales", "campaign", "seo", "advertising"]],
  ["RES_COMMERCE_PAYMENT", ["commerce", "payment", "checkout", "order", "invoice"]],
  ["RES_MESSAGE_CALENDAR_MEETING", ["email", "message", "calendar", "meeting", "chat", "slack"]],
  ["RES_MEDIA_FILE", ["file", "image", "video", "audio", "music", "media"]],
  ["RES_VERTICAL_DATA", ["patient", "medical", "financial", "trading", "stock", "crypto", "flight", "hotel", "travel", "sports", "fitness"]],
].map(([tag, terms]) => ({ tag, terms }));

function contains(text, term) {
  const escaped = term.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(text);
}

function normalizeText(value) {
  return String(value || "").replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
}

function classify(plugin) {
  const name = normalizeText(`${plugin.displayName} ${plugin.name}`);
  const short = normalizeText(`${plugin.description} ${plugin.shortDescription}`);
  const long = normalizeText(plugin.longDescription);
  const capabilities = normalizeText(plugin.capabilities.join(" "));
  const keywords = plugin.keywords.map((item) => normalizeText(item));
  const full = `${name} ${short} ${long} ${capabilities} ${keywords.join(" ")}`;
  const scores = {};
  for (const candidate of solutionClasses) {
    let score = officialPriors[plugin.officialCategory] === candidate.code ? (officialPriorWeights[plugin.officialCategory] ?? 1.5) : 0;
    for (const term of candidate.terms) {
      if (contains(name, term)) score += 2.2;
      if (contains(short, term)) score += 1.2;
      if (contains(long, term)) score += 0.7;
      if (contains(capabilities, term)) score += 1.4;
      if (keywords.some((keyword) => keyword === term || keyword.includes(term))) score += 1.8;
    }
    scores[candidate.code] = round(score, 3);
  }
  if (solutionClasses.find((item) => item.code === "P13").terms.some((term) => contains(name, term))
      || (plugin.officialCategory === "Developer Tools" && /\bdeploy(?:ment)?\b|\bhosting\b|\bci\/cd\b/.test(short))) scores.P13 += 2;
  if (/\b(?:database|db|sql|nosql|postgres|mysql|mongodb|redis|clickhouse)\b/.test(name)) scores.P09 += 2;
  if (plugin.officialCategory === "Data & Analytics" && /\bproduct analytics\b|\bbusiness intelligence\b|\bdashboard\b|\bexperiment\b|\bfunnel\b/.test(short)) scores.P10 += 1.5;
  const ordered = Object.entries(scores).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const [top, second] = ordered;
  const solution = solutionClasses.find((item) => item.code === top[0]);
  const margin = (top[1] + second[1]) > 0 ? (top[1] - second[1]) / (top[1] + second[1]) : 0;
  const stages = stageDefinitions.map((stage) => {
    const direct = primaryStage[solution.code] === stage.tag;
    const matches = stage.terms.filter((term) => contains(full, term));
    const strength = direct ? 1 : matches.length >= 2 ? 0.75 : matches.length ? 0.5 : 0;
    return strength ? { tag: stage.tag, label: stage.label, strength, evidence: matches.slice(0, 3) } : null;
  }).filter(Boolean);
  const actions = actionDefinitions.filter((item) => item.terms.some((term) => contains(full, term)));
  const resources = resourceDefinitions.filter((item) => item.terms.some((term) => contains(full, term)));
  return {
    solutionCode: solution.code,
    solutionPrimary: solution.label,
    classScores: scores,
    classMargin: round(margin, 3),
    classNeedsReview: margin < 0.15 || solution.code === "P19" || actions.length === 0,
    stageTags: stages,
    actionTags: actions.map(({ tag }) => tag),
    actionWeights: actions.map(({ weight }) => weight),
    resourceTags: resources.map(({ tag }) => tag),
    fullText: full,
  };
}

const platformHosts = new Set([
  "github.com", "gitlab.com", "npmjs.com", "www.npmjs.com", "notion.so", "notion.site",
  "medium.com", "substack.com", "youtube.com", "www.youtube.com", "linkedin.com", "x.com",
  "vercel.app", "netlify.app", "pages.dev", "github.io", "docs.rs",
]);
const compoundSuffixes = new Set(["co.uk", "org.uk", "com.au", "co.jp", "com.br", "co.nz", "com.sg", "com.cn", "com.hk"]);

function trancoMap(path) {
  if (!existsSync(path)) return new Map();
  const csv = execFileSync("unzip", ["-p", path], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const map = new Map();
  for (const line of csv.split(/\r?\n/)) {
    const comma = line.indexOf(",");
    if (comma < 1) continue;
    map.set(line.slice(comma + 1).trim().toLowerCase(), Number(line.slice(0, comma)));
  }
  return map;
}

function hostCandidates(hostname) {
  const normalized = hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  const parts = normalized.split(".").filter(Boolean);
  const minimum = compoundSuffixes.has(parts.slice(-2).join(".")) ? 3 : 2;
  const candidates = [];
  for (let start = 0; start <= parts.length - minimum; start += 1) candidates.push(parts.slice(start).join("."));
  return candidates;
}

function domainSignal(url, ranks) {
  if (!url) return { missingReason: "no_identity_match" };
  let host;
  try { host = new URL(url).hostname.toLowerCase(); } catch { return { missingReason: "no_identity_match" }; }
  const normalized = host.replace(/^www\./, "");
  if ([...platformHosts].some((candidate) => normalized === candidate || normalized.endsWith(`.${candidate}`))) {
    return { hostname: normalized, missingReason: "structural_not_applicable", platformHosted: true };
  }
  for (const [index, candidate] of hostCandidates(normalized).entries()) {
    if (!ranks.has(candidate)) continue;
    const rank = ranks.get(candidate);
    return {
      hostname: normalized,
      matchedDomain: candidate,
      matchType: index === 0 ? "exact-host" : "parent-domain",
      rank,
      score: round(clamp(100 - 15 * Math.log10(rank), 10, 100), 1),
      entityMatch: index === 0 ? 0.9 : 0.8,
    };
  }
  return { hostname: normalized, missingReason: "source_not_covered" };
}

function githubRepo(url) {
  if (!url) return null;
  let parsed;
  try { parsed = new URL(url); } catch { return null; }
  if (!/^(www\.)?github\.com$/i.test(parsed.hostname)) return null;
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length < 2 || ["apps", "features", "marketplace", "orgs", "organizations", "sponsors", "topics"].includes(parts[0].toLowerCase())) return null;
  return { owner: parts[0], name: parts[1].replace(/\.git$/i, ""), key: `${parts[0]}/${parts[1].replace(/\.git$/i, "")}`.toLowerCase() };
}

function fetchGitHub(repos) {
  const unique = [...new Map(repos.filter(Boolean).map((repo) => [repo.key, repo])).values()];
  const records = {};
  const errors = [];
  for (let offset = 0; offset < unique.length; offset += 25) {
    const batch = unique.slice(offset, offset + 25);
    const fields = batch.map((repo, index) => `r${index}:repository(owner:${JSON.stringify(repo.owner)},name:${JSON.stringify(repo.name)}){databaseId nameWithOwner url stargazerCount forkCount pushedAt createdAt updatedAt isArchived isFork watchers{totalCount} issues{totalCount} pullRequests{totalCount} licenseInfo{spdxId}}`).join(" ");
    const query = `query{${fields}}`;
    const result = spawnSync("gh", ["api", "graphql", "-f", `query=${query}`], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
    let payload = null;
    try { payload = JSON.parse(result.stdout || "null"); } catch { /* recorded below */ }
    if (!payload?.data) {
      errors.push({ offset, status: result.status, message: (result.stderr || "unparseable response").trim().slice(0, 500) });
      continue;
    }
    batch.forEach((repo, index) => {
      records[repo.key] = payload.data[`r${index}`] || { missingReason: "no_identity_match" };
    });
    for (const error of payload.errors || []) errors.push({ offset, message: error.message, path: error.path });
  }
  const payload = { fetchedAt: new Date().toISOString(), source: "GitHub GraphQL API", records, errors };
  writeFileSync(githubPath, `${JSON.stringify(payload, null, 2)}\n`);
  return payload;
}

function githubScore(record) {
  if (!record || record.missingReason || !record.nameWithOwner) return { missingReason: record?.missingReason || "source_not_covered" };
  const star = clamp(20 * Math.log10((record.stargazerCount || 0) + 1), 0, 100);
  const fork = clamp(25 * Math.log10((record.forkCount || 0) + 1), 0, 100);
  const days = Math.max(0, (Date.now() - Date.parse(record.pushedAt || record.updatedAt || record.createdAt)) / 86400000);
  const recency = clamp(100 - 20 * Math.log10(days + 1), 0, 100);
  const raw = 0.70 * star + 0.15 * fork + 0.15 * recency;
  return {
    repo: record.nameWithOwner,
    repoId: record.databaseId,
    url: record.url,
    stars: record.stargazerCount || 0,
    forks: record.forkCount || 0,
    watchers: record.watchers?.totalCount || 0,
    issues: record.issues?.totalCount || 0,
    pullRequests: record.pullRequests?.totalCount || 0,
    pushedAt: record.pushedAt,
    createdAt: record.createdAt,
    archived: Boolean(record.isArchived),
    isFork: Boolean(record.isFork),
    license: record.licenseInfo?.spdxId || null,
    score: round(raw * (record.isArchived ? 0.65 : 1) * (record.isFork ? 0.8 : 1), 1),
    entityMatch: 1,
  };
}

const inventoryText = readFileSync(inventoryPath, "utf8");
const inventoryRows = parseInventory(inventoryText);
if (inventoryRows.length !== 4188) throw new Error(`Inventory parse mismatch: expected 4188 rows, got ${inventoryRows.length}`);
const inventoryById = Map.groupBy(inventoryRows, (row) => row.pluginId);
if (inventoryById.size !== 4184) throw new Error(`Canonical parse mismatch: expected 4184 IDs, got ${inventoryById.size}`);

const catalogRaw = readFileSync(catalogPath, "utf8");
const catalog = JSON.parse(catalogRaw);
const remoteByName = Map.groupBy(catalog.plugins || [], (plugin) => plugin.name);
const registryById = new Map(readRegistry().map((plugin) => [plugin.pluginId, plugin]));

function metadataFor(pluginId, records) {
  const [name, marketplace] = pluginId.split("@");
  if (marketplace === "openai-curated-remote") {
    const candidates = (remoteByName.get(name) || []).filter((candidate) => records.some((row) => row.version === candidate.release?.version));
    const selectedPool = candidates.length ? candidates : (remoteByName.get(name) || []);
    const selected = selectedPool.sort((a, b) => compareVersion(b.release?.version, a.release?.version))[0];
    if (selected) {
      const release = selected.release || {};
      const ui = release.interface || {};
      return {
        name,
        displayName: release.display_name || records[0].displayName,
        description: release.description || "",
        shortDescription: ui.short_description || "",
        longDescription: ui.long_description || "",
        developer: ui.developer_name || selected.creator_name || "Unknown",
        website: ui.website_url || null,
        privacyPolicy: ui.privacy_policy_url || null,
        terms: ui.terms_of_service_url || null,
        capabilities: ui.capabilities || [],
        keywords: release.keywords || [],
        skillCount: Array.isArray(release.skills) ? release.skills.length : 0,
        appCount: Array.isArray(release.app_ids) ? release.app_ids.length : 0,
        hasUi: Boolean((release.app_templates || []).length || (ui.screenshot_urls || []).length),
        catalogSourceId: selected.id,
      };
    }
  }
  const registry = registryById.get(pluginId);
  const manifest = readLocalManifest(registry?.source?.path);
  const ui = manifest?.interface || {};
  return {
    name,
    displayName: ui.displayName || records[0].displayName,
    description: manifest?.description || "",
    shortDescription: ui.shortDescription || "",
    longDescription: ui.longDescription || "",
    developer: ui.developerName || manifest?.author?.name || (pluginId.includes("openai") ? "OpenAI" : "Unknown"),
    website: ui.websiteURL || manifest?.homepage || null,
    privacyPolicy: ui.privacyPolicyURL || null,
    terms: ui.termsOfServiceURL || null,
    capabilities: ui.capabilities || [],
    keywords: manifest?.keywords || [],
    skillCount: manifest?.skills ? 1 : 0,
    appCount: existsSync(join(registry?.source?.path || "", ".mcp.json")) || manifest?.mcpServers ? 1 : 0,
    hasUi: Boolean((ui.screenshots || []).length),
    catalogSourceId: null,
  };
}

const ranks = trancoMap(trancoPath);
const prelim = [];
for (const [pluginId, records] of inventoryById) {
  const metadata = metadataFor(pluginId, records);
  const officialCategories = [...new Set(records.map((row) => row.officialCategory))];
  const base = {
    canonicalPluginId: pluginId,
    ...metadata,
    officialCategory: officialCategories.length === 1 ? officialCategories[0] : "MULTI_CATEGORY_CONFLICT",
    officialCategories,
    officialCategoryConflict: officialCategories.length > 1,
    inventoryState: records.some((row) => row.inventoryState === "已安装并启用") ? "已安装并启用" : records[0].inventoryState,
    installed: records.some((row) => row.inventoryState === "已安装并启用"),
    enabled: records.some((row) => row.inventoryState === "已安装并启用"),
    authPolicy: [...new Set(records.map((row) => row.authPolicy))].join(" / "),
    visibility: [...new Set(records.map((row) => row.visibility))].join(" / "),
    versionAmbiguous: records.length > 1,
    releaseRecords: records.map(({ version, authPolicy, visibility, sourceId, officialCategory }) => ({ version, authPolicy, visibility, sourceId, officialCategory })),
  };
  const classification = classify(base);
  prelim.push({ ...base, ...classification });
}

const repos = prelim.map((plugin) => githubRepo(plugin.website));
let github = null;
if (args["refresh-github"]) github = fetchGitHub(repos);
else if (existsSync(githubPath)) github = JSON.parse(readFileSync(githubPath, "utf8"));
else github = { fetchedAt: null, records: {}, errors: [{ missingReason: "source_not_covered" }] };

const classDocumentCounts = new Map();
for (const plugin of prelim) {
  if (!classDocumentCounts.has(plugin.solutionCode)) classDocumentCounts.set(plugin.solutionCode, new Map());
  const counts = classDocumentCounts.get(plugin.solutionCode);
  for (const tag of new Set([...plugin.actionTags, ...plugin.resourceTags])) counts.set(tag, (counts.get(tag) || 0) + 1);
}
const classSizes = new Map(prelim.map((plugin) => [plugin.solutionCode, 0]));
for (const plugin of prelim) classSizes.set(plugin.solutionCode, classSizes.get(plugin.solutionCode) + 1);

const marketingTerms = ["powerful", "seamless", "effortless", "revolutionary", "all-in-one", "supercharge", "best-in-class", "cutting-edge", "game-changing"];

function scoreFunctional(plugin) {
  const actionWeights = plugin.actionWeights.sort((a, b) => b - a).slice(0, 3);
  const A = actionWeights.length ? 0.60 * actionWeights[0] + 0.40 * mean(actionWeights) : 0;
  const resourceCount = plugin.resourceTags.length;
  const actionCount = plugin.actionTags.length;
  const prosePairs = Math.min(3, actionCount, resourceCount);
  const specificCapabilities = plugin.capabilities.filter((item) => !/^(interactive|read|write)$/i.test(String(item)));
  const capabilityPairs = Math.min(3, prosePairs * 0.5 + Math.min(specificCapabilities.length / 4, 1) * 0.5);
  const marketingRatio = clamp(marketingTerms.filter((term) => plugin.fullText.includes(term)).length / 3);
  const structured = specificCapabilities.length > 0 ? 0.5 : 0;
  const E = 0.35 * Math.min(actionCount / 3, 1) + 0.25 * Math.min(resourceCount / 3, 1) + 0.25 * (1 - marketingRatio) + 0.15 * structured;
  const R = Math.max(0, ...plugin.stageTags.map((stage) => stage.strength));
  const C = Math.max(0, ...plugin.stageTags.map((stage) => stage.strength * (stageDefinitions.find((item) => item.tag === stage.tag)?.weight || 0))) / 14;
  const B = Math.min(plugin.stageTags.filter((stage) => stage.strength >= 0.5).length / 3, 1);
  const tagCounts = classDocumentCounts.get(plugin.solutionCode);
  const size = classSizes.get(plugin.solutionCode);
  const distinctiveness = [...new Set([...plugin.actionTags, ...plugin.resourceTags])].map((tag) => {
    const idf = Math.log((size + 1) / ((tagCounts.get(tag) || 0) + 1));
    return clamp(idf / Math.log(size + 1));
  });
  const D = mean(distinctiveness);
  const raw = 100 * (0.25 * R + 0.20 * A + 0.20 * E + 0.15 * C + 0.10 * B + 0.10 * D);
  const disclosure = mean([
    plugin.authPolicy ? 1 : 0,
    plugin.privacyPolicy ? 1 : 0,
    plugin.terms ? 1 : 0,
    plugin.capabilities.length ? 1 : 0,
  ]);
  const Q = 0.40 * Math.min(capabilityPairs / 3, 1) + 0.25 * E + 0.20 * Math.min(plugin.classMargin / 0.20, 1) + 0.15 * disclosure;
  const page = raw * (0.65 + 0.35 * Q);
  return {
    relevance: round(R, 2),
    actionDepth: round(A, 3),
    evidenceSpecificity: round(E, 3),
    stageCriticality: round(C, 3),
    stageBreadth: round(B, 3),
    distinctiveness: round(D, 3),
    fvRaw: round(raw, 1),
    metadataConfidence: round(Q, 3),
    functionalScore: round(page, 1),
  };
}

function interfaceTags(plugin) {
  const tags = [];
  if (plugin.skillCount && plugin.appCount) tags.push("IF_SKILL_AND_MCP");
  else if (plugin.skillCount) tags.push("IF_SKILL_ONLY");
  else if (plugin.appCount) tags.push("IF_MCP_TOOLS");
  else tags.push("IF_METADATA_ONLY");
  if (plugin.hasUi) tags.push("IF_OPTIONAL_UI");
  if (plugin.canonicalPluginId.includes("openai-bundled") || plugin.canonicalPluginId.includes("primary-runtime")) tags.push("IF_LOCAL_CLI");
  else if (plugin.appCount) tags.push("IF_REMOTE_API");
  if (/browser|computer use|chrome/i.test(`${plugin.name} ${plugin.description}`)) tags.push("IF_BROWSER_COMPUTER");
  return tags;
}

function governance(plugin) {
  const text = plugin.fullText;
  const constraints = [];
  const risks = [];
  const pageVetoCodes = [];
  const executionBlockers = [];
  if (plugin.authPolicy) constraints.push("CT_AUTH_REQUIRED", plugin.authPolicy.includes("ON_INSTALL") ? "CT_AUTH_ON_INSTALL" : "CT_AUTH_ON_USE");
  if (plugin.visibility.includes("UNLISTED")) constraints.push("CT_UNLISTED");
  if (plugin.inventoryState === "管理员不可用") constraints.push("CT_NOT_AVAILABLE");
  if (plugin.versionAmbiguous) constraints.push("CT_VERSION_AMBIGUOUS");
  if (/preview|beta/i.test(`${plugin.displayName} ${plugin.description} ${plugin.releaseRecords.map((row) => row.version).join(" ")}`)) constraints.push("CT_PREVIEW_BETA");
  if (plugin.canonicalPluginId.includes("openai-bundled") || plugin.canonicalPluginId.includes("primary-runtime")) constraints.push("CT_LOCAL_ONLY");
  const write = plugin.capabilities.some((item) => /write|interactive/i.test(item)) || plugin.actionTags.some((tag) => ["ACT_CREATE_UPDATE", "ACT_DELETE_REVOKE", "ACT_EXECUTE_DEPLOY"].includes(tag));
  if (write) risks.push("RK_WRITE_EXTERNAL_STATE", "RK_ANNOTATION_UNKNOWN");
  if (plugin.actionTags.includes("ACT_DELETE_REVOKE")) risks.push("RK_DESTRUCTIVE");
  if (/send|post|publish|email|message/.test(text)) risks.push("RK_PUBLIC_OR_EXTERNAL_SEND");
  if (/deploy|production|infrastructure|cloud|dns|cdn/.test(text)) risks.push("RK_PRODUCTION_CONTROL");
  if (/commit|pull request|publish code|repository/.test(text) && write) risks.push("RK_CODE_PUBLISH");
  if (/database|schema|table|record|row/.test(text) && write) risks.push("RK_SCHEMA_OR_DATA_WRITE");
  if (/credential|secret|token|password/.test(text)) risks.push("RK_CREDENTIAL_SECRET");
  if (/identity|authentication|authorization|permission/.test(text)) risks.push("RK_IDENTITY_ACCESS");
  if (/trade|trading|payment|budget|invoice|stock|crypto/.test(text)) risks.push("RK_MONEY_TRADE_BUDGET", "RK_FINANCIAL_DATA");
  if (/patient|medical|healthcare|clinical/.test(text)) risks.push("RK_PHI");
  if (/customer|contact|email|employee|patient|personal data/.test(text)) risks.push("RK_PII");
  if (plugin.actionTags.includes("ACT_SEARCH_DISCOVER")) risks.push("RK_OPEN_WORLD");
  if (plugin.inventoryState === "管理员不可用") pageVetoCodes.push("HB_UNAVAILABLE");
  if (plugin.versionAmbiguous) pageVetoCodes.push("HB_VERSION_AMBIGUOUS");
  if (!plugin.description && !plugin.shortDescription && plugin.actionTags.length === 0) pageVetoCodes.push("HB_METADATA_INSUFFICIENT");
  const shape = interfaceTags(plugin);
  if (shape.includes("IF_SKILL_ONLY") && write) pageVetoCodes.push("HB_CLAIM_SHAPE_MISMATCH");
  if (write) executionBlockers.push("HB_UNSAFE_WRITE", "HB_ACTION_ANNOTATION_UNKNOWN");
  if (risks.some((risk) => ["RK_PII", "RK_PHI", "RK_FINANCIAL_DATA", "RK_CREDENTIAL_SECRET"].includes(risk))) executionBlockers.push("HB_SENSITIVE_DATA_UNGOVERNED");
  if (!plugin.installed) executionBlockers.push("HB_AUTH_UNVERIFIED");
  else executionBlockers.push("HB_RUNTIME_BENCHMARK_MISSING");
  return {
    interfaceTags: [...new Set(shape)],
    constraintTags: [...new Set(constraints)],
    riskTags: [...new Set(risks)],
    pageVetoCodes: [...new Set(pageVetoCodes)],
    executionBlockers: [...new Set(executionBlockers)],
    readiness: plugin.inventoryState === "管理员不可用" ? "R0" : plugin.installed ? "R2" : "R1",
  };
}

const developerCounts = new Map();
for (const plugin of prelim) developerCounts.set(plugin.developer, (developerCounts.get(plugin.developer) || 0) + 1);

let plugins = prelim.map((plugin) => {
  const functional = scoreFunctional(plugin);
  const domain = domainSignal(plugin.website, ranks);
  const repo = githubRepo(plugin.website);
  const git = githubScore(repo ? github.records?.[repo.key] : null);
  const pluginProxyScore = git.score ?? null;
  const brandProxyScore = domain.score ?? null;
  const sourceFamilies = [git.score != null ? "GitHub" : null, domain.score != null ? "Tranco" : null].filter(Boolean);
  const publicProxyConfidence = pluginProxyScore == null ? 0 : 0.27;
  const brandProxyConfidence = brandProxyScore == null ? 0 : round(0.35 * (domain.entityMatch || 0), 3);
  const publicProxyAdjusted = round(50 + (pluginProxyScore == null ? 0 : (pluginProxyScore - 50) * publicProxyConfidence), 1);
  const brandProxyAdjusted = round(50 + (brandProxyScore == null ? 0 : (brandProxyScore - 50) * brandProxyConfidence), 1);
  const explorationScore = round(0.70 * functional.functionalScore + 0.20 * publicProxyAdjusted + 0.10 * brandProxyAdjusted, 1);
  const governanceInfo = governance(plugin);
  const topEligible = functional.metadataConfidence >= 0.65 && governanceInfo.pageVetoCodes.length === 0;
  return {
    canonicalPluginId: plugin.canonicalPluginId,
    displayName: plugin.displayName,
    name: plugin.name,
    developer: plugin.developer,
    officialCategory: plugin.officialCategory,
    officialCategories: plugin.officialCategories,
    officialCategoryConflict: plugin.officialCategoryConflict,
    solutionCode: plugin.solutionCode,
    solutionPrimary: plugin.solutionPrimary,
    description: plugin.description,
    shortDescription: plugin.shortDescription,
    longDescription: plugin.longDescription,
    website: plugin.website,
    privacyPolicy: plugin.privacyPolicy,
    terms: plugin.terms,
    installed: plugin.installed,
    enabled: plugin.enabled,
    inventoryState: plugin.inventoryState,
    authPolicy: plugin.authPolicy,
    visibility: plugin.visibility,
    releaseRecords: plugin.releaseRecords,
    versionAmbiguous: plugin.versionAmbiguous,
    capabilities: plugin.capabilities,
    keywords: plugin.keywords,
    skillCount: plugin.skillCount,
    appCount: plugin.appCount,
    hasUi: plugin.hasUi,
    interfaceTags: governanceInfo.interfaceTags,
    stageTags: plugin.stageTags,
    actionTags: plugin.actionTags,
    resourceTags: plugin.resourceTags,
    riskTags: governanceInfo.riskTags,
    constraintTags: governanceInfo.constraintTags,
    classScores: plugin.classScores,
    classMargin: plugin.classMargin,
    classNeedsReview: plugin.classNeedsReview,
    ...functional,
    pageVetoCodes: governanceInfo.pageVetoCodes,
    executionBlockers: governanceInfo.executionBlockers,
    readiness: governanceInfo.readiness,
    readyNow: false,
    topEligible,
    developerPortfolioCount: developerCounts.get(plugin.developer),
    tranco: domain,
    github: git,
    sourceFamilies,
    publicProxyScore: pluginProxyScore,
    publicProxyConfidence,
    publicProxyAdjusted,
    brandProxyScore,
    brandProxyConfidence,
    brandProxyAdjusted,
    proxyStatus: pluginProxyScore != null ? "plugin-proxy-partial" : brandProxyScore != null ? "brand-proxy-only" : "insufficient-evidence",
    explorationScore,
    researchNotes: [
      "功能分是页面元数据下的潜力估计，不是 runtime benchmark。",
      "显示名、描述、开发者、类别、官网、capabilities 与 keywords 均是 publisher claim，并非独立验证。",
      pluginProxyScore != null ? "GitHub 为插件页面明示仓库的公开关注代理。" : "缺少可安全归因的插件级公开事件。",
      brandProxyScore != null ? "Tranco 只表示底层产品/品牌网站可见度，不表示 Codex 插件采用。" : "未取得可归因的品牌域名排名。",
    ],
    evidenceClasses: {
      identityStatus: "DIRECT_REGISTRY",
      displayDescriptionDeveloperCategoryWebsite: "PUBLISHER_CLAIM",
      solutionAndScores: "DERIVED",
      runtimeAuthSecurityAdoption: "MISSING_OR_CONFLICTING",
    },
  };
});

function addRanks(field, rankField, eligible = () => true, groupField = null) {
  const groups = groupField ? Map.groupBy(plugins, (plugin) => plugin[groupField]) : new Map([["all", plugins]]);
  for (const rows of groups.values()) {
    const ranked = rows.filter((row) => eligible(row) && row[field] != null).sort((a, b) => b[field] - a[field] || a.canonicalPluginId.localeCompare(b.canonicalPluginId));
    ranked.forEach((row, index) => { row[rankField] = index + 1; });
  }
}

addRanks("functionalScore", "functionalGlobalRank");
addRanks("functionalScore", "functionalSolutionRank", (row) => row.topEligible, "solutionCode");
addRanks("publicProxyScore", "publicProxyRank", (row) => row.publicProxyConfidence >= 0.35);
addRanks("brandProxyScore", "brandProxyRank", (row) => row.brandProxyConfidence >= 0.2);
addRanks("explorationScore", "explorationGlobalRank");
addRanks("explorationScore", "explorationSolutionRank", (row) => row.topEligible, "solutionCode");

plugins = plugins.sort((a, b) => a.canonicalPluginId.localeCompare(b.canonicalPluginId));

function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  return round(sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower), 1);
}

const categorySummary = [...Map.groupBy(plugins, (plugin) => plugin.solutionCode)].map(([code, rows]) => {
  const definition = solutionClasses.find((item) => item.code === code);
  const functional = rows.map((row) => row.functionalScore);
  return {
    solutionCode: code,
    solutionPrimary: definition.label,
    count: rows.length,
    installed: rows.filter((row) => row.installed).length,
    topEligible: rows.filter((row) => row.topEligible).length,
    classReviewQueue: rows.filter((row) => row.classNeedsReview).length,
    pluginProxyCoverage: rows.filter((row) => row.publicProxyScore != null).length,
    brandProxyCoverage: rows.filter((row) => row.brandProxyScore != null).length,
    functionalMedian: percentile(functional, 0.5),
    functionalP75: percentile(functional, 0.75),
    functionalP90: percentile(functional, 0.9),
    topPluginIds: rows.filter((row) => row.topEligible).sort((a, b) => b.functionalScore - a.functionalScore).slice(0, 5).map((row) => row.canonicalPluginId),
  };
}).sort((a, b) => a.solutionCode.localeCompare(b.solutionCode));

const officialCrosswalk = [...Map.groupBy(plugins, (plugin) => `${plugin.officialCategory}\u0000${plugin.solutionCode}`)].map(([key, rows]) => {
  const [officialCategory, solutionCode] = key.split("\u0000");
  return { officialCategory, solutionCode, count: rows.length };
});

const coverage = {
  canonicalPlugins: plugins.length,
  releaseRecords: inventoryRows.length,
  installed: plugins.filter((row) => row.installed).length,
  availableUninstalled: plugins.filter((row) => row.inventoryState === "可用未安装").length,
  defaultDisabled: plugins.filter((row) => row.inventoryState === "默认项未启用").length,
  unavailable: plugins.filter((row) => row.inventoryState === "管理员不可用").length,
  versionAmbiguous: plugins.filter((row) => row.versionAmbiguous).length,
  withWebsite: plugins.filter((row) => row.website).length,
  withPluginProxy: plugins.filter((row) => row.publicProxyScore != null).length,
  withBrandProxy: plugins.filter((row) => row.brandProxyScore != null).length,
  topEligible: plugins.filter((row) => row.topEligible).length,
  readyNow: 0,
  classReviewQueue: plugins.filter((row) => row.classNeedsReview).length,
  officialCategoryConflicts: plugins.filter((row) => row.officialCategoryConflict).length,
};

const source = {
  label: "Codex plugin directory census + public web proxy research",
  tables: ["local.Codex_plugin_page_registry", "public.Tranco_top_1m", "public.GitHub_GraphQL"],
  coverage: { startDate: "2026-09-14", endDate: researchAt.slice(0, 10) },
  caveats: [
    "Directory metadata proves listing claims and package shape, not live authentication, reliability, security, or production readiness.",
    "The 4,184-ID identity/status set is frozen at 01:29 +08; rich publisher metadata comes from a later 01:42 cache and is not an atomic historical payload.",
    "Capabilities and keywords are free-form publisher claims, not permissions or verified tool annotations.",
    "No public first-party Codex install, active-user, retention, or successful-tool-call dataset was found; popularity outputs are public proxies only.",
    "Tranco domain rank is a brand/product-site visibility proxy and never counts as plugin adoption.",
    "GitHub signals are included only when the plugin listing directly links a repository; stars and forks are interest proxies, not users.",
    "Missing public evidence is shrunk toward a neutral prior and lowers confidence; it is not treated as a true zero.",
  ],
  metricDefinitions: [
    { field: "functionalScore", label: "Page Functional Value", definition: "Metadata-derived Agent full-stack potential after evidence-quality discount; not a runtime benchmark." },
    { field: "publicProxyScore", label: "Plugin Public Proxy", definition: "Plugin-specific public attention proxy from a directly linked GitHub repository when available." },
    { field: "brandProxyScore", label: "Underlying Product Brand Proxy", definition: "Log-scaled Tranco rank of a matched official product domain; not Codex plugin adoption." },
    { field: "explorationScore", label: "Experimental Exploration Score", definition: "70% Page Functional Value + 20% confidence-shrunk plugin proxy + at most 10% brand proxy; for discovery only." },
  ],
};

const methodology = [{
  taxonomyVersion: "agent-fullstack-taxonomy-v1.0.0",
  scoringProfile: "agent-saas-default-v1.0.0",
  buzzProfile: "public-proxy-conservative-v1.0.0",
  snapshotAt,
  researchAt,
  defaultWeights: { functional: 0.70, pluginPublicProxy: 0.20, brandProxyCap: 0.10 },
  decisions: [
    "Official category is preserved; solution_primary is a separate exactly-one analytical taxonomy.",
    "A canonical ID with conflicting release categories is assigned to MULTI_CATEGORY_CONFLICT while every record-level category remains preserved.",
    "Category and lifecycle rankings are primary; the global exploration rank is explicitly experimental.",
    "Brand-only evidence cannot produce a plugin public-proxy rank.",
    "No plugin is marked Ready Now because representative auth/tool/runtime tests were outside this census.",
    "The four version-ambiguous canonical IDs are excluded from Top Page Potential until active releases are resolved.",
  ],
  sources: [
    { label: "Codex plugin page inventory", url: "local:CODEX_PLUGIN_PAGE_MECE_INVENTORY_2026-09-16.md", fetchedAt: snapshotAt, sha256: hash(inventoryText) },
    { label: "Codex remote plugin catalog cache", url: `local:${basename(catalogPath)}`, fetchedAt: catalog.fetched_at, sha256: hash(catalogRaw) },
    { label: "Tranco top-1m", url: "https://tranco-list.eu/top-1m.csv.zip", listId: "64XQX", fetchedAt: "2026-09-16", sha256: existsSync(trancoPath) ? hash(readFileSync(trancoPath)) : null },
    { label: "Tranco methodology", url: "https://tranco-list.eu/methodology" },
    { label: "GitHub GraphQL API", url: "https://docs.github.com/en/graphql", fetchedAt: github.fetchedAt },
    { label: "OpenAI plugin architecture", url: "https://developers.openai.com/plugins/concepts/plugins" },
    { label: "OpenAI plugin security and privacy", url: "https://developers.openai.com/plugins/guides/security-privacy" },
  ],
}];

const snapshot = {
  id: "plugin-intelligence-census-2026-09-16",
  title: "Codex Plugin Intelligence",
  surface: "dashboard",
  status: "reviewed-snapshot",
  buildStatus: "complete",
  generatedAt: researchAt,
  filters: [],
  queries: {
    plugins: { rows: plugins, source },
    solution_summary: { rows: categorySummary, source },
    official_crosswalk: { rows: officialCrosswalk, source },
    coverage: { rows: [coverage], source },
    methodology: { rows: methodology, source },
  },
};

writeFileSync(outputPath, `${JSON.stringify(snapshot)}\n`);
writeFileSync(auditPath, `${JSON.stringify({
  generatedAt: researchAt,
  inputs: { inventoryPath, catalogPath, trancoPath, githubPath },
  inputHashes: { inventory: hash(inventoryText), catalog: hash(catalogRaw), tranco: existsSync(trancoPath) ? hash(readFileSync(trancoPath)) : null },
  coverage,
  checks: {
    inventoryRows: inventoryRows.length === 4188,
    canonicalPlugins: plugins.length === 4184,
    stateReconciles: coverage.installed + coverage.availableUninstalled + coverage.defaultDisabled + coverage.unavailable === 4184,
    exactOneSolutionPrimary: plugins.every((row) => Boolean(row.solutionCode && row.solutionPrimary)),
    allScoresBounded: plugins.every((row) => [row.functionalScore, row.explorationScore].every((score) => score >= 0 && score <= 100)),
    noReadyNowClaims: plugins.every((row) => !row.readyNow),
    brandOnlyExcludedFromPluginRank: plugins.every((row) => row.proxyStatus !== "brand-proxy-only" || row.publicProxyRank == null),
    ambiguousExcludedFromTop: plugins.every((row) => !row.versionAmbiguous || !row.topEligible),
  },
  githubErrors: github.errors || [],
}, null, 2)}\n`);

console.log(JSON.stringify({ outputPath, auditPath, coverage, githubErrors: github.errors?.length || 0 }));
