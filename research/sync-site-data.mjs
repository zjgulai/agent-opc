#!/usr/bin/env node

import { readFileSync, writeFileSync } from "node:fs";

const sourcePath = process.argv[2];
const sitePath = process.argv[3];
const nextStatus = process.argv[4] || "updating";

if (!sourcePath || !sitePath) {
  throw new Error("Usage: sync-site-data.mjs <research-snapshot> <site-data.json> [buildStatus]");
}

const source = JSON.parse(readFileSync(sourcePath, "utf8"));
const current = JSON.parse(readFileSync(sitePath, "utf8"));
const merged = {
  ...source,
  id: current.id,
  title: current.title || source.title,
  surface: current.surface || source.surface,
  buildStatus: nextStatus,
};

writeFileSync(sitePath, `${JSON.stringify(merged)}\n`);
console.log(JSON.stringify({ id: merged.id, buildStatus: merged.buildStatus, pluginRows: merged.queries.plugins.rows.length }));
