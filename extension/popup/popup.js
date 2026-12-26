// Popup: estado da aba atual, preferências (chrome.storage.sync), cobertura
// (vop:stats e vop:misses, via service worker) e títulos escondidos
// (chrome.storage.local, chave vop:hidden). O content script escuta
// storage.onChanged e aplica na hora, sem recarregar a página.

const DEFAULTS = {
  badgeSize: "medium",
  badgePosition: "top-left",
  showMissing: false,
  dimThreshold: "off",
  dimMetric: "auto",
  dimAction: "dim",
  dimUnrated: false,
  scores: "both",
  showFallback: true,
  paused: false,
  enableNetflix: true,
  enableDisney: true,
};
const HIDDEN_KEY = "vop:hidden";
const ISSUES_URL = "https://github.com/bruno-l-rossi/vale-o-play/issues/new";
const SITES = {
  netflix: { name: "Netflix", key: "enableNetflix", re: /^https:\/\/www\.netflix\.com\// },
  disney: { name: "Disney+", key: "enableDisney", re: /^https:\/\/www\.disneyplus\.com\// },
};

const $ = (id) => document.getElementById(id);
const statusEl = $("status");
let statusTimer = null;
let currentMisses = [];
let settings = { ...DEFAULTS };
let activeTab = null;

function flashStatus(text) {
  statusEl.textContent = text;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => (statusEl.textContent = ""), 1800);
}

function save(values) {
  Object.assign(settings, values);
  chrome.storage.sync.set(values, () => {
    flashStatus(chrome.runtime.lastError ? "Falhou, tente de novo" : "Salvo ✓");
    if ("paused" in values || "enableNetflix" in values || "enableDisney" in values) setTimeout(refreshTab, 300);
  });
}

$("version").textContent = "v" + chrome.runtime.getManifest().version;

// ---- Estado da aba ----

function siteOf(url) {
  for (const [id, s] of Object.entries(SITES)) if (s.re.test(url || "")) return { id, ...s };
  return null;
}

function setStatus(dot, title, sub, pct) {
  const t = $("statusTitle");
  t.textContent = "";
  const i = document.createElement("i");
  i.className = "dot" + (dot ? " " + dot : "");
  t.append(i, title);
  $("statusSub").textContent = sub;
  const bar = $("statusBar");
  bar.hidden = pct == null;
  if (pct != null) bar.firstElementChild.style.width = pct + "%";
}

function renderTab(site, res) {
  $("pause").textContent = settings.paused ? "Mostrar" : "Pausar";
  $("pause").classList.toggle("primary", !!settings.paused);
  if (settings.paused) {
    return setStatus("paused", "Notas pausadas", "Clique em Mostrar ou use Alt+Shift+V.", null);
  }
  if (!site) {
    return setStatus("", "Abra a Netflix ou a Disney+", "As notas aparecem nos cards, na busca e nas páginas de gênero.", null);
  }
  if (settings[site.key] === false) {
    return setStatus("", `Desligado na ${site.name}`, "Marque o site em \"Mostrar notas em\".", null);
  }
  if (!res) {
    return setStatus("", `${site.name}: recarregue a aba`, "A extensão foi instalada ou atualizada depois que a página abriu.", null);
  }
  if (!res.cards) {
    return setStatus("on", `Ativo na ${site.name}`, "Nenhuma capa nesta tela ainda. Role a página ou abra uma busca.", null);
  }
  const pct = Math.round((res.rt / res.cards) * 100);
  const other = res.scored - res.rt;
  const sub = `${res.cards} capas · ${res.rt} com RT (${pct}%)` + (other ? ` · ${other} pela reserva` : "");
  setStatus("on", `Ativo na ${site.name}`, sub, pct);
}

function refreshTab() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    activeTab = tabs && tabs[0];
    const site = siteOf(activeTab && activeTab.url);
    // sem permissão a url pode vir vazia: pergunta ao content script mesmo assim
    if (!activeTab || !activeTab.id || (activeTab.url && !site)) return renderTab(site, null);
    chrome.tabs.sendMessage(activeTab.id, { type: "vop:status" }, (res) => {
      void chrome.runtime.lastError; // aba sem content script
      const ok = res && res.ok ? res : null;
      renderTab(site || (ok && SITES[ok.site] ? { id: ok.site, ...SITES[ok.site] } : null), ok);
    });
  });
}

$("pause").addEventListener("click", () => save({ paused: !settings.paused }));

// ---- Preferências ----

function dimLabel(v) {
  return Number(v) > 0 ? `${v}%` : "Desligado";
}

function syncDim() {
  const v = settings.dimThreshold === "off" ? 0 : Number(settings.dimThreshold) || 0;
  $("dimRange").value = v;
  $("dimLabel").textContent = dimLabel(v);
  $("dimOptions").style.opacity = v ? "1" : "0.45";
}

chrome.storage.sync.get(DEFAULTS, (stored) => {
  settings = { ...DEFAULTS, ...(stored || {}) };
  for (const name of ["badgeSize", "badgePosition", "scores"]) {
    const input = document.querySelector(`input[name="${name}"][value="${settings[name]}"]`);
    if (input) input.checked = true;
  }
  for (const name of ["enableNetflix", "enableDisney", "showFallback", "showMissing", "dimUnrated"]) {
    const on = ["enableNetflix", "enableDisney", "showFallback"].includes(name) ? settings[name] !== false : !!settings[name];
    document.querySelector(`input[name="${name}"]`).checked = on;
  }
  for (const id of ["dimMetric", "dimAction"]) $(id).value = settings[id];
  syncDim();
  refreshTab();
});

document.querySelectorAll('input[type="radio"]').forEach((input) => {
  input.addEventListener("change", () => save({ [input.name]: input.value }));
});
document.querySelectorAll('input[type="checkbox"]').forEach((input) => {
  input.addEventListener("change", () => save({ [input.name]: input.checked }));
});
for (const id of ["dimMetric", "dimAction"]) {
  $(id).addEventListener("change", (e) => save({ [id]: e.target.value }));
}
$("dimRange").addEventListener("input", (e) => {
  $("dimLabel").textContent = dimLabel(e.target.value);
  $("dimOptions").style.opacity = Number(e.target.value) ? "1" : "0.45";
});
$("dimRange").addEventListener("change", (e) => {
  const v = Number(e.target.value);
  save({ dimThreshold: v > 0 ? String(v) : "off" });
});

// ---- Títulos escondidos ----

function showHidden(list) {
  const n = Array.isArray(list) ? list.length : 0;
  $("hiddenInfo").textContent = n ? `${n} título${n > 1 ? "s" : ""} com a nota escondida.` : "Nenhum.";
  $("restoreHidden").hidden = !n;
}

chrome.storage.local.get(HIDDEN_KEY, (loc) => {
  const list = (loc && loc[HIDDEN_KEY]) || [];
  // até a v4 a lista ficava no sync; o content script migra, aqui só soma
  chrome.storage.sync.get({ hidden: [] }, (old) => showHidden([...new Set([...list, ...((old && old.hidden) || [])])]));
});

$("restoreHidden").addEventListener("click", () => {
  chrome.storage.local.set({ [HIDDEN_KEY]: [] }, () => {
    chrome.storage.sync.remove("hidden");
    showHidden([]);
    flashStatus("Notas de volta ✓");
  });
});

// ---- Legenda (usa os mesmos ícones da página) ----

(function legend() {
  const items = [
    ["fresh", "Críticos 60% ou mais (fresco)"],
    ["rotten", "Críticos abaixo de 60% (podre)"],
    ["popcorn", "Audiência 60% ou mais"],
    ["spilled", "Audiência abaixo de 60%"],
    ["trophy", "Aclamado: críticos e audiência acima de 90%"],
  ];
  const box = $("legend");
  if (!window.VOPIcons) return;
  for (const [kind, text] of items) {
    box.appendChild(window.VOPIcons.make(kind));
    const t = document.createElement("span");
    t.textContent = text;
    box.appendChild(t);
  }
})();

// ---- Cobertura ----

const MISS_LABEL = {
  no_tmdb_match: "sem par no TMDB",
  rt_absent: "RT não tem",
  rt_no_score: "RT sem nota ainda",
  transient: "RT não respondeu",
  ambiguous: "ambíguo",
  override_none: "correção sem nota",
  none: "sem nota",
  reserve: "reserva",
};

function row(label, value) {
  const d = document.createElement("div");
  d.className = "stat-row";
  const a = document.createElement("span");
  a.textContent = label;
  const b = document.createElement("b");
  b.textContent = value;
  d.append(a, b);
  return d;
}

function renderStats(stats) {
  const box = $("coverage");
  const days = Object.values((stats && stats.days) || {});
  const total = days.reduce((s, d) => s + (d.n || 0), 0);
  if (!total) return;
  const sum = (key, k) => days.reduce((s, d) => s + ((d[key] && d[key][k]) || 0), 0);
  const both = days.reduce((s, d) => s + (d.both || 0), 0);
  const rt = sum("src", "rt");
  const imdb = sum("src", "imdb");
  const tmdb = sum("src", "tmdb");
  const none = sum("src", "none");
  const pct = (n) => `${Math.round((n / total) * 100)}%`;

  box.textContent = "";
  box.appendChild(row("Títulos vistos", String(total)));
  box.appendChild(row("Com nota do RT", `${rt} (${pct(rt)})`));
  const bar = document.createElement("div");
  bar.className = "bar";
  const fill = document.createElement("i");
  fill.style.width = pct(rt);
  bar.appendChild(fill);
  box.appendChild(bar);
  box.appendChild(row("Críticos e audiência", `${both} (${pct(both)})`));
  box.appendChild(row("Reserva IMDb", `${imdb} (${pct(imdb)})`));
  box.appendChild(row("Reserva TMDB", `${tmdb} (${pct(tmdb)})`));
  box.appendChild(row("Sem nota", `${none} (${pct(none)})`));

  const reasons = {};
  for (const d of days) for (const [k, v] of Object.entries(d.miss || {})) reasons[k] = (reasons[k] || 0) + v;
  const top = Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (top.length) {
    const h = document.createElement("p");
    h.className = "hint";
    h.textContent = "Por que não veio do RT: " + top.map(([k, v]) => `${MISS_LABEL[k] || k} ${v}`).join(", ") + ".";
    box.appendChild(h);
  }
}

function loadStats() {
  chrome.runtime.sendMessage({ type: "getStats" }, (res) => {
    if (chrome.runtime.lastError || !res || !res.ok) return;
    currentMisses = res.misses || [];
    renderStats(res.stats);
    $("exportMisses").hidden = !currentMisses.length;
  });
}
loadStats();

// lista pronta pra colar numa issue
$("exportMisses").addEventListener("click", async () => {
  const lines = currentMisses.map((m) => `${m.site || "?"} | ${m.title} | ${m.src} | ${m.miss || "-"}${m.id ? ` | ${m.id}` : ""}`);
  const text = `site | título | fonte | motivo | id\n${lines.join("\n")}`;
  try {
    await navigator.clipboard.writeText(text);
    flashStatus(`${lines.length} títulos copiados ✓`);
  } catch (e) {
    flashStatus("Não consegui copiar");
  }
});

// ---- Avançado ----

$("clearStats").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "clearStats" }, (res) => {
    if (!chrome.runtime.lastError && res?.ok) {
      $("coverage").innerHTML = '<p class="hint">Sem dados ainda. Navegue na Netflix ou na Disney+.</p>';
      $("exportMisses").hidden = true;
      flashStatus("Estatísticas zeradas ✓");
    }
  });
});

$("clearCache").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "clearCache" }, (res) => {
    flashStatus(!chrome.runtime.lastError && res?.ok ? "Cache limpo ✓" : "Falhou, tente de novo");
  });
});

// a issue é pública no GitHub: o corpo leva só versão e site, nada da conta
$("report").addEventListener("click", () => {
  const site = siteOf(activeTab && activeTab.url);
  const body = `Versão: ${chrome.runtime.getManifest().version}\nSite: ${site ? site.name : "-"}\n\nO que aconteceu:\n`;
  chrome.tabs.create({ url: `${ISSUES_URL}?body=${encodeURIComponent(body)}` });
});

// atalho real (o usuário pode ter trocado em chrome://extensions/shortcuts)
if (chrome.commands && chrome.commands.getAll) {
  chrome.commands.getAll((cmds) => {
    const c = (cmds || []).find((x) => x.name === "toggle-badges");
    $("shortcutInfo").textContent = c && c.shortcut ? `Atalho pra pausar: ${c.shortcut}.` : "Sem atalho definido. Configure em chrome://extensions/shortcuts.";
    if (c && c.shortcut) $("pause").title = `Atalho: ${c.shortcut}`;
  });
}
