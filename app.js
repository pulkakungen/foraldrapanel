"use strict";

/* =========================================================
   FÖRÄLDRAPANELEN
   Läser lägesbilden från varje barns worker och kan skicka
   notiser till dem. Ingen egen server: sidan pratar direkt
   med workrarna och nyckeln ligger bara i den här webbläsaren.
   ========================================================= */

const KEY_STORAGE = "foraldrapanel_key_v1";

const APPS = [
  {
    id: "sassibrass",
    child: "Sassa",
    app: "Sassibrass",
    url: "https://sassibrass-push.bella-sassibrass.workers.dev",
    site: "https://pulkakungen.github.io/Sassibrass/",
    accent: "var(--c1)",
    report: true
  },
  {
    id: "sameluren",
    child: "Samuel",
    app: "Sameluren",
    url: "https://sameluren-push.bella-sassibrass.workers.dev",
    site: "https://pulkakungen.github.io/sameluren/",
    accent: "var(--c2)",
    report: true
  },
  {
    id: "mrs-raccoon",
    child: "Emil",
    app: "Mrs Raccoon",
    url: "https://mrs-raccoon-push.bella-sassibrass.workers.dev",
    site: "https://pulkakungen.github.io/emil/",
    accent: "var(--c3)",
    report: false
  },
  {
    id: "frallan",
    child: "Olle",
    app: "Frallan",
    url: "https://frallan-push.bella-sassibrass.workers.dev",
    site: "https://pulkakungen.github.io/frallan/",
    accent: "var(--c4)",
    report: true
  }
];

// Så här visas belöningen i uppgiftslistan.
const BELONING = { food: "mat", love: "kärlek", both: "mat + kärlek", none: "inget" };

/* ---------------------------------------------------------
   Julstäd: tillfälligt, delat mellan Sassas, Olles och Emils
   appar via Sassibrass egen worker. 22-24 dec, julafton kl 17.
   Samma rum och taskId:n som i barnens appar, se Sassibrass app.js.
   --------------------------------------------------------- */
const JULSTAD_WORKER_URL = "https://sassibrass-push.bella-sassibrass.workers.dev";

function isJulstadActive(date = new Date()) {
  const start = new Date(2026, 11, 22, 0, 0, 0);
  const end = new Date(2026, 11, 24, 17, 0, 0);
  return date >= start && date <= end;
}

const JULSTAD_ROOMS = [
  { id: "vardagsrummet", title: "Vardagsrummet", emoji: "🛋️", tasks: [
    { id: "jul-plocka", emoji: "🧺", text: "Plocka undan" },
    { id: "jul-damma", emoji: "🕸️", text: "Damma, från taket och neråt" },
    { id: "jul-torka-ytor", emoji: "🧽", text: "Dammtorka och torka ytor" },
    { id: "jul-dammsuga", emoji: "🧹", text: "Dammsuga" },
    { id: "jul-moppa", emoji: "🪣", text: "Moppa golvet" },
    { id: "jul-piffa", emoji: "🛋️", text: "Piffa (vik filtar, fluffa kuddar)" },
    { id: "jul-pynta", emoji: "🎄", text: "Pynta" }
  ] },
  { id: "rosa-rummet", title: "Rosa rummet", emoji: "🌸", tasks: [
    { id: "jul-rosa-plocka", emoji: "🧺", text: "Plocka undan" },
    { id: "jul-rosa-damma", emoji: "🕸️", text: "Damma, från taket och neråt" },
    { id: "jul-rosa-bokhyllor", emoji: "📚", text: "Damma och ställ i ordning bokhyllorna" },
    { id: "jul-rosa-torka-ytor", emoji: "🧽", text: "Dammtorka och torka ytor" },
    { id: "jul-rosa-dammsuga", emoji: "🧹", text: "Dammsuga" },
    { id: "jul-rosa-moppa", emoji: "🪣", text: "Moppa golvet" },
    { id: "jul-rosa-piffa", emoji: "🛋️", text: "Piffa (vik filtar, fluffa kuddar)" },
    { id: "jul-rosa-pynta", emoji: "🎄", text: "Pynta" }
  ] },
  { id: "badrummet", title: "Badrummet", emoji: "🚿", tasks: [
    { id: "jul-bad-plocka", emoji: "🧺", text: "Plocka undan" },
    { id: "jul-bad-damma", emoji: "🕸️", text: "Damma" },
    { id: "jul-bad-silar", emoji: "🕳️", text: "Tömma silar" },
    { id: "jul-bad-matta-ut", emoji: "📤", text: "Ta ut mattan" },
    { id: "jul-bad-golv", emoji: "🧹", text: "Töm golvet" },
    { id: "jul-bad-spegel", emoji: "🪞", text: "Putsa spegel och duschdörr" },
    { id: "jul-bad-toalett", emoji: "🚽", text: "Toalett" },
    { id: "jul-bad-handfat", emoji: "🚰", text: "Handfat" },
    { id: "jul-bad-dammsuga", emoji: "🧹", text: "Dammsuga" },
    { id: "jul-bad-moppa", emoji: "🪣", text: "Moppa" },
    { id: "jul-bad-pynta", emoji: "🎄", text: "Pynta" },
    { id: "jul-bad-tillbaka", emoji: "📥", text: "Tillbaka med saker och mattan" }
  ] },
  { id: "ytterhallen", title: "Ytterhallen", emoji: "🥾", tasks: [
    { id: "jul-ytter-ut", emoji: "👟", text: "Allt ut (utomhus)" },
    { id: "jul-ytter-damma", emoji: "🕸️", text: "Damma" },
    { id: "jul-ytter-dammsuga", emoji: "🧹", text: "Dammsuga" },
    { id: "jul-ytter-moppa", emoji: "🪣", text: "Moppa" },
    { id: "jul-ytter-skor", emoji: "👞", text: "Skor och jackor i ordning" }
  ] },
  { id: "inre-hallen", title: "Inre hallen", emoji: "🚪", tasks: [
    { id: "jul-inre-plocka", emoji: "🧺", text: "Plocka undan" },
    { id: "jul-inre-damma", emoji: "🕸️", text: "Damma" },
    { id: "jul-inre-dammsuga", emoji: "🧹", text: "Dammsuga" },
    { id: "jul-inre-moppa", emoji: "🪣", text: "Moppa" },
    { id: "jul-inre-skor", emoji: "👞", text: "Ställ skorna i ordning" }
  ] },
  { id: "trappan", title: "Trappan upp till andra våningen", emoji: "🪜", tasks: [
    { id: "jul-trappa-damma", emoji: "🕸️", text: "Damma" },
    { id: "jul-trappa-dammsuga", emoji: "🧹", text: "Dammsuga" },
    { id: "jul-trappa-moppa", emoji: "🪣", text: "Moppa" }
  ] },
  { id: "koket", title: "Köket", emoji: "🍽️", tasks: [
    { id: "jul-kok-plocka", emoji: "🧺", text: "Plocka undan" },
    { id: "jul-kok-skap", emoji: "🚪", text: "Torka alla skåp" },
    { id: "jul-kok-kakel", emoji: "🧽", text: "Torka kakel och bänkar" },
    { id: "jul-kok-dammsuga", emoji: "🧹", text: "Dammsug" },
    { id: "jul-kok-moppa", emoji: "🪣", text: "Moppa" },
    { id: "jul-kok-pynta", emoji: "🎄", text: "Pynta" }
  ] },
  { id: "badrummet-uppe", title: "Badrummet där uppe", emoji: "🛁", tasks: [
    { id: "jul-baduppe-matta", emoji: "📤", text: "Ta ut mattan" },
    { id: "jul-baduppe-plocka", emoji: "🧺", text: "Plocka undan" },
    { id: "jul-baduppe-handfat", emoji: "🚰", text: "Handfat" },
    { id: "jul-baduppe-spegel", emoji: "🪞", text: "Spegel" },
    { id: "jul-baduppe-dammsuga", emoji: "🧹", text: "Dammsuga" },
    { id: "jul-baduppe-moppa", emoji: "🪣", text: "Moppa" }
  ] },
  { id: "sassas-rum", title: "Sassas rum", emoji: "🛏️", visibleFrom: new Date(2026, 11, 22, 18, 0, 0), tasks: [
    { id: "jul-sassa-plocka", emoji: "🧺", text: "Plocka undan" },
    { id: "jul-sassa-damma", emoji: "🕸️", text: "Damma" },
    { id: "jul-sassa-dammsuga", emoji: "🧹", text: "Dammsuga" },
    { id: "jul-sassa-moppa", emoji: "🪣", text: "Moppa" }
  ] }
];

let julstadData = null;

async function loadJulstad() {
  if (!isJulstadActive()) return null;
  try {
    const res = await fetch(JULSTAD_WORKER_URL + "/julstad");
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

async function toggleJulstadTask(id, wasDone) {
  const done = !wasDone;
  // optimistisk uppdatering, så det känns direkt, rättas till av svaret
  julstadData = julstadData || { done: {}, rewarded: {}, stars: 0 };
  julstadData.done = { ...julstadData.done };
  if (done) julstadData.done[id] = true;
  else delete julstadData.done[id];
  renderJulstad(julstadData);

  try {
    const res = await fetch(JULSTAD_WORKER_URL + "/julstad/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: id, done })
    });
    if (!res.ok) return;
    julstadData = await res.json();
    renderJulstad(julstadData);
  } catch (e) {
    // ingen uppkoppling, den optimistiska ändringen får stå kvar tills vidare
  }
}

function renderJulstad(data) {
  const card = document.getElementById("julstad-card");
  if (!isJulstadActive() || !data) {
    card.hidden = true;
    return;
  }
  card.hidden = false;
  julstadData = data;

  const done = data.done || {};
  const stars = data.stars || 0;
  const tomtar = Math.floor(stars / 5);
  const starsTillNext = stars % 5;

  const rooms = JULSTAD_ROOMS.filter((r) => !r.visibleFrom || new Date() >= r.visibleFrom);
  const roomsHTML = rooms
    .map((room) => {
      const doneInRoom = room.tasks.filter((t) => done[t.id]).length;
      const kvar = room.tasks.length - doneInRoom;
      const tasksHTML = room.tasks
        .map((t, i) => {
          const isDone = !!done[t.id];
          const locked = !isDone && room.tasks.slice(0, i).some((prev) => !done[prev.id]);
          return `
          <li class="julstad-task${isDone ? " done" : ""}${locked ? " locked" : ""}" data-id="${t.id}" data-done="${isDone}">
            <span class="julstad-task-check">${isDone ? "✓" : locked ? "🔒" : ""}</span>
            <span class="julstad-task-text"><span class="julstad-task-emoji">${t.emoji}</span>${t.text}</span>
          </li>`;
        })
        .join("");
      return `
        <div class="julstad-room">
          <div class="julstad-room-header">
            <span class="julstad-room-emoji">${room.emoji}</span>
            <span class="julstad-room-title">${room.title}</span>
            <span class="pill${kvar === 0 ? " on" : ""}">${kvar === 0 ? "Klart! ✓" : kvar + " kvar"}</span>
          </div>
          <ul class="julstad-task-list">${tasksHTML}</ul>
        </div>`;
    })
    .join("");

  card.innerHTML = `
    <div class="card-head">
      <span class="who">🎄 Julstäd</span>
      <span class="app">delat mellan Sassa, Olle och Emil</span>
      <span class="spacer"></span>
    </div>
    <div class="julstad-stars-row">⭐ ${stars} stjärnor samlade, ${tomtar} skumtomtar intjänade (${starsTillNext}/5 till nästa)</div>
    ${roomsHTML}
  `;

  card.querySelectorAll(".julstad-task").forEach((li) => {
    li.addEventListener("click", () => {
      if (li.classList.contains("locked")) return;
      toggleJulstadTask(li.dataset.id, li.dataset.done === "true");
    });
  });
}

let adminKey = localStorage.getItem(KEY_STORAGE) || "";
let summaries = {};

/* ---------------------------------------------------------
   Hämtning
   --------------------------------------------------------- */
function headers() {
  return adminKey ? { "X-Admin-Key": adminKey } : {};
}

async function fetchSummary(app) {
  if (!app.url) return { status: "ingen-server" };
  try {
    const res = await fetch(app.url + "/admin/summary", { headers: headers() });
    if (res.status === 401) return { status: "fel-nyckel" };
    if (!res.ok) return { status: "fel", detail: "svarade " + res.status };
    return { status: "ok", data: await res.json() };
  } catch (e) {
    return { status: "fel", detail: "gick inte att nå" };
  }
}

async function loadAll() {
  document.getElementById("updated").textContent = "Hämtar...";
  const [results, julstadData] = await Promise.all([
    Promise.all(APPS.map((a) => fetchSummary(a))),
    loadJulstad()
  ]);
  APPS.forEach((a, i) => (summaries[a.id] = results[i]));

  if (results.some((r) => r.status === "fel-nyckel")) {
    showLock("Nyckeln stämmer inte.");
    return;
  }

  renderJulstad(julstadData);
  render();
  const nu = new Date();
  document.getElementById("updated").textContent =
    "Uppdaterad " + String(nu.getHours()).padStart(2, "0") + ":" + String(nu.getMinutes()).padStart(2, "0");
}

/* ---------------------------------------------------------
   Formatering
   --------------------------------------------------------- */
function sedan(iso) {
  if (!iso) return "aldrig";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "nyss";
  if (min < 60) return min + " min sedan";
  const h = Math.round(min / 60);
  if (h < 24) return h + " h sedan";
  return Math.round(h / 24) + " dygn sedan";
}

function kortDatum(d) {
  const [, m, dag] = d.split("-");
  return dag + "/" + Number(m);
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/* ---------------------------------------------------------
   Kort per barn
   --------------------------------------------------------- */
function renderCard(app) {
  const res = summaries[app.id] || {};
  const card = el("div", "card");
  card.style.setProperty("--accent", app.accent);

  const head = el("div", "card-head");
  head.append(el("span", "who", app.child), el("span", "app", app.app), el("span", "spacer"));

  if (res.status !== "ok") {
    card.classList.add("offline");
    const text =
      res.status === "ingen-server"
        ? "Ingen server"
        : res.status === "fel-nyckel"
        ? "Fel nyckel"
        : "Når inte appen";
    head.append(el("span", "pill warn", text));
    card.append(head);
    card.append(
      el(
        "p",
        "muted small",
        app.url
          ? "Workern svarade inte: " + (res.detail || "okänt fel")
          : "Frallan sparar allt i barnets telefon och har ingen worker än, så det finns inget att visa eller skicka härifrån."
      )
    );
    return card;
  }

  const d = res.data;

  if (d.dead) head.append(el("span", "pill dead", "⚰️ Djuret har dött"));
  head.append(el("span", "pill " + (d.notifications ? "on" : "off"), d.notifications ? "Notiser på" : "Notiser av"));
  card.append(head);

  // Ett dött djur får ett eget kort. Nivå, streak och matnivåer hör till ett
  // liv som är över och skulle bara se ut som att allt rullar på.
  if (d.dead) {
    card.classList.add("is-dead");
    const banner = el("div", "grave-banner");
    banner.append(el("span", "grave-icon", "⚰️"));
    const txt = el("div", "grave-text");
    txt.append(el("strong", "", (d.petName || "Djuret") + " har dött"));
    txt.append(
      el(
        "span",
        "muted small",
        "Efter " +
          (d.deadAfterDays || 14) +
          " dagar utan ett enda besök. Appen visar en gravsten tills hen trycker på Börja om, och då startar allt från nivå ett med ett nytt djur."
      )
    );
    banner.append(txt);
    card.append(banner);

    const sista = el("div", "stats");
    sista.append(el("span", "pill", "Senast i appen: " + sedan(d.lastSyncAt)));
    if (d.level) sista.append(el("span", "pill", "Hann till nivå " + d.level));
    card.append(sista);
    card.append(renderLinks(app, d));
    return card;
  }

  // dagens läge
  const today = el("div", "today");
  const track = el("div", "track");
  const fill = el("div");
  const andel = d.totalToday ? Math.round((d.doneToday / d.totalToday) * 100) : 0;
  fill.style.width = andel + "%";
  track.append(fill);
  today.append(el("span", "count", d.doneToday + " / " + d.totalToday), track, el("span", "count", andel + "%"));
  card.append(today);

  // nyckeltal
  const stats = el("div", "stats");
  const chip = (t, cls) => stats.append(el("span", "pill" + (cls ? " " + cls : ""), t));
  chip("Senast i appen: " + sedan(d.lastSyncAt));
  if (d.petName) chip(d.petName + (d.level ? ", nivå " + d.level : ""));
  else if (d.level) chip("Nivå " + d.level);
  if (typeof d.streak === "number") chip("Streak " + d.streak);
  // Nivåerna är uppskattade från senaste synk, appen räknar ner dem i telefonen.
  const niva = (etikett, nu, vidSynk) => {
    if (typeof nu !== "number") return;
    const c = el("span", "pill" + (nu < 30 ? " warn" : ""), etikett + " " + nu + "%");
    if (typeof vidSynk === "number" && vidSynk !== nu) {
      c.title = "Uppskattat nu. Var " + vidSynk + "% vid senaste synk.";
    }
    stats.append(c);
  };
  niva("Mat", d.hunger, d.hungerAtSync);
  niva("Kärlek", d.happiness, d.happinessAtSync);
  if (d.allDoneToday) chip("Allt klart idag", "on");
  card.append(stats);

  card.append(renderAktiva(d));

  // fjorton dagar bakåt, en stapel per dag
  if (Array.isArray(d.history) && d.history.length) {
    const label = el("div", "strip-label");
    label.append(el("span", "", "Senaste 14 dagarna"), el("span", "", "andel avbockat"));
    card.append(label);

    const strip = el("div", "strip");
    d.history.forEach((dag) => {
      const wrap = el("div", "bar-wrap");
      const bar = el("div", "bar");
      const andelDag = dag.total ? dag.done / dag.total : 0;
      if (!dag.total) bar.classList.add("empty");
      bar.style.height = Math.max(4, andelDag * 100) + "%";
      wrap.append(bar);
      wrap.addEventListener("click", (e) => {
        e.stopPropagation();
        visaTooltip(wrap, dag);
      });
      strip.append(wrap);
    });
    card.append(strip);
  }

  // hela dagens lista, med det som redan är gjort
  if (Array.isArray(d.tasks) && d.tasks.length) {
    const details = el("details", "tasks");
    details.append(el("summary", "", "Hela dagens lista"));
    const ul = el("ul");
    d.tasks.forEach((t) => {
      const li = el("li", t.done ? "done" : "");
      li.append(el("span", "mark", t.done ? "✓" : "○"), el("span", "", t.text));
      ul.append(li);
    });
    details.append(ul);
    card.append(details);
  }

  // hela uppgiftslistan, grupperad per del av dagen
  if (Array.isArray(d.schedule) && d.schedule.length) {
    const details = el("details", "tasks schedule");
    details.append(el("summary", "", "Alla uppgifter (" + d.schedule.length + ")"));

    const ordning = [];
    const perSektion = new Map();
    d.schedule.forEach((rad) => {
      const namn = rad.section || "Uppgifter";
      if (!perSektion.has(namn)) {
        perSektion.set(namn, []);
        ordning.push(namn);
      }
      perSektion.get(namn).push(rad);
    });

    ordning.forEach((namn) => {
      details.append(el("h4", "sched-head", namn));
      const ul = el("ul");
      perSektion.get(namn).forEach((rad) => {
        const li = el("li", "sched-row");
        li.append(el("span", "sched-text", rad.text));
        li.append(el("span", "sched-when", rad.when || ""));
        li.append(el("span", "sched-reward", BELONING[rad.reward] || ""));
        ul.append(li);
      });
      details.append(ul);
    });
    card.append(details);
  }

  if (d.affirmation) card.append(el("p", "muted small", d.affirmation));

  card.append(renderLinks(app, d));

  return card;
}

// Det som är kvar att göra just nu, alltid utfällt. Bygger på dagens synk
// från appen. Extrauppgifter som appen inte hunnit synka än läggs till från
// workerns lista, så de syns även innan barnet öppnat appen.
function renderAktiva(d) {
  const dagens = Array.isArray(d.tasks) ? d.tasks : [];
  const extra = Array.isArray(d.extra) ? d.extra : [];
  const extraById = new Map(extra.map((t) => [t.id, t]));
  const kvar = dagens
    .filter((t) => !t.done)
    .map((t) => ({ text: t.text, fromDate: extraById.has(t.id) ? extraById.get(t.id).fromDate : null }));
  extra.forEach((t) => {
    if (!dagens.some((x) => x.id === t.id)) kvar.push({ text: (t.emoji ? t.emoji + " " : "") + t.text, fromDate: t.fromDate });
  });

  const box = el("div", "active-tasks");
  box.append(el("h4", "active-head", "Aktiva uppgifter" + (kvar.length ? " (" + kvar.length + ")" : "")));
  if (kvar.length) {
    const ul = el("ul");
    kvar.forEach((t) => {
      const li = el("li");
      li.append(el("span", "mark", "○"), el("span", "", t.text));
      if (t.fromDate) li.append(el("span", "since", "sedan " + kortDatum(t.fromDate)));
      ul.append(li);
    });
    box.append(ul);
  } else if (dagens.length) {
    box.append(el("p", "muted small", "Allt är gjort idag."));
  }
  if (!dagens.length) {
    box.append(
      el(
        "p",
        "muted small",
        kvar.length
          ? "Appen har inte öppnats idag, så bara extrauppgifterna syns. Resten fylls i när appen öppnas."
          : "Appen har inte öppnats idag. Listan fylls i när den öppnas."
      )
    );
  }
  return box;
}

function renderLinks(app, d) {
  const links = el("div", "links");
  const med = (path) => app.url + path + (adminKey ? (path.includes("?") ? "&" : "?") + "key=" + encodeURIComponent(adminKey) : "");
  const lank = (text, path) => {
    const a = el("a", "", text);
    a.href = med(path);
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  };
  // Appar som har en egen dagsvy att rätta i skickar med adressen till den.
  if (d.panelUrl) {
    const a = el("a", "primary", "Rätta dagar");
    a.href = d.panelUrl;
    a.target = "_blank";
    a.rel = "noopener";
    links.append(a);
  }
  if (app.site) {
    const demo = el("a", "", "Demo");
    demo.href = app.site + "?demo=1";
    demo.target = "_blank";
    demo.rel = "noopener";
    demo.title = "Öppnar appen i demoläge, med egen sparning som inte rör barnets";
    links.append(demo);
  }
  links.append(lank("Status", "/admin/status"));
  if (app.report) links.append(lank("Rapport", "/report"));

  // Döda eller återuppliva djuret. Bara apparna som har gravsten.
  if (d.supportsKill) {
    if (d.dead) {
      const b = el("button", "link-btn", "Ge nytt liv");
      b.addEventListener("click", () => kommando(app, b, "/admin/kill?revive=1", null));
      links.append(b);
    } else {
      const b = el("button", "link-btn danger", "Döda djuret");
      b.addEventListener("click", () =>
        kommando(
          app,
          b,
          "/admin/kill",
          (d.petName || "Djuret") + " dör och appen visar en gravsten tills hen börjar om från nivå ett. Säker?"
        )
      );
      links.append(b);
    }
  }
  return links;
}

async function kommando(app, knapp, path, fraga) {
  if (fraga && !confirm(fraga)) return;
  const text = knapp.textContent;
  knapp.disabled = true;
  knapp.textContent = "...";
  try {
    const res = await fetch(app.url + path, { method: "POST", headers: headers() });
    if (!res.ok) throw new Error(res.status);
    await loadAll();
  } catch (e) {
    knapp.disabled = false;
    knapp.textContent = text;
    alert("Det gick inte: " + e.message);
  }
}

function render() {
  const wrap = document.getElementById("cards");
  wrap.innerHTML = "";
  APPS.forEach((a) => wrap.append(renderCard(a)));
  renderTargets();
  datumval();
  renderExtraTargets();
  renderExtraList();
}

/* ---------------------------------------------------------
   Tooltip på dagsstaplarna
   --------------------------------------------------------- */
const tooltip = () => document.getElementById("tooltip");
let aktivStapel = null;

function visaTooltip(barEl, dag) {
  if (aktivStapel === barEl) {
    doljTooltip();
    return;
  }
  aktivStapel = barEl;
  const t = tooltip();
  t.innerHTML = "";
  t.append(el("span", "t-date", kortDatum(dag.date)));

  if (Array.isArray(dag.tasks) && dag.tasks.length) {
    const ul = el("ul", "t-tasks");
    dag.tasks.forEach((task) => {
      const li = el("li", task.done ? "done" : "");
      li.append(el("span", "mark", task.done ? "✓" : "○"), el("span", "", task.text));
      ul.append(li);
    });
    t.append(ul);
  } else {
    t.append(
      document.createTextNode(
        dag.total ? dag.done + " av " + dag.total + " avbockade" + (dag.allDone ? ", allt klart" : "") : "ingen data"
      )
    );
  }
  t.hidden = false;
  placeraTooltip(barEl);
}

function placeraTooltip(barEl) {
  const t = tooltip();
  const r = barEl.getBoundingClientRect();
  const x = Math.min(r.left, window.innerWidth - t.offsetWidth - 8);
  t.style.left = Math.max(8, x) + "px";
  t.style.top = Math.max(8, r.top - t.offsetHeight - 10) + "px";
}

function doljTooltip() {
  tooltip().hidden = true;
  aktivStapel = null;
}

document.addEventListener("click", (e) => {
  const t = tooltip();
  if (t.hidden) return;
  if (aktivStapel && aktivStapel.contains(e.target)) return;
  doljTooltip();
});

/* ---------------------------------------------------------
   Meddelanden
   --------------------------------------------------------- */
function renderTargets() {
  const wrap = document.getElementById("message-targets");
  wrap.innerHTML = "";
  APPS.forEach((a) => {
    const res = summaries[a.id] || {};
    const gar = res.status === "ok" && res.data.notifications;
    const label = el("label", "target" + (gar ? "" : " disabled"));
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = a.id;
    box.disabled = !gar;
    label.append(box, el("span", "", a.child));
    wrap.append(label);
  });
}

async function skicka() {
  const text = document.getElementById("message-text").value.trim();
  const status = document.getElementById("send-status");
  const valda = [...document.querySelectorAll("#message-targets input:checked")].map((i) => i.value);

  if (!text) return (status.textContent = "Skriv något först.");
  if (!valda.length) return (status.textContent = "Välj vem det ska till.");

  const btn = document.getElementById("send-btn");
  btn.disabled = true;
  status.textContent = "Skickar...";

  const resultat = await Promise.all(
    valda.map(async (id) => {
      const app = APPS.find((a) => a.id === id);
      try {
        const res = await fetch(app.url + "/admin/send?text=" + encodeURIComponent(text), { headers: headers() });
        const data = await res.json().catch(() => ({}));
        return { child: app.child, ok: res.ok && data.ok !== false };
      } catch (e) {
        return { child: app.child, ok: false };
      }
    })
  );

  btn.disabled = false;
  const misslyckade = resultat.filter((r) => !r.ok).map((r) => r.child);
  if (misslyckade.length) {
    status.textContent = "Gick inte fram till " + misslyckade.join(", ");
  } else {
    status.textContent = "Skickat till " + resultat.map((r) => r.child).join(", ");
    document.getElementById("message-text").value = "";
    document.querySelectorAll("#message-targets input:checked").forEach((i) => (i.checked = false));
  }
  setTimeout(() => (status.textContent = ""), 6000);
}

/* ---------------------------------------------------------
   Extrauppgifter
   Lagras i varje barns worker och hämtas av appen vid start.
   --------------------------------------------------------- */
function datumval() {
  const sel = document.getElementById("extra-date");
  if (sel.options.length) return;
  const namn = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const varde = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const o = document.createElement("option");
    o.value = varde;
    o.textContent = i === 0 ? "Idag" : i === 1 ? "Imorgon" : namn[d.getDay()] + " " + d.getDate() + "/" + (d.getMonth() + 1);
    sel.append(o);
  }
}

function extraAppar() {
  return APPS.filter((a) => {
    const res = summaries[a.id];
    return res && res.status === "ok" && res.data.supportsExtra;
  });
}

function renderExtraTargets() {
  const wrap = document.getElementById("extra-targets");
  wrap.innerHTML = "";
  const gar = extraAppar();
  if (!gar.length) {
    wrap.append(el("p", "muted small", "Ingen av apparna stödjer extrauppgifter än."));
    return;
  }
  gar.forEach((a) => {
    const label = el("label", "target");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = a.id;
    label.append(box, el("span", "", a.child));
    wrap.append(label);
  });
}

function renderExtraList() {
  const wrap = document.getElementById("extra-list");
  wrap.innerHTML = "";
  extraAppar().forEach((a) => {
    const d = summaries[a.id].data;
    (d.extra || []).forEach((t) => {
      const klar = (d.tasks || []).some((x) => x.id === t.id && x.done);
      const rad = el("div", "extra-item");
      rad.append(
        el("span", "", t.emoji || "⭐"),
        el("span", "grow", t.text),
        el("span", "who", a.child),
        el("span", klar ? "done" : "muted small", klar ? "klar" : t.fromDate ? "väntar sedan " + kortDatum(t.fromDate) : "väntar")
      );
      const bort = el("button", "", "×");
      bort.title = "Ta bort";
      bort.addEventListener("click", () => taBortExtra(a, t));
      rad.append(bort);
      wrap.append(rad);
    });
  });
}

async function laggTillExtra() {
  const text = document.getElementById("extra-text").value.trim();
  const status = document.getElementById("extra-status");
  const valda = [...document.querySelectorAll("#extra-targets input:checked")].map((i) => i.value);

  if (!text) return (status.textContent = "Skriv uppgiften först.");
  if (!valda.length) return (status.textContent = "Välj vem den gäller.");

  const btn = document.getElementById("extra-btn");
  btn.disabled = true;
  status.textContent = "Lägger till...";

  // Ingen sektion skickas med. Apparna har olika indelning och varje app
  // vet själv var en engångsuppgift hör hemma.
  const body = {
    text,
    emoji: document.getElementById("extra-emoji").value.trim() || "⭐",
    date: document.getElementById("extra-date").value,
    gives: document.getElementById("extra-gives").value
  };

  const resultat = await Promise.all(
    valda.map(async (id) => {
      const app = APPS.find((a) => a.id === id);
      try {
        const res = await fetch(app.url + "/admin/extra", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers() },
          body: JSON.stringify(body)
        });
        return { child: app.child, ok: res.ok };
      } catch (e) {
        return { child: app.child, ok: false };
      }
    })
  );

  btn.disabled = false;
  const fel = resultat.filter((r) => !r.ok).map((r) => r.child);
  status.textContent = fel.length ? "Gick inte för " + fel.join(", ") : "Tillagd för " + resultat.map((r) => r.child).join(", ");
  if (!fel.length) {
    document.getElementById("extra-text").value = "";
    document.querySelectorAll("#extra-targets input:checked").forEach((i) => (i.checked = false));
  }
  setTimeout(() => (status.textContent = ""), 6000);
  loadAll();
}

async function taBortExtra(app, task) {
  await fetch(app.url + "/admin/extra/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers() },
    body: JSON.stringify({ date: task.date, id: task.id })
  }).catch(() => {});
  loadAll();
}

/* ---------------------------------------------------------
   Lås
   --------------------------------------------------------- */
function showLock(fel) {
  document.getElementById("screen-panel").classList.remove("active");
  document.getElementById("screen-lock").classList.add("active");
  const e = document.getElementById("lock-error");
  e.hidden = !fel;
  if (fel) e.textContent = fel;
}

function showPanel() {
  document.getElementById("screen-lock").classList.remove("active");
  document.getElementById("screen-panel").classList.add("active");
  loadAll();
}

function init() {
  document.getElementById("lock-form").addEventListener("submit", (e) => {
    e.preventDefault();
    adminKey = document.getElementById("key-input").value.trim();
    localStorage.setItem(KEY_STORAGE, adminKey);
    showPanel();
  });

  document.getElementById("refresh-btn").addEventListener("click", loadAll);
  document.getElementById("lock-btn").addEventListener("click", () => {
    localStorage.removeItem(KEY_STORAGE);
    adminKey = "";
    document.getElementById("key-input").value = "";
    showLock();
  });
  document.getElementById("send-btn").addEventListener("click", skicka);
  document.getElementById("extra-btn").addEventListener("click", laggTillExtra);

  // hämta om när panelen kommer fram igen, så siffrorna inte är gamla
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && document.getElementById("screen-panel").classList.contains("active")) loadAll();
  });

  if (adminKey) showPanel();
  else showLock();
}

document.addEventListener("DOMContentLoaded", init);
