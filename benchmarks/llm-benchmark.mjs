#!/usr/bin/env node
/**
 * Zero-dependency OpenAI-compatible LLM Endpoint Benchmark.
 *
 * Measures what pricing tables alone cannot prove:
 *   - Time to First Token (TTFT, ms)
 *   - Decode throughput (tokens/sec)
 *   - HTTP error / 429 rate (%)
 *   - Structured `tool_calls` validity (%)
 *
 * Usage:
 *   node scripts/llm-benchmark.mjs --config endpoints.json [--runs 3] [--out results.json]
 *
 * endpoints.json example:
 * [
 *   { "label": "OpenRouter · DeepSeek", "baseUrl": "https://openrouter.ai/api/v1", "apiKeyEnv": "OPENROUTER_API_KEY", "model": "deepseek/deepseek-chat", "priceIn": 0.14, "priceOut": 0.28 },
 *   { "label": "DeepInfra · Qwen", "baseUrl": "https://api.deepinfra.com/v1/openai", "apiKeyEnv": "DEEPINFRA_API_KEY", "model": "Qwen/Qwen2.5-72B-Instruct", "priceIn": 0.23, "priceOut": 0.40 }
 * ]
 */
import fs from "node:fs";

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  if (hit) return hit.slice(name.length + 3);
  const idx = args.indexOf(`--${name}`);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};

const configPath = getArg("config", null);
const runs = Math.max(1, Math.min(20, Number(getArg("runs", "3")) || 3));
const outPath = getArg("out", "benchmark-results.json");

if (!configPath || !fs.existsSync(configPath)) {
  console.error("Usage: node scripts/llm-benchmark.mjs --config endpoints.json [--runs 3] [--out results.json]");
  process.exit(1);
}

const endpoints = JSON.parse(fs.readFileSync(configPath, "utf8"));
const TOOL_DEF = [{
  type: "function",
  function: {
    name: "get_vps_price",
    description: "Look up the cheapest verified VPS price for a RAM size in GB.",
    parameters: {
      type: "object",
      properties: { ram_gb: { type: "number" }, region: { type: "string" } },
      required: ["ram_gb", "region"],
    },
  },
}];

const median = (arr) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

async function benchStream(ep, apiKey) {
  const t0 = performance.now();
  let ttft = null;
  let chunks = 0;
  let chars = 0;
  const res = await fetch(`${ep.baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: ep.model,
      stream: true,
      max_tokens: 180,
      temperature: 0,
      messages: [{ role: "user", content: "Write a concise 5-bullet checklist for hardening a fresh Ubuntu 24.04 VPS." }],
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) return { ok: false, status: res.status };
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() || "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload);
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) {
          if (ttft == null) ttft = performance.now() - t0;
          chunks++;
          chars += delta.length;
        }
      } catch { /* partial chunk */ }
    }
  }
  const totalMs = performance.now() - t0;
  const estTokens = Math.max(chunks, Math.round(chars / 4));
  const decodeSec = Math.max(0.05, (totalMs - (ttft ?? 0)) / 1000);
  return { ok: true, status: res.status, ttftMs: ttft ?? totalMs, totalMs, tokPerSec: estTokens / decodeSec };
}

async function benchToolCall(ep, apiKey) {
  const res = await fetch(`${ep.baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: ep.model,
      temperature: 0,
      tools: TOOL_DEF,
      tool_choice: "auto",
      messages: [{ role: "user", content: "Check the cheapest 8 GB RAM VPS price in Europe using get_vps_price." }],
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) return { ok: false, status: res.status, validToolCall: false };
  const data = await res.json();
  const call = data.choices?.[0]?.message?.tool_calls?.[0];
  if (!call || call.function?.name !== "get_vps_price") return { ok: true, status: res.status, validToolCall: false };
  try {
    const args = JSON.parse(call.function.arguments || "{}");
    return { ok: true, status: res.status, validToolCall: Number(args.ram_gb) === 8 && typeof args.region === "string" };
  } catch {
    return { ok: true, status: res.status, validToolCall: false };
  }
}

const results = [];
for (const ep of endpoints) {
  const apiKey = ep.apiKey || process.env[ep.apiKeyEnv || ""] || "";
  if (!apiKey) {
    console.log(`[skip] ${ep.label}: missing env ${ep.apiKeyEnv}`);
    continue;
  }
  const ttfts = [];
  const tps = [];
  let okCount = 0;
  let rateLimited = 0;
  let errors = 0;
  let toolPass = 0;
  for (let i = 0; i < runs; i++) {
    try {
      const s = await benchStream(ep, apiKey);
      if (s.ok) {
        okCount++;
        ttfts.push(s.ttftMs);
        tps.push(s.tokPerSec);
      } else {
        if (s.status === 429) rateLimited++;
        else errors++;
      }
      const t = await benchToolCall(ep, apiKey);
      if (t.validToolCall) toolPass++;
    } catch {
      errors++;
    }
  }
  const row = {
    label: ep.label,
    model: ep.model,
    baseUrl: ep.baseUrl,
    priceInPer1M: ep.priceIn ?? null,
    priceOutPer1M: ep.priceOut ?? null,
    runs,
    successRatePct: Math.round((okCount / runs) * 100),
    rateLimit429Count: rateLimited,
    errorCount: errors,
    medianTtftMs: median(ttfts) != null ? Math.round(median(ttfts)) : null,
    medianTokPerSec: median(tps) != null ? Number(median(tps).toFixed(1)) : null,
    toolCallPassPct: Math.round((toolPass / runs) * 100),
  };
  results.push(row);
  console.log(`[done] ${row.label}: TTFT=${row.medianTtftMs}ms, ${row.medianTokPerSec} tok/s, tool_calls=${row.toolCallPassPct}%, ok=${row.successRatePct}%`);
}

const payload = {
  generatedAt: new Date().toISOString(),
  methodology: "https://offers.ninja/methodology/",
  runsPerEndpoint: runs,
  results,
};
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");

console.log("\n### Markdown Summary Table\n");
console.log("| Endpoint | $/1M In / Out | Median TTFT | Median tok/s | `tool_calls` Pass | Success | 429s |");
console.log("|---|---:|---:|---:|---:|---:|---:|");
for (const r of results) {
  const price = r.priceInPer1M != null ? `$${r.priceInPer1M} / $${r.priceOutPer1M}` : "—";
  console.log(`| ${r.label} | ${price} | ${r.medianTtftMs ?? "—"} ms | ${r.medianTokPerSec ?? "—"} | ${r.toolCallPassPct}% | ${r.successRatePct}% | ${r.rateLimit429Count} |`);
}
