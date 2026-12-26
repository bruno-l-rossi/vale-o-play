#!/usr/bin/env node
// Gera extension/data/nf-map.json e dp-map.json: código do título na Netflix /
// Disney+ -> página do Rotten Tomatoes, a partir do Wikidata.
// A extensão lê esses arquivos antes de consultar o Wikidata (menos rede,
// primeira nota mais rápida). Rode no seu computador, com internet:
//
//   npm run mapas
//
// Depois recarregue a extensão em chrome://extensions. Rode de novo de tempos
// em tempos pra pegar títulos novos (o Wikidata cresce).
// Formato de cada entrada: "código": ["m/filme|tv/serie", "Nome em inglês", ano|null]

"use strict";
const fs = require("fs");
const path = require("path");

// Servidor novo (QLever) primeiro; o antigo fica de reserva até sair do ar (30/06/2027).
const ENDPOINTS = ["https://query-next.wikidata.org/sparql", "https://query.wikidata.org/sparql"];
const PAGE = 4000;
const UA = "ValeOPlay-gerar-mapas/2.0 (browser extension; offline map builder)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RT_OK = /^(m|tv)\/[a-z0-9_\-]+$/;

async function sparql(query) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    const endpoint = ENDPOINTS[(attempt - 1) % ENDPOINTS.length];
    const res = await fetch(`${endpoint}?format=json&query=${encodeURIComponent(query)}`, {
      headers: { Accept: "application/sparql-results+json", "User-Agent": UA },
    });
    if (res.ok) return (await res.json()).results.bindings;
    if (res.status === 429 || res.status >= 500) {
      const wait = Number(res.headers.get("retry-after")) * 1000 || 4000 * attempt;
      console.warn(`  Wikidata respondeu ${res.status}, nova tentativa em ${Math.round(wait / 1000)}s`);
      await sleep(wait);
      continue;
    }
    throw new Error(`Wikidata ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  throw new Error("Wikidata indisponível");
}

// Todas as obras que têm a propriedade `prop` e página do RT (P1258), com o
// nome em inglês e o ano de estreia (o ano decide quanto tempo a nota fica no
// cache: clássico 30 dias, lançamento 2).
async function coletar(prop, nome) {
  const out = new Map(); // valor -> { paths: Set, label, year }
  for (let offset = 0; ; offset += PAGE) {
    // P577 = data de lançamento; P580 = início (série costuma ter só este)
    // nome em "en" ou, na falta, em "mul" (multilíngue, onde o Wikidata
    // passou a guardar o nome de muitas obras famosas)
    const rows = await sparql(`SELECT ?v ?rt (SAMPLE(COALESCE(?le, ?lm)) AS ?label) (MIN(YEAR(COALESCE(?d, ?s))) AS ?year) WHERE {
  ?i wdt:${prop} ?v ; wdt:P1258 ?rt .
  OPTIONAL { ?i rdfs:label ?le FILTER(LANG(?le) = "en") }
  OPTIONAL { ?i rdfs:label ?lm FILTER(LANG(?lm) = "mul") }
  OPTIONAL { ?i wdt:P577 ?d }
  OPTIONAL { ?i wdt:P580 ?s }
} GROUP BY ?v ?rt ORDER BY ?v ?rt LIMIT ${PAGE} OFFSET ${offset}`);
    for (const b of rows) {
      const v = b.v.value;
      const rt = String(b.rt.value).trim().toLowerCase();
      if (!RT_OK.test(rt)) continue;
      const cur = out.get(v) || { paths: new Set(), label: null, year: null };
      cur.paths.add(rt);
      cur.label = cur.label || (b.label && b.label.value) || null;
      const y = b.year ? parseInt(b.year.value, 10) : null;
      if (y && (!cur.year || y < cur.year)) cur.year = y;
      out.set(v, cur);
    }
    console.log(`  ${nome}: ${out.size} títulos (offset ${offset})`);
    if (rows.length < PAGE) break;
    await sleep(1500);
  }
  return out;
}

const entrada = (e) => [[...e.paths].join("|"), e.label, e.year || null];

function gravar(arquivo, obj) {
  const dir = path.join(__dirname, "..", "extension", "data");
  fs.mkdirSync(dir, { recursive: true });
  const sorted = Object.fromEntries(Object.entries(obj).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(path.join(dir, arquivo), JSON.stringify(sorted));
  console.log(`gravado extension/data/${arquivo}: ${Object.keys(sorted).length} entradas`);
}

(async () => {
  const nf = {};
  for (const [v, e] of await coletar("P1874", "Netflix")) if (/^\d{4,}$/.test(v)) nf[v] = entrada(e);
  gravar("nf-map.json", nf);

  const dp = {};
  for (const [v, e] of await coletar("P13902", "Disney+ (entity)")) {
    const id = v.replace(/^entity-/, "");
    if (/^[0-9a-f-]{8,}$/i.test(id)) dp[`e:${id}`] = entrada(e);
  }
  for (const [prop, pre] of [["P7595", "m"], ["P7596", "s"]]) {
    for (const [v, e] of await coletar(prop, `Disney+ (${pre})`)) if (/^[0-9a-zA-Z]{8,}$/.test(v)) dp[`${pre}:${v}`] = entrada(e);
  }
  gravar("dp-map.json", dp);
})().catch((e) => {
  console.error("Falhou:", e.message);
  process.exit(1);
});
