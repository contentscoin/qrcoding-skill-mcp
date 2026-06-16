#!/usr/bin/env node
// IndexNow — instantly notify Bing / Yandex / Seznam / Naver of the gateway's
// discovery surface (llms.txt, OpenAPI, MCP server card, Agent Skills index, and
// each SKILL.md). (Google does NOT support IndexNow.) The key is public by design:
// the server serves it at /<key>.txt to prove host ownership; the value lives in
// src/config.ts (INDEXNOW_KEY) so the route and this script never drift.
//
// Usage:
//   npm run indexnow                  # submit the gateway's discovery URLs
//   npm run indexnow -- <url> <url>   # submit specific URLs (e.g. a changed SKILL.md)
//
// Run AFTER a deploy so the key route and the URLs are live — the IndexNow service
// fetches <BASE>/<key>.txt to verify ownership before accepting the submission.
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.SKILL_MCP_BASE_URL || "https://qrcoding-skill-mcp.vercel.app").replace(/\/+$/, "");
const HOST = new URL(BASE).host;

function resolveKey() {
  if (process.env.INDEXNOW_KEY) return process.env.INDEXNOW_KEY;
  const cfg = readFileSync(resolve(__dirname, "../src/config.ts"), "utf8");
  const m = cfg.match(/INDEXNOW_KEY\s*=\s*"([0-9a-f]{32})"/);
  if (!m) throw new Error("INDEXNOW_KEY not found in src/config.ts (and env unset).");
  return m[1];
}

async function discoverUrls() {
  const fixed = ["/", "/llms.txt", "/openapi.json", "/.well-known/mcp/server-card.json", "/.well-known/agent-skills/index.json"];
  let skillUrls = [];
  try {
    const res = await fetch(`${BASE}/.well-known/agent-skills/index.json`);
    if (res.ok) skillUrls = ((await res.json()).skills || []).map((s) => s.url);
  } catch {
    // index unreachable — fall back to the fixed discovery URLs only.
  }
  return [...fixed.map((p) => BASE + p), ...skillUrls];
}

const KEY = resolveKey();
const args = process.argv.slice(2);
const urlList = [...new Set((args.length ? args : await discoverUrls()).filter((u) => u.startsWith(BASE)))];
if (!urlList.length) {
  console.error(`No URLs on ${BASE} to submit.`);
  process.exit(1);
}

const payload = { host: HOST, key: KEY, keyLocation: `${BASE}/${KEY}.txt`, urlList };
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(payload)
});
const text = await res.text().catch(() => "");
console.log(`IndexNow → HTTP ${res.status} ${res.statusText} · ${urlList.length} URLs · host ${HOST} · key …${KEY.slice(-6)}`);
if (text) console.log(text);
// 200 = OK, 202 = accepted (key validation pending). Anything else is a failure.
if (![200, 202].includes(res.status)) process.exit(1);
