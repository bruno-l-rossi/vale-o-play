// Testes do content script com jsdom (DOM no formato real de out/2026).
// Rodar: npm install (uma vez, pelo jsdom) e npm test, na raiz do projeto.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const EXT = path.join(__dirname, "..", "..", "extension");
const SRC = fs.readFileSync(path.join(EXT, "content", "content.js"), "utf8");
const ICONS_SRC = fs.readFileSync(path.join(EXT, "icons", "icons.js"), "utf8");
const windows = [];
test.after(() => windows.forEach((w) => w.close()));

const SCORES = {
  "Genie, Make a Wish": { source: "rt", critics: 75, audience: 67, url: "https://rt/genie", match: "Genie, Make a Wish (2025)" },
  "Stranger Things": { source: "rt", critics: 91, audience: 92, url: "https://rt/st", match: "Stranger Things (2016)" },
  "Breaking Bad": { source: "rt", critics: 96, audience: 97, url: "https://rt/bb" },
  "Beleza Fatal": { source: "imdb", rating: 7.8, url: "https://imdb/bf" },
  Dark: { source: "rt", critics: 95, audience: 94 },
  "Family Guy": { source: "rt", critics: null, audience: 65, url: "https://rt/fg" },
  "O Rei do Pedaço": { source: "tmdb", rating: 7.4, url: "https://tmdb/k" },
  "Os Simpsons": { source: "rt", critics: 85, audience: 76, url: "https://rt/simpsons" },
  Futurama: { source: "rt", critics: 40, audience: 85 },
};

async function setup(url, html, { settings = {}, scores = SCORES, reply = null, local = {} } = {}) {
  const dom = new JSDOM(`<!doctype html><html><head><title>Netflix</title></head><body>${html}</body></html>`, {
    url,
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const { window } = dom;
  windows.push(window);
  const asked = [];
  const syncListeners = [];
  const saved = [];
  window.IntersectionObserver = class {
    constructor(cb) { this.cb = cb; }
    observe(el) { setTimeout(() => this.cb([{ isIntersecting: true, target: el }]), 0); }
    unobserve() {}
    disconnect() {}
  };
  window.chrome = {
    runtime: {
      lastError: null,
      onMessage: { addListener(fn) { window.__onMessage = fn; } },
      sendMessage(msg, cb) {
        asked.push(msg);
        if (msg.type && msg.type !== "getScore") return setTimeout(() => cb({ ok: true }), 1);
        setTimeout(() => cb(reply ? reply(msg) : { ok: true, value: scores[msg.title] || null }), 5);
      },
    },
    storage: {
      sync: {
        get(defaults, cb) { setTimeout(() => cb({ ...defaults, ...settings }), 0); },
        set(values, cb) { saved.push(values); cb && cb(); },
        remove(k, cb) { cb && cb(); },
      },
      local: {
        get(k, cb) { setTimeout(() => cb({ ...local }), 0); },
        set(values, cb) { Object.assign(local, values); saved.push(values); cb && cb(); },
      },
      onChanged: { addListener(fn) { syncListeners.push(fn); } },
    },
  };
  window.open = (u) => (window.__opened = u);
  window.eval(ICONS_SRC);
  window.eval(SRC);
  await settle();
  const changeSettings = async (changes) => {
    const c = {};
    for (const [k, v] of Object.entries(changes)) c[k] = { newValue: v };
    syncListeners.forEach((fn) => fn(c, "sync"));
    await settle();
  };
  const changeLocal = async (changes) => {
    const c = {};
    for (const [k, v] of Object.entries(changes)) c[k] = { newValue: v };
    syncListeners.forEach((fn) => fn(c, "local"));
    await settle(1800);
  };
  return { window, doc: window.document, asked, saved, changeSettings, changeLocal, settle };
}

const settle = (ms = 450) => new Promise((r) => setTimeout(r, ms));
// texto das partes do badge/linha, separadas por espaço (o espaçamento visual é CSS)
const EMOJI = { fresh: "🍅", rotten: "🟢", popcorn: "🍿", spilled: "🥤", trophy: "🏆" };
const partsText = (el) =>
  el
    ? [...el.querySelectorAll(".vop-part")]
        .map((p) => `${EMOJI[p.querySelector("svg")?.dataset.icon] || ""} ${p.textContent}`.trim())
        .join(" ")
    : null;
const badgeText = (el) => partsText(el?.querySelector(".vop-badge")) ?? null;

// ---------------- Netflix ----------------

const NETFLIX_2026 = `
<div class="billboard-row"><div class="billboard"><a href="/watch/80057281"><button aria-label="Assistir">Assistir</button></a><img src="hero.jpg"></div></div>
<header><a href="/browse/my-list">Minha lista</a><a href="/title/80057281">Stranger Things</a></header>
<div class="lolomoRow">
  <div class="slider-item"><a id="c1" href="/browse?jbv=81748484" tabindex="0" aria-label="Genie, Make a Wish" data-uia="standard-card"><div><div><img alt="" src="x.webp"></div></div></a></div>
  <div class="slider-item"><a id="c2" href="/browse?jbv=80057281" aria-label="Stranger Things" data-uia="ranked-card"><img alt="" src="y.webp"></a></div>
  <div class="slider-item"><a id="c3" href="/browse?jbv=81111111" aria-label="Beleza Fatal" data-uia="progress-card"><img alt="" src="z.webp"></a></div>
  <div class="slider-item"><a id="c4" href="/browse?jbv=82222222" aria-label="Título Sem Nota" data-uia="standard-card"><img alt="" src="w.webp"></a></div>
  <div class="slider-item"><a id="c5" href="/browse?jbv=83333333" aria-label="Carregando" data-uia="standard-card"></a></div>
</div>`;

const NETFLIX_LEGACY = `
<div class="title-card-container"><div class="title-card" id="legacy"><div class="ptrack-content">
  <a href="/watch/70143836?tctx=0" aria-label="Breaking Bad" class="slider-refocus">
    <div class="boxart-size-16x9 boxart-container"><img class="boxart-image" src="b.jpg" alt="Breaking Bad">
      <div class="fallback-text-container"><p class="fallback-text">Breaking Bad</p></div></div>
  </a></div></div></div>`;

test("Netflix 2026: badge em cada card standard/ranked/progress, nada no billboard/header", async () => {
  const { doc, asked } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  assert.equal(badgeText(doc.getElementById("c1")), "🍅 75% 🍿 67%");
  assert.equal(badgeText(doc.getElementById("c2")), "🏆 🍅 91% 🍿 92%");
  assert.equal(badgeText(doc.getElementById("c3")), "IMDb 7,8");
  assert.equal(badgeText(doc.getElementById("c4")), null); // sem nota: sem badge
  assert.equal(doc.querySelectorAll(".vop-badge").length, 3);
  assert.equal(doc.querySelector(".billboard .vop-badge"), null);
  assert.equal(doc.querySelector("header .vop-badge"), null);
  const titles = asked.map((m) => m.title).sort();
  assert.deepEqual(titles, ["Beleza Fatal", "Genie, Make a Wish", "Stranger Things", "Título Sem Nota"]);
  // o card do aclamado ganha a classe dourada; o badge tem dica da fonte
  const top = doc.querySelector("#c2 .vop-badge");
  assert.ok(top.classList.contains("vop-top"));
  assert.match(top.getAttribute("aria-label"), /Rotten Tomatoes, Stranger Things \(2016\)/);
  assert.equal(top.getAttribute("role"), "button");
});

test("Netflix: clique no badge abre a fonte e não deixa o clique cair no card", async () => {
  const { window, doc } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  let cardClicked = false;
  doc.getElementById("c1").addEventListener("click", () => (cardClicked = true));
  doc.querySelector("#c1 .vop-badge").dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  assert.equal(window.__opened, "https://rt/genie");
  assert.equal(cardClicked, false);
});

test("Netflix legado (.title-card): badge dentro da capa", async () => {
  const { doc } = await setup("https://www.netflix.com/browse", NETFLIX_LEGACY);
  const box = doc.querySelector("#legacy .boxart-container");
  assert.equal(badgeText(box), "🏆 🍅 96% 🍿 97%");
  assert.equal(doc.querySelectorAll(".vop-badge").length, 1, "card + link interno não duplicam badge");
});

test("Netflix: card carregado depois (lazy) e card reciclado com outro título", async () => {
  const { doc, settle } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  // lazy: a imagem chega depois
  const c5 = doc.getElementById("c5");
  c5.setAttribute("aria-label", "Dark");
  c5.innerHTML = '<img alt="" src="d.webp">';
  await settle();
  assert.equal(badgeText(c5), "🏆 🍅 95% 🍿 94%");
  // reciclagem: o mesmo <a> passa a mostrar outro título
  const c1 = doc.getElementById("c1");
  c1.setAttribute("href", "/browse?jbv=70143836");
  c1.setAttribute("aria-label", "Breaking Bad");
  await settle();
  assert.equal(badgeText(c1), "🏆 🍅 96% 🍿 97%");
  assert.equal(c1.querySelectorAll(".vop-badge").length, 1);
});

test("Netflix: modal de detalhe (?jbv=) ganha linha de notas antes da sinopse; títulos semelhantes ganham badge", async () => {
  const html = `${NETFLIX_2026}
  <div class="previewModal--container detail-modal" data-uia="previewModal--container" role="dialog">
    <div class="previewModal--player_container"><img class="previewModal--player-titleTreatment-logo" data-uia="previewModal--player-titleTreatment-logo" alt="Stranger Things"></div>
    <div class="previewModal--detailsMetadata" data-uia="previewModal--detailsMetadata">
      <div class="videoMetadata--container" data-uia="videoMetadata--container">2016 · 4 temporadas · 16+</div>
      <p class="preview-modal-synopsis" data-uia="preview-modal-synopsis">Quando um garoto desaparece...</p>
    </div>
    <div class="moreLikeThis--container"><div class="titleCard--container"><a href="/watch/80100172" aria-label="Dark"><img src="d.jpg"></a></div></div>
  </div>`;
  const { doc, asked } = await setup("https://www.netflix.com/browse?jbv=80057281", html);
  const row = doc.querySelector(".vop-inline");
  assert.ok(row, "linha de notas criada");
  assert.equal(row.nextElementSibling.className, "preview-modal-synopsis");
  assert.equal(partsText(row), "🏆 🍅 91% 🍿 92%");
  assert.equal(badgeText(doc.querySelector(".moreLikeThis--container .titleCard--container")), "🏆 🍅 95% 🍿 94%");
  assert.equal(doc.querySelectorAll(".moreLikeThis--container .vop-badge").length, 1, "card + link interno: um badge só");
  const detailAsk = asked.find((m) => m.priority === "high");
  assert.deepEqual({ title: detailAsk.title, year: detailAsk.year, mediaType: detailAsk.mediaType }, { title: "Stranger Things", year: 2016, mediaType: "tv" });
});

test("Netflix: mini-modal do hover sem logo usa o nome do card pelo ID e fica compacto", async () => {
  const html = `${NETFLIX_2026}
  <div class="previewModal--container mini-modal" data-uia="previewModal--container">
    <div class="previewModal--player_container"><img src="p.jpg"></div>
    <div class="previewModal--info">
      <div class="buttonControls--container" data-uia="mini-modal-controls"><a href="/watch/81748484" aria-label="Assistir"></a></div>
      <div class="videoMetadata--container" data-uia="videoMetadata--container">16+ · 1 temporada</div>
    </div>
  </div>`;
  const { doc } = await setup("https://www.netflix.com/browse", html);
  const row = doc.querySelector(".previewModal--info .vop-inline");
  assert.ok(row);
  assert.ok(row.classList.contains("vop-compact"));
  assert.equal(row.previousElementSibling.className, "videoMetadata--container");
  assert.equal(partsText(row), "🍅 75% 🍿 67%");
});

test("Netflix: player (/watch) não varre; preferências mudam badge, filtro e liga/desliga", async () => {
  const idle = await setup("https://www.netflix.com/watch/80057281", NETFLIX_2026);
  assert.equal(idle.asked.length, 0);

  const { doc, changeSettings } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  await changeSettings({ badgeSize: "large", badgePosition: "bottom-right" });
  const b = doc.querySelector("#c2 .vop-badge");
  assert.ok(b.classList.contains("vop-size-large") && b.classList.contains("vop-pos-bottom-right"));
  assert.ok(b.classList.contains("vop-top") && b.classList.contains("vop-clickable"));

  await changeSettings({ dimThreshold: "80" });
  assert.ok(doc.getElementById("c1").classList.contains("vop-dim")); // 75 < 80
  assert.ok(!doc.getElementById("c2").classList.contains("vop-dim")); // 91
  assert.ok(doc.getElementById("c3").classList.contains("vop-dim")); // IMDb 7,8 -> 78

  await changeSettings({ enableNetflix: false });
  assert.equal(doc.querySelectorAll(".vop-badge, .vop-inline, .vop-dim").length, 0);
  await changeSettings({ enableNetflix: true });
  assert.equal(doc.querySelectorAll(".vop-badge").length, 3);
});

// ---------------- Disney+ ----------------

const DISNEY_TILES = `
<nav data-testid="nav"><a href="/pt-br/browse/entity-aaaaaaaa-0000-0000-0000-000000000000" aria-label="Início"><img alt="Disney+ Logo"></a></nav>
<div data-testid="set">
  <a id="d1" data-item-id="x1" href="/pt-br/browse/entity-3c3c0f8b-7366-4d15-88ab-18050285978e" aria-label="Family Guy. Selecione para ver detalhes." class="underline relative block"><div><img alt="Family Guy" src="fg.jpg"></div></a>
  <a id="d2" href="/pt-br/browse/entity-52b8dd8a-eff2-4ed2-9b8d-7c0039df1c53" aria-label="O Rei do Pedaço" class="underline"><img alt="thumbnail - O Rei do Pedaço" src="k.jpg"></a>
  <a id="d3" href="/pt-br/browse/entity-85bf4cc1-cd8b-4469-ad87-7289217a0b74"><figure><img alt="thumbnail - Futurama" src="f.jpg"></figure></a>
  <a id="brand" href="/pt-br/browse/entity-bbbbbbbb-0000-0000-0000-000000000000" aria-label="Pixar"><img alt="Pixar" src="p.jpg"></a>
</div>`;

test("Disney+: tiles (logado e público), sem marcas nem menu", async () => {
  const { doc, asked } = await setup("https://www.disneyplus.com/pt-br/home", DISNEY_TILES);
  assert.equal(badgeText(doc.getElementById("d1")), "🍿 65%");
  assert.equal(badgeText(doc.getElementById("d2")), "TMDB 7,4");
  assert.equal(badgeText(doc.getElementById("d3")), "🟢 40% 🍿 85%");
  assert.equal(badgeText(doc.getElementById("brand")), null);
  assert.equal(doc.querySelector("nav .vop-badge"), null);
  assert.deepEqual(asked.map((m) => m.title).sort(), ["Family Guy", "Futurama", "O Rei do Pedaço"]);
});

test("Disney+: página de detalhe (/browse/entity-) ganha a linha após os metadados", async () => {
  const html = `
  <main>
    <section data-testid="hero">
      <div data-testid="details-page-background-image"><img alt="Os Simpsons" src="bg.jpg"></div>
      <img alt="Os Simpsons" src="logo.png">
      <div data-testid="masthead-metadata"><span>1989 – 2025</span> • <span>38 temporadas</span> <span>Comédia, Animação</span></div>
      <a data-testid="details-signup-cta" href="/pt-br/sign-up">Assinar</a>
    </section>
    <section data-testid="detail"><div><h1 data-testid="content-title">Os Simpsons</h1></div>
      <div data-testid="details-metadata">...</div></section>
    <div data-testid="you-may-also-like">${DISNEY_TILES}</div>
  </main>`;
  const { doc, asked } = await setup("https://www.disneyplus.com/pt-br/browse/entity-cac75c8f-a9e2-4d95-ac73-1cf1cc7b9568", html);
  const row = doc.querySelector(".vop-inline");
  assert.ok(row);
  assert.equal(row.previousElementSibling.getAttribute("data-testid"), "masthead-metadata");
  assert.equal(partsText(row), "🍅 85% 🍿 76%");
  const detailAsk = asked.find((m) => m.priority === "high");
  assert.deepEqual({ t: detailAsk.title, y: detailAsk.year, m: detailAsk.mediaType }, { t: "Os Simpsons", y: 1989, m: "tv" });
  assert.equal(doc.querySelector('[data-testid="hero"] .vop-badge'), null);
  assert.equal(doc.querySelectorAll('[data-testid="you-may-also-like"] .vop-badge').length, 3);
});

test("Disney+: sem h1 nem metadados, o nome vem do título da aba", async () => {
  const { doc, asked } = await setup(
    "https://www.disneyplus.com/browse/entity-cac75c8f-a9e2-4d95-ac73-1cf1cc7b9568",
    `<main><section data-testid="hero"><div>poster</div></section></main>`
  );
  doc.title = "Assistir a Os Simpsons | Disney+";
  await new Promise((r) => setTimeout(r, 5600)); // espera a rede de segurança (5s)
  assert.ok(asked.some((m) => m.title === "Os Simpsons" && m.priority === "high"));
  assert.ok(doc.querySelector('[data-testid="hero"] > .vop-inline'));
});

test("Netflix pública (sem login): \"Go to Nome\" e capa em background-image", async () => {
  const html = `<div data-uia="more-like-this"><ul>
    <li><a id="p1" href="https://www.netflix.com/title/80100172" data-uia="titleId-80100172" aria-label="Go to Dark"><div><span style="background-image:url(x.webp)"></span>Dark</div></a></li>
  </ul></div>`;
  const { doc, asked } = await setup("https://www.netflix.com/br/title/80057281", html);
  assert.deepEqual(asked.map((m) => m.title), ["Dark"]);
  assert.equal(badgeText(doc.getElementById("p1")), "🏆 🍅 95% 🍿 94%");
});

test("nota de críticos vinda da média das temporadas: asterisco e dica explicando", async () => {
  const scores = {
    "Os Simpsons": { source: "rt", critics: 85, audience: 76, criticsSeasons: { rated: 21, total: 38 }, url: "https://rt/s" },
    NCIS: { source: "rt", critics: 95, audience: 95, criticsSeasons: { rated: 1, total: 24 }, url: "https://rt/n" },
  };
  const html = `<div class="row">
    <div class="slider-item"><a id="s1" href="/browse?jbv=1" aria-label="Os Simpsons" data-uia="standard-card"><img alt="" src="a.webp"></a></div>
    <div class="slider-item"><a id="s2" href="/browse?jbv=2" aria-label="NCIS" data-uia="standard-card"><img alt="" src="b.webp"></a></div>
  </div>`;
  const { doc } = await setup("https://www.netflix.com/browse", html, { scores });
  const crit = doc.querySelector("#s1 .vop-part");
  assert.equal(partsText(doc.querySelector("#s1 .vop-badge")).split(" 🍿")[0], "🍅 85%*");
  assert.equal(crit.dataset.tip, "Críticos: média das 21 temporadas com nota no RT (de 38)");
  const one = doc.querySelector("#s2 .vop-badge");
  assert.equal(one.querySelector(".vop-part").dataset.tip, "Críticos: só 1 das 24 temporadas tem nota no RT");
  assert.ok(!one.classList.contains("vop-top"), "uma temporada só não dá troféu");
});

test("Netflix manda o código do título junto com o nome; Disney+ não", async () => {
  const nf = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  const genie = nf.asked.find((m) => m.title === "Genie, Make a Wish");
  assert.equal(genie.nfId, "81748484");
  assert.equal(genie.site, "netflix");
  const dp = await setup("https://www.disneyplus.com/pt-br/home", DISNEY_TILES);
  assert.ok(dp.asked.every((m) => !m.nfId && m.dpId && m.site === "disney"));
  assert.equal(dp.asked.find((m) => m.title === "Family Guy").dpId, "3c3c0f8b-7366-4d15-88ab-18050285978e");
});

test("site desconhecido: script não faz nada", async () => {
  const { doc, asked } = await setup("https://example.com/", NETFLIX_2026);
  assert.equal(asked.length, 0);
  assert.equal(doc.querySelectorAll(".vop-badge").length, 0);
});

// ---------------- v4.0: cartão, esconder, corrigir, filtro, billboard ----------------

const openCardOf = async (window, doc, sel) => {
  doc.querySelector(sel).dispatchEvent(new window.MouseEvent("mouseenter", { bubbles: false }));
  await settle(300);
  return doc.querySelector(".vop-card");
};
const cardBtn = (doc, text) => [...doc.querySelectorAll(".vop-card-btn")].find((b) => b.textContent.includes(text));

test("cartão de origem: abre no hover com a fonte e as ações; Esc/saída fecha", async () => {
  const { window, doc } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  const card = await openCardOf(window, doc, "#c1 .vop-badge");
  assert.ok(card, "cartão aberto");
  assert.match(card.textContent, /Rotten Tomatoes/);
  assert.match(card.textContent, /Genie, Make a Wish \(2025\)/);
  for (const t of ["Abrir no Rotten Tomatoes", "Corrigir pelo link do RT", "Esconder nota deste título", "Nota errada? Avisar"]) {
    assert.ok(cardBtn(doc, t), t);
  }
  doc.querySelector("#c1 .vop-badge").dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(doc.querySelector(".vop-card"), null);
});

test("esconder nota deste título: some o badge e grava a chave pelo ID do serviço", async () => {
  const { window, doc, saved } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  await openCardOf(window, doc, "#c1 .vop-badge");
  cardBtn(doc, "Esconder nota").click();
  await settle(1800);
  assert.equal(JSON.stringify(saved.at(-1)["vop:hidden"]), JSON.stringify(["nf:81748484"]));
  assert.equal(doc.querySelector("#c1 .vop-badge"), null);
  assert.ok(doc.querySelector("#c2 .vop-badge"), "os outros seguem");
});

test("corrigir pelo link do RT: manda setOverride com o caminho; link inválido é recusado", async () => {
  const { window, doc, asked } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  let alerted = null;
  window.alert = (m) => (alerted = m);
  window.prompt = () => "https://www.rottentomatoes.com/tv/genie_make_a_wish?x=1";
  await openCardOf(window, doc, "#c1 .vop-badge");
  cardBtn(doc, "Corrigir").click();
  const ovr = asked.find((m) => m.type === "setOverride");
  assert.equal(ovr.path, "tv/genie_make_a_wish");
  assert.equal(ovr.nfId, "81748484");
  const n = asked.length;
  window.prompt = () => "https://example.com/x";
  await openCardOf(window, doc, "#c1 .vop-badge");
  cardBtn(doc, "Corrigir").click();
  assert.ok(alerted, "avisou que não reconheceu");
  assert.equal(asked.length, n, "nada enviado");
});

test("filtro: nota usada, esconder em vez de esmaecer e títulos sem nota", async () => {
  const { doc, changeSettings } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  await changeSettings({ dimThreshold: "70", dimMetric: "audience", dimAction: "hide" });
  assert.ok(doc.getElementById("c1").classList.contains("vop-hide")); // audiência 67 < 70
  assert.ok(!doc.getElementById("c2").classList.contains("vop-hide")); // 92
  assert.ok(!doc.getElementById("c4").classList.contains("vop-hide"), "sem nota não é filtrado por padrão");
  await changeSettings({ dimUnrated: true, dimAction: "dim" });
  assert.ok(doc.getElementById("c4").classList.contains("vop-dim"), "agora sem nota também");
  assert.ok(!doc.getElementById("c1").classList.contains("vop-hide"));
  await changeSettings({ dimMetric: "min", dimThreshold: "70", dimUnrated: false });
  assert.ok(doc.getElementById("c1").classList.contains("vop-dim")); // min(75,67)
  assert.ok(!doc.getElementById("c2").classList.contains("vop-dim")); // min(91,92)
});

test("mostrar traço quando não há nota; nota que muda em segundo plano atualiza a tela", async () => {
  const live = { ...SCORES };
  const { doc, asked, changeSettings, changeLocal } = await setup("https://www.netflix.com/browse", NETFLIX_2026, { scores: live });
  assert.equal(doc.querySelector("#c4 .vop-badge"), null);
  await changeSettings({ showMissing: true });
  await settle(1800);
  assert.ok(doc.querySelector("#c4 .vop-state.vop-none"), "traço no sem nota");
  live["Título Sem Nota"] = { source: "rt", critics: 88, audience: 90, url: "https://rt/new" };
  const n = asked.length;
  await changeLocal({ "vop:updatedAt": Date.now() });
  assert.ok(asked.length > n, "refez os pedidos");
  assert.equal(badgeText(doc.getElementById("c4")), "🍅 88% 🍿 90%");
  assert.equal(doc.querySelector("#c4 .vop-state"), null, "o traço some");
});

test("reserva provisória: badge translúcido e explicação no cartão", async () => {
  const reply = () => ({ ok: true, value: { source: "imdb", rating: 8.1, url: "https://imdb/x" }, provisional: true, miss: "transient" });
  const { window, doc } = await setup("https://www.netflix.com/browse", NETFLIX_2026, { reply });
  const b = doc.querySelector("#c1 .vop-badge");
  assert.ok(b.classList.contains("vop-provisional"));
  const card = await openCardOf(window, doc, "#c1 .vop-badge");
  assert.match(card.textContent, /Provisório/);
  assert.match(card.textContent, /não respondeu/);
});

test("Netflix: billboard do topo ganha a linha de notas antes da sinopse", async () => {
  const html = `<div class="billboard-row"><div class="billboard" data-uia="our-billboard">
    <img class="title-logo" alt="Stranger Things" src="logo.png">
    <p class="synopsis">Quando um garoto desaparece...</p>
    <a href="/watch/80057281">Assistir</a><img src="hero.jpg"></div></div>`;
  const { doc, asked } = await setup("https://www.netflix.com/browse", html);
  const row = doc.querySelector(".billboard .vop-inline");
  assert.ok(row, "linha criada no billboard");
  assert.equal(row.nextElementSibling.className, "synopsis");
  assert.equal(partsText(row), "🏆 🍅 91% 🍿 92%");
  assert.equal(doc.querySelectorAll(".billboard .vop-badge").length, 0, "o billboard não vira card");
  assert.ok(asked.some((m) => m.title === "Stranger Things" && m.nfId === "80057281" && m.priority === "high"));
});

test("Netflix: billboard sem título ou sem âncora não faz nada nem quebra", async () => {
  const { doc, asked } = await setup(
    "https://www.netflix.com/browse",
    `<div class="billboard" data-uia="our-billboard"><a href="/watch/1"></a><img src="hero.jpg"></div>`
  );
  assert.equal(doc.querySelectorAll(".vop-inline, .vop-badge").length, 0);
  assert.equal(asked.length, 0);
});

// ---------------- v5: formatos reais de dez/2026 ----------------

const DISNEY_GRID_2026 = `
<div data-testid="set"><section data-testid="set-section"><div data-testid="set-grid"><div>
  <a id="g1" data-testid="set-item" data-item-id="i1" href="/pt-br/browse/entity-11111111-1111-1111-1111-111111111111" aria-label="Moana Selecione para exibir detalhes sobre este título."><div data-testid="set-item-tile"><img alt="" src="m.jpg"></div></a>
  <a id="g2" data-testid="set-item" data-item-id="i2" href="/pt-br/browse/entity-22222222-2222-2222-2222-222222222222" aria-label="Selo de novo filme Primavera Selecione para exibir detalhes sobre este título."><img alt="" src="p.jpg"></a>
  <a id="g3" data-testid="set-item" data-item-id="i3" href="/pt-br/browse/entity-33333333-3333-3333-3333-333333333333" aria-label="Número 4 Hulu Original Series Nova temporada Only Murders in the Building Lançamento em 2021. Gênero Drama, Mistério. Selecione para exibir detalhes sobre este título."><img alt="" src="o.jpg"><img alt="A14" src="r.png"></a>
  <a id="g4" data-testid="set-item" data-item-id="i4" href="/pt-br/browse/entity-44444444-4444-4444-4444-444444444444" aria-label="Os Simpsons: O Filme Classificação 12 Lançamento em 2007. Gênero Ação e aventura, Comédia. Selecione para exibir detalhes sobre este título."><img alt="" src="s.jpg"><img alt="12" src="r.png"></a>
  <a id="ep" data-testid="set-item" href="/pt-br/play/55555555-5555-5555-5555-555555555555" aria-label="Temporada 1 Episódio 1, O Prêmio de Natal O bônus anual é cancelado. Classificação L Selecione para assistir."><img alt="" src="e.jpg"></a>
  <a id="live" data-testid="set-item" href="/pt-br/browse/entity-66666666-6666-6666-6666-666666666666" aria-label="AO VIVO Começou há 37 minutos Steelers x Jaguars ESPN 2 NFL Lançamento em 2026. Choose Feed Entry"><img alt="" src="l.jpg"></a>
  <a id="pl" data-testid="set-item" href="/pt-br/play" aria-label="Os Simpsons no Natal Classificação 12 Playlist Selecione para assistir."><img alt="" src="pl.jpg"></a>
  <a id="sport" data-testid="set-item" href="/pt-br/browse/entity-77777777-7777-7777-7777-777777777777" aria-label="Futebol"><img alt="" src="fb.jpg"></a>
  <a id="cw" data-testid="set-item" href="/pt-br/play/88888888-8888-8888-8888-888888888888" aria-label="Bob's Burgers Temporada 3 Episódio 2, Barras de Chocolate Restam 22 minutos"><img alt="" src="bb.jpg"></a>
</div></div></section></div>`;

test("Disney+ 2026: grade sem alt lê o nome do aria-label (selo, marca, classificação, ano) e pula o que não é título", async () => {
  const scores = {
    Moana: { source: "rt", critics: 95, audience: 89 },
    Primavera: { source: "rt", critics: 80, audience: 70 },
    "Only Murders in the Building": { source: "rt", critics: 98, audience: 90 },
    "Os Simpsons: O Filme": { source: "rt", critics: 88, audience: 76 },
    "Bob's Burgers": { source: "rt", critics: 97, audience: 84 },
  };
  const { doc, asked } = await setup("https://www.disneyplus.com/pt-br/browse/movies", DISNEY_GRID_2026, { scores });
  const byTitle = Object.fromEntries(asked.filter((m) => m.type === "getScore").map((m) => [m.title, m]));
  assert.deepEqual(Object.keys(byTitle).sort(), ["Bob's Burgers", "Moana", "Only Murders in the Building", "Os Simpsons: O Filme", "Primavera"]);
  assert.deepEqual([byTitle.Primavera.mediaType, byTitle.Primavera.year], ["movie", null]);
  assert.deepEqual([byTitle["Only Murders in the Building"].mediaType, byTitle["Only Murders in the Building"].year], ["tv", 2021]);
  assert.equal(byTitle["Os Simpsons: O Filme"].year, 2007);
  assert.equal(byTitle["Os Simpsons: O Filme"].dpId, "44444444-4444-4444-4444-444444444444");
  assert.equal(byTitle["Bob's Burgers"].mediaType, "tv");
  assert.equal(byTitle["Bob's Burgers"].dpId, null, "continuar assistindo: o id do /play é do episódio");
  for (const id of ["ep", "live", "pl", "sport"]) assert.equal(doc.querySelector(`#${id} .vop-badge`), null, id);
  assert.equal(badgeText(doc.getElementById("g4")), "🍅 88% 🍿 76%");
});

test("Disney+ 2026: carrossel do topo usa o nome que outro card deu pro mesmo id (o aria-label cola o slogan)", async () => {
  const html = `
  <div data-testid="hero-carousel-shelf-item"><a id="hero" data-testid="set-item" href="/pt-br/browse/entity-99999999-9999-9999-9999-999999999999" aria-label="Percy Jackson e os Olimpianos Assista aos dois episódios finais Selo de final da temporada Lançamento em 2023. Selecione para exibir detalhes sobre este título."><img alt="" src="h.jpg"><img alt="A12" src="r.png"></a></div>
  <div data-testid="set-shelf-item"><a id="row" data-testid="set-item" href="/pt-br/browse/entity-99999999-9999-9999-9999-999999999999" aria-label="Selo de final da temporada Percy Jackson e os Olimpianos Disney+ Original Selecione para exibir detalhes sobre este título."><img alt="Percy Jackson e os Olimpianos" src="c.jpg"></a></div>`;
  const scores = { "Percy Jackson e os Olimpianos": { source: "rt", critics: 97, audience: 80 } };
  const { doc, asked } = await setup("https://www.disneyplus.com/pt-br/home", html, { scores });
  await settle(1500);
  assert.ok(asked.every((m) => !/Assista aos/.test(m.title || "")), "slogan não vira nome");
  assert.equal(badgeText(doc.getElementById("row")), "🍅 97% 🍿 80%");
  assert.equal(badgeText(doc.getElementById("hero")), "🍅 97% 🍿 80%");
});

test("Disney+ busca: card com capa e nome embaixo recebe o badge no quadro da capa", async () => {
  const html = `<div data-testid="set-grid"><a id="s1" data-testid="set-item" href="/pt-br/browse/entity-cac75c8f-a9e2-4d95-ac73-1cf1cc7b9568" aria-label="Os Simpsons Lançamento em 1989. Gênero Comédia, Animação. Selecione para exibir detalhes sobre este título."><div id="frame"><img id="cover" alt="" src="s.jpg"></div><div id="caption"><span>Os Simpsons</span><span>1989 • Comédia</span></div></a></div>`;
  const { window, doc } = await setup("https://www.disneyplus.com/pt-br/browse/search", html);
  // jsdom não tem layout: simula 241x200 no card e 221x124 na capa
  const box = (w, h) => () => ({ width: w, height: h, top: 0, left: 0, right: w, bottom: h, x: 0, y: 0 });
  doc.getElementById("s1").getBoundingClientRect = box(241, 200);
  doc.getElementById("frame").getBoundingClientRect = box(221, 124);
  doc.getElementById("cover").getBoundingClientRect = box(221, 124);
  doc.getElementById("caption").getBoundingClientRect = box(221, 60);
  doc.querySelectorAll(".vop-badge").forEach((b) => b.remove());
  delete doc.getElementById("s1").dataset.vopKey;
  doc.getElementById("s1").setAttribute("aria-label", doc.getElementById("s1").getAttribute("aria-label") + " ");
  await settle();
  assert.ok(doc.querySelector("#frame > .vop-badge"), "badge dentro do quadro da capa");
  assert.equal(doc.querySelector("#caption .vop-badge"), null);
  void window;
});

test("Netflix pública (/br/title, /br/browse/genre): card titleId com 'Go to Nome' e id no data-uia", async () => {
  const html = `<ul><li><a id="p1" href="https://www.netflix.com/br/title/80057281" data-uia="titleId-80057281" aria-label="Go to Stranger Things"><div><div></div><span style="background-image:url(x.jpg)"></span></div><div><p>Stranger Things</p></div></a></li></ul>`;
  const { doc, asked } = await setup("https://www.netflix.com/br/browse/genre/34399", html);
  const ask = asked.find((m) => m.type === "getScore");
  assert.deepEqual([ask.title, ask.nfId], ["Stranger Things", "80057281"]);
  assert.equal(badgeText(doc.getElementById("p1")), "🏆 🍅 91% 🍿 92%");
});

test("Netflix: card sem link usa o id do rastreio (data-ui-tracking-context)", async () => {
  const html = `<div class="title-card" id="t1"><div class="ptrack-content" data-ui-tracking-context="%7B%22video_id%22:80100172,%22row%22:0%7D"><div class="boxart-container"><img alt="Dark" src="d.jpg"></div></div></div>`;
  const { doc, asked } = await setup("https://www.netflix.com/search?q=dark", html);
  assert.equal(asked.find((m) => m.type === "getScore").nfId, "80100172");
  assert.equal(badgeText(doc.getElementById("t1")), "🏆 🍅 95% 🍿 94%");
});

test("configurações v5: só críticos, só audiência, sem reserva IMDb/TMDB e pausa", async () => {
  const { doc, changeSettings: change } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  const changeSettings = async (c) => {
    await change(c);
    await settle(1500); // o redesenho espera 1,2 s pra juntar mudanças seguidas
  };
  await changeSettings({ scores: "critics" });
  assert.equal(badgeText(doc.getElementById("c1")), "🍅 75%");
  await changeSettings({ scores: "audience" });
  assert.equal(badgeText(doc.getElementById("c1")), "🍿 67%");
  await changeSettings({ scores: "both", showFallback: false });
  assert.equal(badgeText(doc.getElementById("c3")), null, "IMDb some");
  assert.equal(badgeText(doc.getElementById("c1")), "🍅 75% 🍿 67%");
  await changeSettings({ paused: true });
  assert.equal(doc.querySelectorAll(".vop-badge").length, 0);
  await changeSettings({ paused: false, showFallback: true });
  assert.equal(doc.querySelectorAll(".vop-badge").length, 3);
});

test("só audiência num título sem audiência mostra os críticos (o card não fica vazio)", async () => {
  const scores = { ...SCORES, "Genie, Make a Wish": { source: "rt", critics: 75, audience: null } };
  const { doc } = await setup("https://www.netflix.com/browse", NETFLIX_2026, { scores, settings: { scores: "audience" } });
  assert.equal(badgeText(doc.getElementById("c1")), "🍅 75%");
});

test("lista de escondidos: migra do sync (v4) pro storage.local e respeita a lista local", async () => {
  const { doc, saved } = await setup("https://www.netflix.com/browse", NETFLIX_2026, { settings: { hidden: ["nf:81748484"] } });
  assert.equal(doc.querySelector("#c1 .vop-badge"), null);
  assert.ok(saved.some((v) => JSON.stringify(v["vop:hidden"]) === JSON.stringify(["nf:81748484"])));
  const b = await setup("https://www.netflix.com/browse", NETFLIX_2026, { local: { "vop:hidden": ["nf:80057281"] } });
  assert.equal(b.doc.querySelector("#c2 .vop-badge"), null);
  assert.ok(b.doc.querySelector("#c1 .vop-badge"));
});

test("popup pergunta o estado da aba: capas, com nota e com RT", async () => {
  const { window } = await setup("https://www.netflix.com/browse", NETFLIX_2026);
  const res = await new Promise((r) => window.__onMessage({ type: "vop:status" }, {}, r));
  assert.deepEqual(JSON.parse(JSON.stringify(res)), { ok: true, site: "netflix", enabled: true, paused: false, cards: 4, scored: 3, rt: 2 });
});

test("Disney+ carrossel sem card irmão: tira o slogan do nome; Filmes e Séries viram dica de tipo", async () => {
  const hero = (id, label) =>
    `<a data-testid="set-item" href="/pt-br/browse/entity-${id}" aria-label="${label} Selecione para exibir detalhes sobre este título."><img alt="" src="h.jpg"></a>`;
  const html = `<div data-testid="hero-carousel-shelf-item">
    ${hero("a0000000-0000-0000-0000-000000000001", "The Voice Brasil Assista à final ao vivo\nPróximo domingo às 18h Classificação 10")}
    ${hero("a0000000-0000-0000-0000-000000000002", "Only Murders in the Building Novos episódios toda terça Nova temporada Lançamento em 2021. Gênero Drama, Mistério. Hulu Original Series")}
    ${hero("a0000000-0000-0000-0000-000000000003", "Cozinhando com Bluey Todos os episódios já disponíveis Selo de nova série Lançamento em 2026. Gênero Reality.")}
    ${hero("a0000000-0000-0000-0000-000000000004", "Último Alvo Selo de novo filme Classificação 16 Lançamento em 2024. Gênero Ação e aventura, Suspense.")}
  </div>`;
  const { asked } = await setup("https://www.disneyplus.com/pt-br/home", html, { scores: {} });
  const got = asked.filter((m) => m.type === "getScore").map((m) => `${m.title}|${m.year || ""}|${m.mediaType || ""}`).sort();
  assert.deepEqual(got, ["Cozinhando com Bluey|2026|tv", "Only Murders in the Building|2021|tv", "The Voice Brasil||", "Último Alvo|2024|movie"]);

  const grid = await setup("https://www.disneyplus.com/pt-br/browse/series", DISNEY_GRID_2026, { scores: {} });
  assert.equal(grid.asked.find((m) => m.title === "Moana").mediaType, "tv", "página Séries");
});
