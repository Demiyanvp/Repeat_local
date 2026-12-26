/* ============================================================
   Репет 11 — ядро приложения
   ============================================================ */
const App = {
  state: {
    screen: "home",
    tab: "home",
    params: {},
    history: [],
    sheet: null,
    timer: null
  }
};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
function desktopScrollContainer() {
  if (!window.matchMedia || !window.matchMedia("(min-width: 900px)").matches) return null;
  return document.querySelector("#app > .screen");
}
function pageScrollTop() {
  const scroller = desktopScrollContainer();
  return scroller ? scroller.scrollTop : (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0);
}
function scrollPageTo(y) {
  const top = Math.max(0, Number(y) || 0);
  const scroller = desktopScrollContainer();
  if (scroller) scroller.scrollTop = top;
  else window.scrollTo(0, top);
}
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ---------------- иконки (inline SVG, без внешних файлов) ---------------- */
const I = {
  home: (c) => `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.6 12 3.5l9 7.1V20a1.5 1.5 0 0 1-1.5 1.5H15V14h-6v7.5H4.5A1.5 1.5 0 0 1 3 20z"/></svg>`,
  tasks: (c) => `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>`,
  theory: (c) => `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5"/></svg>`,
  stats: (c) => `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>`,
  profile: (c) => `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>`,
  back: (c) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>`,
  chev: (c) => `<svg width="9" height="15" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1 7 7l-5.5 6"/></svg>`,
  search: (c) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>`,
  heart: (on) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 5.8-8.5 11.3-8.5 11.3z"/></svg>`,
  check: (c) => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 9.5 18 20 6.5"/></svg>`,
  cross: (c) => `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg>`,
  close: (c) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  list: (c) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>`,
  timer: (c) => `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2.5h6"/></svg>`,
  send: (c) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-8-8-4z"/></svg>`,
  bulb: (c) => `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 1 3.5 10.9V16h-7v-2.1A6 6 0 0 1 12 3z"/></svg>`,
  target: (c) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/></svg>`,
  fire: (c) => `<span style="font-size:13px;line-height:1">🔥</span>`,
  play: (c) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>`,
  refresh: (c) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>`,
  star: (c) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="m12 3.5 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 10l6.1-.9z"/></svg>`,
  spark: (c) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>`,
  filter: (c) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>`,
  clock: (c) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg>`,
  trash: (c) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>`,
  info: (c) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.8h.01"/></svg>`,
  db: (c) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>`,
  layers: (c) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="M3 13l9 5 9-5"/></svg>`,
  arrow: (c) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`
};

/* ---------------- хранилище ---------------- */
const DB = {
  KEY: "repet11.db.v1",
  data: null,
  load() {
    try { this.data = JSON.parse(localStorage.getItem(this.KEY) || "null"); } catch (e) { this.data = null; }
    if (!this.data) {
      this.data = { answers: {}, favorites: [], settings: {}, streak: { days: [], last: null }, sessions: [], done: [] };
    }
    const d = this.data;
    d.answers = d.answers || {}; d.favorites = d.favorites || []; d.settings = d.settings || {};
    d.streak = d.streak || { days: [], last: null }; d.sessions = d.sessions || []; d.done = d.done || [];
    /* Ошибки — отдельная очередь: при загрузке синхронизируем её с последним ответом
       и тем самым убираем задания, которые уже решены верно. */
    d.mistakes = Object.keys(d.answers).filter(k => d.answers[k] && !d.answers[k].correct);
    return d;
  },
  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) {}
  },
  ans(id) { return this.data.answers[String(id)] || null; },
  setAns(id, correct, user, dt) {
    const k = String(id);
    const prev = this.data.answers[k] || { tries: 0 };
    this.data.answers[k] = {
      correct, user, tries: (prev.tries || 0) + 1,
      last: Date.now(), dt: dt || 0,
      solvedOnce: prev.solvedOnce || correct
    };
    this.data.mistakes = this.data.mistakes || [];
    const mistakeIndex = this.data.mistakes.indexOf(k);
    if (correct && mistakeIndex >= 0) this.data.mistakes.splice(mistakeIndex, 1);
    else if (!correct && mistakeIndex < 0) this.data.mistakes.push(k);
    this.save();
  },
  isMistake(id) { return (this.data.mistakes || []).indexOf(String(id)) >= 0; },
  toggleFav(id) {
    const k = String(id), i = this.data.favorites.indexOf(k);
    if (i >= 0) this.data.favorites.splice(i, 1); else this.data.favorites.push(k);
    this.save();
    return i < 0;
  },
  fav(id) { return this.data.favorites.indexOf(String(id)) >= 0; },
  reset() { localStorage.removeItem(this.KEY); this.load(); },
  touchStreak() {
    const s = this.data.streak;
    const day = new Date(); const key = `${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`;
    if (s.last !== key) { s.days.push(key); if (s.days.length > 120) s.days.shift(); s.last = key; this.data.streak = s; this.save(); }
  },
  streakCount() {
    const days = this.data.streak.days.slice().reverse();
    if (!days.length) return 0;
    let n = 1;
    for (let i = 1; i < days.length; i++) {
      const a = this.parse(days[i - 1]), b = this.parse(days[i]);
      const diff = (a - b) / 86400000;
      if (Math.round(diff) === 1) n++; else break;
    }
    return n;
  },
  parse(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d).getTime(); },
  summary() {
    let correct = 0, wrong = 0, solved = 0;
    window.TASKS.forEach(t => {
      const a = DB.ans(t.id);
      if (!a) return;
      if (a.correct) { correct++; solved++; }
      else { wrong++; if (a.solvedOnce) solved++; }
    });
    const total = window.TASKS.length;
    return { correct, wrong, solved, total, pct: Math.round((correct / total) * 100), attempts: correct + wrong };
  },
  skillStats() {
    const map = {};
    window.TASKS.forEach(t => {
      const a = DB.ans(t.id);
      t.theory.forEach(sk => {
        map[sk] = map[sk] || { ok: 0, bad: 0, total: 0 };
        map[sk].total++;
        if (a) { if (a.correct) map[sk].ok++; else map[sk].bad++; }
      });
    });
    return map;
  }
};

/* ---------------- утилиты ---------------- */
function toast(msg, ms) {
  let el = $("#toast");
  if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "toast"; document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add("on");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("on"), ms || 1800);
}
function haptic(ms) {
  try { if (window.Native && window.Native.vibrate) window.Native.vibrate(ms || 12); } catch (e) {}
  try { if (navigator.vibrate) navigator.vibrate(ms || 12); } catch (e) {}
}
function fmtTime(s) {
  s = Math.max(0, Math.round(s));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}
function normAnswer(s) {
  return String(s || "").toUpperCase().replace(/[\s,.;:]/g, "").split("").sort();
}
function answerSlotCount(t) {
  const rows = t && Array.isArray(t.rows) ? t.rows : [];
  const largest = rows.reduce((max, row) => Math.max(max, Number(row.n) || 0), 0);
  return Math.max(1, Math.min(8, largest || 5));
}
function taskSourceHTML(t) {
  const source = esc(t && t.source ? t.source : "не указан");
  const url = String((t && t.sourceUrl) || "");
  if (/^https:\/\/repet\.ai\/tests\/ege\/russian\/\d+$/.test(url)) {
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${source} · открыть оригинал</a>`;
  }
  return source;
}
const LEVELS = { 1: { t: "Лёгкое", c: "green" }, 2: { t: "Среднее", c: "amber" }, 3: { t: "Сложное", c: "red" } };

/* ---------------- роутер ---------------- */
function go(screen, params, replace) {
  const cur = App.state.screen;
  if (!replace && cur !== screen) App.state.history.push({ screen: cur, params: App.state.params });
  App.state.screen = screen;
  App.state.params = params || {};
  render();
  scrollPageTo(0);
  try { document.body.scrollTop = 0; } catch (e) {}
}
function goTab(tab) {
  App.state.history = [];
  App.state.screen = tab;
  App.state.tab = tab;
  App.state.params = {};
  render();
  scrollPageTo(0);
}
function back() {
  const h = App.state.history.pop();
  if (h) { App.state.screen = h.screen; App.state.params = h.params || {}; render(); scrollPageTo(0); return true; }
  return false;
}
window.__androidBack = function () {
  if ($(".sheet.on") || $(".scrim.on")) { closeSheet(); return "ok"; }
  if (App.state.screen !== App.state.tab && App.state.history.length) { back(); return "ok"; }
  if (App.state.screen !== App.state.tab) { goTab(App.state.tab); return "ok"; }
  if (App.state.tab !== "home") { goTab("home"); return "ok"; }
  return "exit";
};

/* ---------------- навигация: снизу или боковая панель ---------------- */
const NAV_RAIL_WIDTH = 66;
const NAV_MIN_WIDTH = 150;
const NAV_MAX_WIDTH = 380;
const NAV_COLLAPSE_THRESHOLD = 126;

function navigationSettings() {
  return DB.data && DB.data.settings ? DB.data.settings : {};
}
function defaultNavigationPosition() {
  if (window.matchMedia) {
    try { return window.matchMedia("(min-width: 900px)").matches ? "left" : "bottom"; } catch (e) {}
  }
  return (Number(window.innerWidth) || 0) >= 900 ? "left" : "bottom";
}
function getNavigationPosition() {
  const saved = navigationSettings().navPosition;
  return saved === "left" || saved === "bottom" ? saved : defaultNavigationPosition();
}
function getNavigationMaxWidth() {
  const available = Math.max(NAV_MIN_WIDTH, (Number(window.innerWidth) || 1280) - 240);
  return Math.min(NAV_MAX_WIDTH, available);
}
function getNavigationWidth() {
  const saved = Number(navigationSettings().navWidth);
  const fallback = Math.min(244, Math.max(NAV_MIN_WIDTH, Math.round((Number(window.innerWidth) || 1280) * 0.24)));
  const width = Number.isFinite(saved) ? saved : fallback;
  return Math.max(NAV_MIN_WIDTH, Math.min(getNavigationMaxWidth(), width));
}
function getNavigationCollapsed() {
  const saved = navigationSettings().navCollapsed;
  if (typeof saved === "boolean") return saved;
  return (Number(window.innerWidth) || 0) < 720;
}
function applyNavigationLayout(preview) {
  const position = preview && preview.position ? preview.position : getNavigationPosition();
  const collapsed = position === "left" && preview && typeof preview.collapsed === "boolean"
    ? preview.collapsed
    : position === "left" && getNavigationCollapsed();
  const width = preview && Number.isFinite(preview.width) ? preview.width : getNavigationWidth();
  const effectiveWidth = position === "left" ? (collapsed ? NAV_RAIL_WIDTH : width) : 0;
  if (document.body && document.body.classList) {
    document.body.classList.toggle("nav-left", position === "left");
    document.body.classList.toggle("nav-bottom", position === "bottom");
    document.body.classList.toggle("nav-collapsed", collapsed);
  }
  if (document.documentElement && document.documentElement.style && document.documentElement.style.setProperty) {
    document.documentElement.style.setProperty("--nav-width", effectiveWidth + "px");
  }
  return { position, collapsed, width: effectiveWidth };
}
function setNavigationPosition(position) {
  if (position !== "left" && position !== "bottom") return;
  const settings = navigationSettings();
  settings.navPosition = position;
  if (position === "left" && typeof settings.navCollapsed !== "boolean" && (Number(window.innerWidth) || 0) < 720) {
    settings.navCollapsed = true;
  }
  DB.save();
  applyNavigationLayout();
  render(true);
}
function setNavigationSize(width, collapsed) {
  const settings = navigationSettings();
  settings.navCollapsed = !!collapsed;
  if (!collapsed) settings.navWidth = Math.max(NAV_MIN_WIDTH, Math.min(getNavigationMaxWidth(), Number(width) || getNavigationWidth()));
  DB.save();
  applyNavigationLayout();
  render(true);
}
function toggleNavigationCollapsed() {
  if (getNavigationPosition() !== "left") return;
  setNavigationSize(getNavigationWidth(), !getNavigationCollapsed());
}
function navigationSettingsHTML() {
  const position = getNavigationPosition();
  return `<div class="list-row nav-position-row">
    <div class="nav-position-head">
      <div class="icon-tile gray">${I.layers()}</div>
      <div class="grow"><div class="lr-t">Положение меню</div><div class="lr-s">Для больших экранов и планшетов рекомендуем нижнее меню. Выбор не зависит от сворачивания боковой панели.</div></div>
    </div>
    <div class="nav-position-options" role="radiogroup" aria-label="Положение меню">
      <button type="button" class="nav-position-option ${position === "left" ? "on" : ""}" role="radio" aria-checked="${position === "left"}" onclick="setNavigationPosition('left')">Слева</button>
      <button type="button" class="nav-position-option ${position === "bottom" ? "on" : ""}" role="radio" aria-checked="${position === "bottom"}" onclick="setNavigationPosition('bottom')">Снизу</button>
    </div>
  </div>`;
}
function navHTML() {
  const tabs = [
    ["home", "Главная", I.home],
    ["tasks", "Задания", I.tasks],
    ["theory", "Теория", I.theory],
    ["stats", "Аналитика", I.stats],
    ["profile", "Ещё", I.profile]
  ];
  const position = getNavigationPosition();
  const collapsed = position === "left" && getNavigationCollapsed();
  const width = getNavigationWidth();
  const collapseLabel = collapsed ? "Развернуть меню" : "Свернуть меню";
  return `<nav class="nav ${position === "left" ? "nav-side" : "nav-bottom"} ${collapsed ? "is-collapsed" : ""}" id="main-nav" aria-label="Основная навигация">
    ${tabs.map(([id, label, ic]) => `
      <button class="nav-item ${App.state.tab === id ? "on" : ""}" onclick="goTab('${id}')" aria-label="${label}" title="${label}" ${App.state.tab === id ? 'aria-current="page"' : ""}>
        <span class="dot"></span><span class="nav-icon">${ic()}</span><span class="nav-label">${label}</span>
      </button>`).join("")}
    <button class="nav-collapse" type="button" onclick="toggleNavigationCollapsed()" aria-controls="main-nav" aria-expanded="${!collapsed}" aria-label="${collapseLabel}" title="${collapseLabel}">
      <span class="nav-collapse-icon">${collapsed ? I.chev() : I.back()}</span><span class="nav-collapse-label">${collapseLabel}</span>
    </button>
  </nav>
  <div class="nav-resize-handle" role="separator" aria-orientation="vertical" aria-label="Изменить ширину бокового меню" aria-valuemin="${NAV_RAIL_WIDTH}" aria-valuemax="${getNavigationMaxWidth()}" aria-valuenow="${collapsed ? NAV_RAIL_WIDTH : width}" tabindex="${position === "left" ? "0" : "-1"}" title="Перетащите, чтобы изменить ширину меню"></div>`;
}

let navigationPointerDrag = null;
document.addEventListener("pointerdown", event => {
  const target = event.target;
  const handle = target && target.closest ? target.closest(".nav-resize-handle") : null;
  if (!handle || getNavigationPosition() !== "left" || (event.button != null && event.button !== 0)) return;
  if (event.preventDefault) event.preventDefault();
  const collapsed = getNavigationCollapsed();
  navigationPointerDrag = {
    startX: Number(event.clientX) || 0,
    startWidth: collapsed ? NAV_RAIL_WIDTH : getNavigationWidth(),
    previewWidth: getNavigationWidth(),
    previewCollapsed: collapsed
  };
  if (document.body && document.body.classList) document.body.classList.add("nav-resizing");
});
document.addEventListener("pointermove", event => {
  if (!navigationPointerDrag) return;
  const rawWidth = navigationPointerDrag.startWidth + (Number(event.clientX) - navigationPointerDrag.startX);
  if (rawWidth < NAV_COLLAPSE_THRESHOLD) {
    navigationPointerDrag.previewCollapsed = true;
    applyNavigationLayout({ collapsed: true, width: NAV_RAIL_WIDTH });
  } else {
    navigationPointerDrag.previewCollapsed = false;
    navigationPointerDrag.previewWidth = Math.max(NAV_MIN_WIDTH, Math.min(getNavigationMaxWidth(), rawWidth));
    applyNavigationLayout({ collapsed: false, width: navigationPointerDrag.previewWidth });
  }
});
function finishNavigationResize(commit) {
  if (!navigationPointerDrag) return;
  const drag = navigationPointerDrag;
  navigationPointerDrag = null;
  if (document.body && document.body.classList) document.body.classList.remove("nav-resizing");
  if (commit) setNavigationSize(drag.previewWidth, drag.previewCollapsed);
  else applyNavigationLayout();
}
document.addEventListener("pointerup", () => finishNavigationResize(true));
document.addEventListener("pointercancel", () => finishNavigationResize(false));
document.addEventListener("keydown", event => {
  const target = event.target;
  const handle = target && target.closest ? target.closest(".nav-resize-handle") : null;
  if (!handle || getNavigationPosition() !== "left") return;
  if (event.key === "Home") { event.preventDefault(); setNavigationSize(getNavigationWidth(), true); }
  else if (event.key === "End") { event.preventDefault(); setNavigationSize(getNavigationMaxWidth(), false); }
  else if (event.key === "ArrowRight") { event.preventDefault(); setNavigationSize(getNavigationCollapsed() ? getNavigationWidth() : getNavigationWidth() + 16, false); }
  else if (event.key === "ArrowLeft") {
    event.preventDefault();
    const next = getNavigationWidth() - 16;
    setNavigationSize(next, next < NAV_MIN_WIDTH + 8);
  }
});
window.addEventListener("resize", () => {
  const settings = navigationSettings();
  if (!settings.navPosition) applyNavigationLayout();
});

/* ============================================================
   ЭКРАНЫ
   ============================================================ */
const Screens = {};

Screens.home = function () {
  const s = DB.summary();
  const day = new Date();
  const streak = DB.streakCount();
  const last = DB.data.sessions[DB.data.sessions.length - 1];
  const weakest = DB.weakestSkill();
  const mistakesCount = allMistakeTasks().length;
  return `
  <header class="topbar">
    <div class="logo-mark">Репет<span>${window.META.taskNo}</span></div>
    <div class="tb-grow"></div>
    <button class="line-chip" onclick="openSheet('lines')">${I.layers()}<b>№${window.META.taskNo}</b><span>${esc(window.LINE_INFO[window.META.taskNo].short || "")}</span>${I.chev()}</button>
  </header>
  <div class="content">
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <div>
        <div class="h1">Привет! 👋</div>
        <div class="small muted mt-s">Задание №${window.META.taskNo} · ${esc((window.LINE_INFO[window.META.taskNo] || {}).name || window.META.topic)}</div>
      </div>
      <div class="ring" style="--p:${s.pct};--sz:58px"><b>${s.pct}%</b></div>
    </div>

    <div class="hero mt">
      <div class="row" style="justify-content:space-between;align-items:flex-start">
        <div>
          <h3>${last ? "Продолжить тренировку" : "Начнём с тренировки"}</h3>
          <p>${last ? `Прошлый раз: ${last.correct} из ${last.total} верно` : TASKS.length + " заданий с разбором"}</p>
        </div>
        <div class="pill" style="background:rgba(255,255,255,.18);color:#fff">${I.fire()} ${streak}</div>
      </div>
      <div class="mt" style="margin-top:14px">
        <div class="row small" style="justify-content:space-between;opacity:.9;margin-bottom:6px"><span>Решено ${s.solved} из ${s.total}</span><span>${s.pct}%</span></div>
        <div class="bar"><i style="width:${Math.max(3, s.pct)}%"></i></div>
      </div>
      <button class="btn block mt" style="margin-top:14px" onclick="startTrain('mix')">${I.play()} Тренировка</button>
    </div>

    <div class="sect"><div class="t">Быстрый старт</div></div>
    <div class="stack">
      <button class="card tap pad qs" onclick="startTrain('mistakes')" class="qs" style="text-align:left;width:100%">
        <div class="icon-tile red">${I.target()}</div>
        <div class="grow"><div class="bold" style="font-size:14.5px">Работа над ошибками</div><div class="tiny muted mt-s">${mistakesCount ? `${mistakesCount} ${decl(mistakesCount, "задание ждёт", "задания ждут", "заданий ждут")} повторения` : "Ошибок пока нет — попробуйте сложные задания"}</div></div>
        ${I.chev()}
      </button>
      <button class="card tap pad qs" onclick="startTrain('exam')" class="qs" style="text-align:left;width:100%">
        <div class="icon-tile purple">${I.timer()}</div>
        <div class="grow"><div class="bold" style="font-size:14.5px">Мини-экзамен</div><div class="tiny muted mt-s">7 заданий · с таймером и оценкой</div></div>
        ${I.chev()}
      </button>
      <button class="card tap pad qs" onclick="goTab('theory')" class="qs" style="text-align:left;width:100%">
        <div class="icon-tile amber">${I.bulb()}</div>
        <div class="grow"><div class="bold" style="font-size:14.5px">Повторить теорию</div><div class="tiny muted mt-s">${THEORY.length} правил по заданию №${window.META.taskNo}</div></div>
        ${I.chev()}
      </button>
    </div>

    <div class="sect"><div class="t">Задания по уровню</div><a class="a" onclick="goTab('tasks')">все →</a></div>
    <div class="hscroll">
      ${[1, 2, 3].map(l => {
        const arr = TASKS.filter(t => t.level === l);
        const done = arr.filter(t => (DB.ans(t.id) || {}).correct).length;
        return `<button class="card tap" style="padding:13px 14px;min-width:132px;text-align:left" onclick="startTrain('level',{level:${l}})">
          <div class="row tight"><span class="pill ${LEVELS[l].c}">${LEVELS[l].t}</span></div>
          <div class="bold mt-s" style="font-size:19px;letter-spacing:-.4px">${done}<span class="muted" style="font-size:13px;font-weight:600"> / ${arr.length}</span></div>
          <div class="tiny muted">решено верно</div>
        </button>`;
      }).join("")}
    </div>

    <div class="sect"><div class="t">Режим дня</div></div>
    <div class="card pad">
      <div class="row" style="justify-content:space-between">
        <div class="row tight"><span class="pill amber">${I.fire()} ${streak} ${decl(streak, "день", "дня", "дней")}</span><span class="tiny muted">подряд</span></div>
        <div class="tiny muted">цель 8 мин</div>
      </div>
      <div class="mt-s">${weekDots()}</div>
    </div>

    <div class="sect"><div class="t">Популярное в теории</div><a class="a" onclick="goTab('theory')">открыть →</a></div>
    <div class="stack">
      ${(() => {
        /* популярные правила линии: сначала знакомые темы, потом — первые из линии */
        const prefer = ["ova-eva", "shhip", "narechiya", "spr-2", "pritch-strad", "pritch-nast", "gl-pered-nn"];
        const picks = [];
        prefer.forEach(id => { const t = THEORY.find(x => x.id === id); if (t && picks.indexOf(t) < 0) picks.push(t); });
        THEORY.forEach(t => { if (picks.length < 3) picks.push(t); });
        return picks.slice(0, 3).map(th => `
        <button class="list-row" style="background:var(--surface);border-radius:14px;border:1px solid var(--line-2);box-shadow:var(--shadow);border-bottom:1px solid var(--line-2)" onclick="openTheory('${th.id}')">
          <div class="icon-tile gray">${I.theory()}</div>
          <div class="grow"><div class="lr-t">${esc(th.title)}</div><div class="lr-s">${esc(th.group)}</div></div>
          ${I.chev()}
        </button>`).join("");
      })()}
    </div>
  </div>
  ${navHTML()}`;
};

function decl(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
function weekDots() {
  const names = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const days = DB.data.streak.days || [];
  const now = new Date();
  const monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return `<div class="row" style="justify-content:space-between">${names.map((nm, i) => {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const on = days.indexOf(key) >= 0;
    const today = d.toDateString() === now.toDateString();
    return `<div style="flex:1;text-align:center">
      <div class="day-cell${on ? " on" : ""}${today ? " today" : ""}" style="height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:12px">
        ${on ? I.check() : "·"}
      </div>
      <div class="tiny muted" style="margin-top:5px;font-weight:700">${nm}</div>
    </div>`;
  }).join("")}</div>`;
}
DB.weakestSkill = function () {
  const map = DB.skillStats();
  let worst = null;
  Object.keys(map).forEach(k => {
    const v = map[k];
    if (v.bad > 0 && (!worst || v.bad / v.total > worst.rate)) worst = { id: k, t: (window.SKILLS.find(s => s.id === k) || {}).t || k, rate: v.bad / v.total };
  });
  return worst;
};

/* ---------------- список заданий ---------------- */
function taskRowSearchText(r) {
  return r.label || (r.parts || []).map(x => x.join("")).join(", ");
}
Screens.tasks = function () {
  const p = App.state.params;
  const level = p.level || 0, filt = p.filt || "all", q = (p.q || "").toLowerCase();
  let list = TASKS.slice();
  if (level) list = list.filter(t => t.level === level);
  if (filt === "fav") list = list.filter(t => DB.fav(t.id));
  if (filt === "wrong") list = list.filter(t => DB.isMistake(t.id));
  if (filt === "new") list = list.filter(t => !DB.ans(t.id));
  if (filt === "done") list = list.filter(t => (DB.ans(t.id) || {}).correct);
  if (q) list = list.filter(t => t.q.toLowerCase().indexOf(q) >= 0 || String(t.id).indexOf(q) >= 0 || t.rows.some(r => taskRowSearchText(r).toLowerCase().indexOf(q) >= 0));
  const s = DB.summary();
  return `
  <header class="topbar">
    <div class="grow">
      <div class="tb-title">Задание №${window.META.taskNo}</div>
      <div class="tb-sub">${esc(window.META.topic)} · ${TASKS.length} заданий</div>
    </div>
    <button class="tb-btn" onclick="openSheet('lines')" title="Типы заданий">${I.layers()}</button>
    <button class="tb-btn" onclick="openSheet('progress')" title="Прогресс">${I.stats()}</button>
  </header>
  <div class="content">
    <div class="search">${I.search()}<input id="q" placeholder="Поиск по слову или № задания" value="${esc(p.q || "")}" oninput="onSearch(this.value)">${p.q ? `<button onclick="goTab('tasks')" style="color:var(--muted)">${I.close()}</button>` : ""}</div>

    <div class="hscroll mt">
      ${[["all", "Все"], ["new", "Не решённые"], ["wrong", "С ошибкой"], ["fav", "Избранное"], ["done", "Решённые"]].map(([id, t]) =>
        `<button class="chip ${filt === id ? "on" : ""}" onclick="setFilter('${id}')">${t}</button>`).join("")}
    </div>
    <div class="hscroll mt-s">
      ${[["0", "Любая сложность"], ["1", "Лёгкие"], ["2", "Средние"], ["3", "Сложные"]].map(([id, t]) =>
        `<button class="chip ${String(level) === id ? "on" : ""}" onclick="setLevel(${id})">${t}</button>`).join("")}
      <button class="chip ${p.sort === "shuffle" ? "on" : ""}" onclick="startTrain('shuffle')">${I.spark()} Перемешать</button>
    </div>

    <div class="row mt" style="justify-content:space-between">
      <div class="tiny muted">${list.length} ${decl(list.length, "задание", "задания", "заданий")}</div>
      ${list.length ? `<button class="tiny bold" style="color:var(--primary)" onclick="startTrain('filtered',{level:${level},filt:'${filt}'})">▶ Решать подборку</button>` : ""}
    </div>

    <div class="mt-s" style="background:var(--surface);border-radius:16px;border:1px solid var(--line-2);box-shadow:var(--shadow);overflow:hidden">
      ${list.length ? list.map(taskCardHTML).join("") : emptyStateHTML(filt, q)}
    </div>

    <div class="tiny muted mt" style="text-align:center;line-height:1.5">Источник и ссылка указаны в задании; авторские подборки — учебные примеры, не полный официальный банк ФИПИ.<br>Теория по типу/номеру №${window.META.taskNo}: ${esc(window.META.topic)}</div>
  </div>
  ${navHTML()}`;
};

/* пустые состояния, объясняющие причину */
function emptyStateHTML(filt, q) {
  if (q) return `<div class="empty"><div class="ic">${I.search()}</div><div class="h">Ничего не найдено</div><div class="p">По запросу «${esc(q)}» заданий нет. Попробуйте слово из задания или его номер.</div><button class="btn soft sm mt" onclick="goTab('tasks')">Сбросить поиск</button></div>`;
  if (filt === "fav") return `<div class="empty"><div class="ic">${I.heart(false)}</div><div class="h">В избранном пусто</div><div class="p">Нажмите на сердечко в задании — оно появится здесь, чтобы вернуться к нему позже.</div><button class="btn soft sm mt" onclick="setFilter('all')">Показать все задания</button></div>`;
  if (filt === "wrong") return `<div class="empty"><div class="ic">${I.target()}</div><div class="h">Ошибок пока нет</div><div class="p">Здесь появятся задания, в которых вы ошиблись, — их можно будет разобрать заново.</div><button class="btn soft sm mt" onclick="startTrain('mix')">Начать тренировку</button></div>`;
  if (filt === "new") return `<div class="empty"><div class="ic">${I.check()}</div><div class="h">Все задания решены</div><div class="p">Вы прошли весь банк. Можно повторить ошибки или пройти вариант ЕГЭ на время.</div><button class="btn soft sm mt" onclick="startTrain('mistakes')">Разобрать ошибки</button></div>`;
  if (filt === "done") return `<div class="empty"><div class="ic">${I.stats()}</div><div class="h">Пока нет решённых</div><div class="p">Решите первое задание — и оно появится здесь.</div><button class="btn soft sm mt" onclick="setFilter('all')">К заданиям</button></div>`;
  return `<div class="empty"><div class="ic">${I.search()}</div><div class="h">Ничего не найдено</div><div class="p">Измените поиск или сбросьте фильтры</div><button class="btn soft sm mt" onclick="goTab('tasks')">Сбросить</button></div>`;
}

function taskCardHTML(t) {
  const a = DB.ans(t.id);
  const fav = DB.fav(t.id);
  const dot = a ? (a.correct ? `<div class="solved-dot ok">${I.check()}</div>` : `<div class="solved-dot bad">${I.cross()}</div>`) : `<div class="solved-dot"></div>`;
  return `<div class="task-card">
    <button onclick="openTask(${t.id})" class="row" style="flex:1;text-align:left;min-width:0;align-items:flex-start">
      ${dot}
      <div class="tc-body">
        <div class="row tight" style="margin-bottom:5px">
          <span class="badge-num">№${window.META.taskNo}</span>
          <span class="pill ${LEVELS[t.level].c}" style="padding:2px 7px;font-size:10.5px">${LEVELS[t.level].t}</span>
          ${a ? `<span class="tiny muted">${a.tries} ${decl(a.tries, "попытка", "попытки", "попыток")}</span>` : ""}
        </div>
        <div class="tc-q">${esc(t.q)}</div>
        <div class="tc-t">${window.META.topic} · #${t.id}</div>
      </div>
    </button>
    <button class="heart ${fav ? "on" : ""}" onclick="toggleFav(${t.id}, this)">${I.heart(fav)}</button>
  </div>`;
}

function toggleFav(id, el) {
  const on = DB.toggleFav(id);
  haptic(8);
  if (el) el.classList.toggle("on", on);
  toast(on ? "Добавлено в избранное" : "Удалено из избранного", 1200);
  if (App.state.screen === "tasks") {
    // перерисовываем только если активен фильтр избранного
    if (App.state.params.filt === "fav") render(true);
  }
}
function setFilter(f) {
  App.state.params = Object.assign({}, App.state.params, { filt: f });
  render(true);
}
function setLevel(l) {
  App.state.params = Object.assign({}, App.state.params, { level: l });
  render(true);
}
let searchT = null;
function onSearch(v) {
  clearTimeout(searchT);
  searchT = setTimeout(() => {
    App.state.params = Object.assign({}, App.state.params, { q: v });
    render(true);
    const inp = $("#q"); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  }, 220);
}

/* ---------------- экран задания ---------------- */
let Session = null;
function findTaskById(id) {
  const key = String(id);
  if (Session && Session.taskMap && Session.taskMap[key]) return Session.taskMap[key];
  const current = (window.TASKS || []).find(t => String(t.id) === key);
  if (current) return current;
  const banks = window.LINE_BANKS || {};
  for (const line of Object.keys(banks)) {
    const found = banks[line].find(t => String(t.id) === key);
    if (found) return found;
  }
  return null;
}
function currentSessionTask() {
  return Session && Session.ids.length ? findTaskById(Session.ids[Session.idx]) : null;
}
function allMistakeTasks() {
  const pool = [];
  const seen = new Set();
  const banks = window.LINE_BANKS || {};
  Object.keys(banks).forEach(line => (banks[line] || []).forEach(task => {
    const key = String(task.id);
    if (seen.has(key)) return;
    seen.add(key);
    if (!task.line) task.line = Number(line);
    pool.push(task);
  }));
  if (!pool.length) TASKS.forEach(task => pool.push(task));
  return pool.filter(task => DB.isMistake(task.id));
}
function taskLineNo(t) {
  return Number((t && t.line) || (Session && Session.taskLines && Session.taskLines[String(t && t.id)]) || window.ACTIVE_LINE || window.META.taskNo || 11);
}

function startTrain(mode, opts) {
  opts = opts || {};
  let ids = [];
  let taskMap = null;
  const all = TASKS.map(t => t.id);
  if (mode === "level") ids = TASKS.filter(t => t.level === opts.level).map(t => t.id);
  else if (mode === "filtered") {
    ids = TASKS.filter(t => (!opts.level || t.level === +opts.level) &&
      (opts.filt === "all" || !opts.filt ? true :
        opts.filt === "fav" ? DB.fav(t.id) :
        opts.filt === "wrong" ? DB.isMistake(t.id) :
        opts.filt === "new" ? !DB.ans(t.id) : (DB.ans(t.id) || {}).correct)).map(t => t.id);
  }
  else if (mode === "mistakes") {
    /* Глобальная очередь: ошибки могут прийти из любого задания смешанного варианта. */
    const mistakes = allMistakeTasks();
    ids = mistakes.map(task => task.id);
    taskMap = {};
    mistakes.forEach(task => { taskMap[String(task.id)] = task; });
  }
  else if (mode === "weak") {
    const w = DB.weakestSkill();
    let pool = w ? TASKS.filter(t => t.theory.indexOf(w.id) >= 0).map(t => t.id) : [];
    if (pool.length < 3) pool = TASKS.filter(t => DB.isMistake(t.id)).map(t => t.id);
    if (pool.length < 3) pool = TASKS.filter(t => t.level === 3).map(t => t.id);
    ids = pool;
  }
  else if (mode === "skill") { ids = TASKS.filter(t => t.theory.indexOf(opts.skill) >= 0).map(t => t.id); }
  else if (mode === "shuffle") { ids = shuffle(all); }
  else if (mode === "exam") { ids = shuffle(all).slice(0, 7); }
  else { // mix
    const unseen = all.filter(id => !DB.ans(id));
    ids = unseen.length ? unseen.concat(shuffle(all.filter(id => DB.ans(id)))) : shuffle(all);
    ids = ids.slice(0, 10);
  }
  if (!ids.length && mode === "mistakes") {
    toast("Ошибок пока нет ни в одном типе заданий");
    return;
  }
  if (!ids.length) ids = all;
  Session = {
    ids, idx: 0, mode,
    exam: mode === "exam",
    startedAt: Date.now(),
    timeLimit: mode === "exam" ? 7 * 60 : 0,
    results: {},
    order: ids.slice(),
    visited: {}
  };
  if (taskMap) Session.taskMap = taskMap;
  go("solve", {});
}
function hasNextTask() {
  if (!Session) return false;
  if (Session.mode !== "mistakes") return Session.idx + 1 < Session.ids.length;
  const order = Session.order || Session.ids;
  const visited = Session.visited || {};
  return order.some((id, index) => index !== Session.idx && !visited[String(id)] && DB.isMistake(id));
}
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function openTask(id) {
  const task = TASKS.find(t => String(t.id) === String(id));
  if (!task) { toast("Задание не найдено"); return; }
  id = task.id;
  Session = { ids: [id], idx: 0, mode: "single", exam: false, startedAt: Date.now(), timeLimit: 0, results: {}, order: [id], taskMap: { [String(id)]: task } };
  go("solve", { state: "input", input: "" });
}

Screens.solve = function () {
  if (!Session) { goTab("tasks"); return ""; }
  const id = Session.ids[Session.idx];
  const t = currentSessionTask();
  if (!t) { toast("Задание не найдено"); goTab("tasks"); return ""; }
  const taskNo = taskLineNo(t);
  const a = DB.ans(id);
  const st = App.state.params.state || (a && a.correct ? "correct" : "input");
  const stObj = App.state.params;
  return `
  <header class="topbar">
    ${Session.mode !== "single" ? `<button class="tb-btn" onclick="exitSession()">${I.close()}</button>` : `<button class="tb-btn" onclick="exitSession()">${I.back()}</button>`}
    <div class="grow">
      <div class="tb-title">${Session.ids.length > 1 ? `№${taskNo} · ${Session.idx + 1}/${Session.ids.length}` : `Задание №${taskNo}`}</div>
      <div class="tb-sub">${LEVELS[t.level].t} · #${t.id}</div>
    </div>
    ${Session.exam ? `<div class="pill gray" id="tmr">${I.clock()} ${fmtTime(remaining())}</div>` : ""}
    <button class="tb-btn" onclick="openSheet('sheet')">${I.list()}</button>
  </header>
  <div class="content no-nav" style="${Session.exam ? "padding-bottom:120px" : Session.mode === "variant" ? "padding-bottom:88px" : "padding-bottom:24px"}">
    ${Session.ids.length > 1 ? `<div class="bar" style="height:5px;margin-bottom:14px"><i style="width:${Math.round((Session.idx) / Session.ids.length * 100)}%"></i></div>` : ""}

    <div class="task-text">${esc(t.q)}</div>

    <div class="card rows-card mt">
      ${rowsBlockHTML(t, stObj)}
    </div>

    ${st === "input" ? inputBlockHTML(t, stObj) : resultBlockHTML(t, st, stObj)}

    ${st !== "input" ? `
      <div class="mt-l">
        <button class="btn block" onclick="nextTask()">${hasNextTask() ? "Следующее задание" : "Завершить"} ${I.arrow()}</button>
        <button class="btn ghost block mt-s" onclick="retryTask()">${I.refresh()} Решить заново</button>
      </div>` : ""}

    <div class="tiny muted mt" style="text-align:center;padding-bottom:8px">Источник: ${taskSourceHTML(t)}</div>
  </div>
  ${st !== "input" || Session.mode === "variant" ? navHTML() : ""}
  ${st === "input" && Session.exam ? `<div style="height:0"></div>` : ""}`;
};


/* блоки экрана задания — переопределяются в app_v6.js (интерактивные пропуски) */
function rowsBlockHTML(t, st) { return t.rows.map(r => rowHTML(r, st, t)).join(""); }
function inputBlockHTML(t, stObj) {
  const value = String(stObj.input || "");
  const slots = answerSlotCount(t);
  const digits = Array.from({ length: slots }, (_, index) => String(index + 1));
  return `
      <div class="mt">
        <div class="row tight"><span class="tiny muted">Ответ — цифрами, без пробелов и запятых</span></div>
        <div class="row mt-s">
          <input id="ansInput" inputmode="none" readonly autocomplete="off" maxlength="${slots}" placeholder="Например 235" value="${esc(value)}"
            aria-label="Ваш ответ цифрами"
            style="flex:1;height:50px;border-radius:13px;border:1px solid var(--line);padding:0 14px;font-size:17px;font-weight:700;letter-spacing:2px;color:var(--ink);outline:0;background:var(--surface);min-width:0">
          <button class="btn" style="width:56px;padding:0" onclick="submitAnswer()" aria-label="Проверить ответ">${I.send()}</button>
        </div>
        <div class="task-keyboard" role="group" aria-label="Цифровая клавиатура">
          ${digits.map(n => `<button class="task-key num-key ${value.indexOf(n) >= 0 ? "on" : ""}" onclick="tapNum('${n}')" aria-pressed="${value.indexOf(n) >= 0}">${n}</button>`).join("")}
        </div>
      </div>
    `;
}

function remaining() {
  if (!Session || !Session.timeLimit) return 0;
  return Session.timeLimit - (Date.now() - Session.startedAt) / 1000;
}

function rowHTML(r, st, t) {
  const stt = st.state || "input";
  const sel = String(st.input || "").indexOf(String(r.n)) >= 0;
  const ex = (t.expl || []).find(e => e.n === r.n);
  let words = "";
  if (r.label != null) {
    words = esc(r.label);
  } else {
    (r.parts || []).forEach((p, pi) => {
      if (pi > 0) words += ", ";
      words += `<span class="wd">` + esc(p[0]) + `<span class="blank ${stt === "input" && sel ? "active" : ""}"></span>` + esc(p[1]) + `</span>`;
    });
  }
  let tail = "";
  if (stt !== "input" && ex) tail = `<span class="row-tag ${ex.ok ? "ok" : "bad"}">${ex.ok ? "✓" : "✕"}</span>`;
  return `<div class="row-line ${stt === "input" && sel ? "sel" : ""}" ${stt === "input" ? `onclick="toggleRow(${r.n})"` : ""}>
    <div class="row-n ${stt === "input" && sel ? "onn" : ""}">${r.n}</div>
    <div class="row-words">${words}</div>${tail}</div>`;
}

function toggleRow(n) {
  const inp = $("#ansInput");
  if (!inp) return;
  let v = inp.value;
  if (v.indexOf(String(n)) >= 0) v = v.replace(String(n), "");
  else if (v.length < answerSlotCount(currentSessionTask())) v += String(n);
  inp.value = v.split("").sort().join("");
  previewInput(inp.value);
  haptic(8);
}
function toggleRowOnly(n) { toggleRow(n); }
function standardRuleText(id, line) {
  const shared = window.ORTHO_RULE_TEXT && window.ORTHO_RULE_TEXT[id];
  if (shared) return shared;
  const list = (window.LINE_THEORY && window.LINE_THEORY[line]) || [];
  const rule = list.find(x => x.id === id);
  return rule ? ((rule.rows || []).map(x => x.r).filter(Boolean)[0] || rule.title) : "";
}
function explanationRulesHTML(t, e) {
  const keys = e.ruleKeys || [];
  const texts = keys.map(k => standardRuleText(k, taskLineNo(t))).filter(Boolean);
  if (!texts.length) return "";
  return `<div class="rule-standard"><b>Правило:</b> ${esc(texts.join(" "))}</div>`;
}
function commonRulesHTML(t) {
  if ((t.expl || []).some(e => e.ruleKeys && e.ruleKeys.length)) return "";
  const line = taskLineNo(t);
  const ids = t.theory || [];
  const items = ids.map(id => {
    const list = (window.LINE_THEORY && window.LINE_THEORY[line]) || [];
    const rule = list.find(x => x.id === id);
    const text = standardRuleText(id, line);
    return text ? `<div><b>${esc(rule ? rule.title : id)}:</b> ${esc(text)}</div>` : "";
  }).filter(Boolean);
  return items.length ? `<div class="rule-standard common-rules"><b>Общие правила задания</b>${items.join("")}</div>` : "";
}

function resultBlockHTML(t, st, stObj) {
  const ok = st === "correct";
  return `
  <div class="card mt" style="padding:14px;border-color:${ok ? "var(--green)" : "var(--red)"};background:${ok ? "var(--green-soft)" : "var(--red-soft)"}">
    <div class="row tight">
      <div class="icon-tile ${ok ? "green" : "red"}" style="width:30px;height:30px;border-radius:9px">${ok ? I.check() : I.cross()}</div>
      <div class="grow"><div class="bold" style="font-size:15px">${ok ? "Верно!" : "Не совсем"}</div>
      <div class="tiny muted">Ваш ответ: <b>${esc((stObj.user || "—").toUpperCase())}</b> · Правильный: <b style="color:${ok ? "var(--green)" : "var(--red)"}">${esc(t.answer)}</b>${answerSpellout(t)}</div>
      ${!ok && (t.expl || []).some(e => e.let) ? '<div class="tiny muted mt-s">Нужные буквы показаны в задании выше.</div>' : ""}</div>
    </div>
  </div>

  <div class="sect"><div class="t">${I.bulb()} Разбор</div>${t.theory && t.theory.length ? `<button class="a" onclick="openTheory('${t.theory[0]}',${taskLineNo(t)})">правило →</button>` : ""}</div>
  <div class="expl">
    ${commonRulesHTML(t)}
    ${t.solutionIntro ? `<div class="rule-standard solution-intro">${esc(t.solutionIntro)}</div>` : ""}
    ${t.expl.map(e => `
      <div class="rule">
        <div class="row-n" style="width:18px">${e.n}</div>
        <div class="grow">
          <div class="w">${esc(e.status || (taskLineNo(t) === 4 ? (e.ok ? "В слове ошибка в ударении" : "Ударение поставлено верно") : taskLineNo(t) === 15 ? (e.ok ? `Пишется ${t.targetLetter || "НН"}` : `Пишется ${t.targetLetter === "Н" ? "НН" : "одна Н"}`) : (e.ok ? "Ряд подходит" : "Ряд не подходит")))}<span class="tag ${e.ok ? "tag-ok" : "tag-bad"}">${e.ok ? "✓" : "✕"}</span></div>
          <div class="e">${esc(e.e)}</div>
          ${explanationRulesHTML(t, e)}
        </div>
      </div>`).join("")}
    <div class="exc mt-s" style="background:var(--primary-soft);color:var(--primary)">Ответ: <b>${esc(t.answer)}</b> — ${taskLineNo(t) === 4 ? "укажите номер слова с ошибкой." : "запишите номера подряд, без пробелов и запятых."}</div>
  </div>

  ${t.theory && t.theory.length ? `<div class="mt">
    <button class="btn ghost block sm" onclick="openTheory('${t.theory[0]}',${taskLineNo(t)})">${I.theory()} Открыть теорию по теме</button>
  </div>` : ""}`;
}

/* «45 — это 4 + 5: ряд 4 (Я, Я), ряд 5 (А, А)» */
function answerSpellout(t) {
  const best = (typeof answersOf === "function" ? answersOf(t) : [t.answer])[0] || "";
  const nums = String(best).split("");
  if (nums.length < 2) return "";
  const chunks = nums.map(n => {
    const ex = (t.expl || []).find(e => String(e.n) === n);
    const let_ = ex && ex.let ? ex.let.map(x => x || "—").join(", ") : "";
    return let_ ? `ряд ${n}: ${let_}` : `ряд ${n}`;
  });
  return `<div class="tiny muted mt-s">${esc(best)} — это ${esc(chunks.join(" · "))}</div>`;
}

/* короткий итог проверки в режиме пропусков */
function gapCheckSummary(t, good) {
  const ans = (typeof answersOf === "function" ? answersOf(t) : [t.answer]).join(" или ");
  return `<div class="tiny muted mt-s">${good ? "Верно! Запись ответа: " : "Верный ответ: "}<b>${esc(ans)}</b>${
    good ? "" : " · буквы для каждого ряда показаны подчёркнутым выше"}</div>`;
}

function previewInput(v) {
  App.state.params.input = String(v || "").replace(/[^0-9]/g, "");
  const t = currentSessionTask();
  $$(".num-key").forEach(key => {
    const on = App.state.params.input.indexOf(key.textContent.trim()) >= 0;
    key.classList.toggle("on", on);
    key.setAttribute("aria-pressed", on ? "true" : "false");
  });
  if (!t) return;
  const cont = $(".rows-card");
  if (!cont) return;
  const sel = App.state.params.input;
  const lines = $$(".row-line", cont);
  t.rows.forEach((r, i) => {
    const line = lines[i];
    if (!line) return;
    const on = sel.indexOf(String(r.n)) >= 0;
    line.classList.toggle("sel", on);
    const nEl = $(".row-n", line);
    if (nEl) nEl.classList.toggle("onn", on);
    $$(".blank", line).forEach(b => b.classList.toggle("active", on));
  });
}
function tapNum(n) {
  const inp = $("#ansInput");
  if (!inp) return;
  if (inp.value.indexOf(n) >= 0) inp.value = inp.value.replace(n, "");
  else if (inp.value.length < answerSlotCount(currentSessionTask())) inp.value += n;
  inp.value = inp.value.split("").sort().join("");
  previewInput(inp.value);
  haptic(8);
}
function clearAns() { const inp = $("#ansInput"); if (inp) { inp.value = ""; previewInput(""); } }

function submitAnswer() {
  const t = currentSessionTask();
  if (!t) { toast("Задание не найдено"); return; }
  const inp = $("#ansInput");
  const val = (inp ? inp.value : "").replace(/[^0-9]/g, "");
  if (!val) { toast("Введите номера ответов"); return; }
  if (val.length < 1) return;
  const good = normAnswer(val).join("") === normAnswer(t.answer).join("");
  const dt = Math.round((Date.now() - Session.startedAt) / 1000);
  App.state.params = { state: good ? "correct" : "wrong", user: val, input: "" };
  Session.results[t.id] = good;
  DB.setAns(t.id, good, val, dt);
  DB.touchStreak();
  haptic(good ? [14] : [20, 60, 20]);
  render(true);
  scrollPageTo(0);
  const card = $(".content"); if (card) card.scrollTop = 0;
}
function retryTask() {
  const _t = currentSessionTask();
  if (_t && DB.data.gaps) { delete DB.data.gaps[_t.id]; DB.save(); }
  App.state.params = { state: "input", input: "" };
  render(true);
}
function nextTask() {
  if (Session.mode === "mistakes") {
    const order = Session.order || Session.ids;
    const visited = Session.visited || (Session.visited = {});
    const currentId = Session.ids[Session.idx];
    visited[String(currentId)] = true;
    let nextIndex = -1;
    for (let step = 1; step < order.length; step++) {
      const index = (Session.idx + step) % order.length;
      const id = order[index];
      if (!visited[String(id)] && DB.isMistake(id)) { nextIndex = index; break; }
    }
    if (nextIndex < 0) { finishSession(); return; }
    Session.idx = nextIndex;
  } else if (Session.idx + 1 < Session.ids.length) {
    Session.idx++;
  } else {
    finishSession();
    return;
  }
  App.state.params = { state: "input", input: "" };
  render(true);
  scrollPageTo(0);
}
function finishSession() {
  const res = Session.results || {};
  const order = Session.order || Session.ids;
  const total = order.length;
  const correct = order.filter(id => res[id] === true).length;
  DB.data.sessions.push({ ts: Date.now(), correct, total, mode: Session.mode, lines: Session.variantLines || [] });
  DB.save();
  go("result", { correct, total, mode: Session.mode });
}
function exitSession() {
  if (Object.keys(Session.results).length) { finishSession(); return; }
  App.state.history.pop();
  const h = App.state.history.pop();
  goTab(h && h.screen && Screens[h.screen] ? h.screen : "tasks");
}

/* ---------------- результат ---------------- */
Screens.result = function () {
  const p = App.state.params;
  const pct = Math.round((p.correct / p.total) * 100);
  const msg = pct >= 90 ? "Отлично! Так держать 💪" : pct >= 70 ? "Хорошо, но есть что доработать" : pct >= 40 ? "Неплохо для начала" : "Стоит повторить теорию";
  const emoji = pct >= 90 ? "🏆" : pct >= 70 ? "👍" : pct >= 40 ? "🙂" : "📚";
  return `
  <header class="topbar"><div class="tb-grow"></div><button class="tb-btn" onclick="goTab('home')">${I.close()}</button></header>
  <div class="content no-nav">
    <div class="big-emoji">${emoji}</div>
    <div class="h1 mt" style="text-align:center">Тренировка завершена</div>
    <div class="small muted mt-s" style="text-align:center">${msg}</div>
    <div class="result-ring mt-l" style="--p:${pct}"><b>${pct}%</b></div>
    <div class="row mt" style="justify-content:center;">
      <div style="text-align:center"><div class="bold" style="font-size:20px;color:var(--green)">${p.correct}</div><div class="tiny muted">верно</div></div>
      <div style="text-align:center"><div class="bold" style="font-size:20px;color:var(--red)">${p.total - p.correct}</div><div class="tiny muted">ошибок</div></div>
      <div style="text-align:center"><div class="bold" style="font-size:20px">${p.total}</div><div class="tiny muted">всего</div></div>
    </div>
    <div class="mt-l"></div>
    <button class="btn block" onclick="startTrain('${p.mode === "exam" ? "exam" : "mix"}')">${I.refresh()} Ещё тренировка</button>
    <button class="btn ghost block mt-s" onclick="startTrain('mistakes')">${I.target()} Разобрать ошибки</button>
    <button class="btn ghost block mt-s" onclick="goTab('stats')">${I.stats()} Посмотреть аналитику</button>
  </div>`;
};

/* ---------------- теория ---------------- */
function theoryForLine(line) {
  return (window.LINE_THEORY && window.LINE_THEORY[Number(line)]) || [];
}
function selectedTheoryLine() {
  const p = App.state.params || {};
  const selected = Number(p.theoryLine || 0);
  return selected && theoryForLine(selected).length ? selected : 0;
}
function selectTheoryLine(line) {
  const n = Number(line);
  if (!theoryForLine(n).length) return;
  DB.data.settings.theoryLine = n;
  DB.save();
  App.state.params = Object.assign({}, App.state.params, { theoryLine: n, q: "" });
  render(true);
}
function trainTheoryLine(line) {
  const n = Number(line);
  if (!window.LINE_BANKS[n]) { toast("Для этого типа заданий пока нет банка"); return; }
  DB.data.settings.line = n;
  DB.save();
  window.applyLine(true);
  startTrain("mix");
}
Screens.theory = function () {
  const p = App.state.params || {};
  const line = selectedTheoryLine();
  if (!line) {
    return `
    <header class="topbar">
      <div class="grow"><div class="tb-title">Теория</div><div class="tb-sub">Сначала выберите номер задания</div></div>
    </header>
    <div class="content">
      <div class="card pad">
        <div class="bold">По какому заданию открыть теорию?</div>
        <div class="small muted mt-s">Выберите номер: правила, примеры и тренировка будут относиться только к этому типу/номеру.</div>
      </div>
      <div class="list mt">
        ${window.readyLines().map(n => {
          const info = window.LINE_INFO[n] || {};
          const count = theoryForLine(n).length;
          return `<button class="list-row" onclick="selectTheoryLine(${n})">
            <div class="icon-tile indigo">${n}</div>
            <div class="grow"><div class="lr-t">Задание №${n} · ${esc(info.short || info.name || "")}</div><div class="lr-s">${esc(info.topic || info.name || "Теория")}</div></div>
            <span class="pill indigo">${count} ${decl(count, "правило", "правила", "правил")}</span>
          </button>`;
        }).join("")}
      </div>
      <div class="tiny muted mt" style="text-align:center">Номера 4, 9 и 10 доступны вместе с остальными готовыми типами заданий.</div>
    </div>
    ${navHTML()}`;
  }
  const rules = theoryForLine(line);
  const info = window.LINE_INFO[line] || { name: "Задание №" + line, topic: "" };
  const q = (p.q || "").toLowerCase();
  const matched = rules.filter(t => !q || t.title.toLowerCase().indexOf(q) >= 0 || t.rows.some(r => (r.s + r.r + r.e).toLowerCase().indexOf(q) >= 0));
  const groups = {};
  matched.forEach(t => { groups[t.group] = groups[t.group] || []; groups[t.group].push(t); });
  return `
  <header class="topbar">
    <div class="grow"><div class="tb-title">Теория · №${line}</div><div class="tb-sub">${rules.length} ${decl(rules.length, "правило", "правила", "правил")} · ${esc(info.short || info.name)}</div></div>
    <button class="tb-btn" onclick="chooseTheoryLine()" aria-label="Выбрать другой номер задания" title="Выбрать номер">${I.layers()}</button>
    <button class="tb-btn" onclick="trainTheoryLine(${line})" aria-label="Тренировать задание №${line}">${I.play()}</button>
  </header>
  <div class="content">
    <div class="hscroll theory-tabs" role="tablist" aria-label="Номер задания">
      ${window.readyLines().map(n => `<button class="chip ${line === n ? "on" : ""}" role="tab" aria-selected="${line === n}" onclick="selectTheoryLine(${n})">№${n}</button>`).join("")}
    </div>
    <div class="tiny muted mt-s">${esc(info.topic || info.name)} · показана теория только для задания №${line}</div>
    <div class="search mt">${I.search()}<input placeholder="Найти правило" value="${esc(p.q || "")}" oninput="theorySearch(this.value)"></div>
    ${Object.keys(groups).map(g => `
      <div class="sect"><div class="t">${esc(g)}</div><div class="tiny muted">${groups[g].length}</div></div>
      ${groups[g].map(t => `
        <div class="acc" id="acc-${t.id}">
          <button onclick="toggleAcc('${t.id}')">
            <span class="n">${t.num}</span>
            <span class="t">${esc(t.title)}</span>
            <span class="c">${I.chev()}</span>
          </button>
          <div class="body">
            ${t.rows.map(r => `<div class="rule-box"><div class="rt">${esc(r.s)}</div><div class="rr">${esc(r.r)}</div><div class="re"><b>Например:</b> ${esc(r.e)}</div></div>`).join("")}
            ${t.exc ? `<div class="exc"><b>Важно:</b> ${esc(t.exc)}</div>` : ""}
            <button class="btn soft sm block mt-s" onclick="trainTheoryRule(${line},'${t.id}')">Потренировать это правило</button>
          </div>
        </div>`).join("")}
    `).join("")}
    ${matched.length ? "" : `<div class="empty"><div class="ic">${I.search()}</div><div class="h">Правило не найдено</div><div class="p">Попробуйте другой запрос или очистите поиск.</div></div>`}
    <div class="card pad mt-l soft-card">
      <div class="row tight">${I.info()}<div class="bold" style="font-size:14px">Как пользоваться</div></div>
      <div class="small muted mt-s">Здесь показаны только правила задания №${line}; примеры и тренировка относятся к этому номеру.</div>
    </div>
    <div class="tiny muted mt" style="text-align:center">Источник теории: ${esc(info.topic || info.name)} · подготовка к заданию №${line}</div>
  </div>
  ${navHTML()}`;
};
function chooseTheoryLine() {
  App.state.params = {};
  render(true);
}
function toggleAcc(id) {
  const el = document.getElementById("acc-" + id);
  if (el) el.classList.toggle("open");
  haptic(6);
}
let thT = null;
function theorySearch(v) {
  clearTimeout(thT);
  thT = setTimeout(() => {
    App.state.params = Object.assign({}, App.state.params, { q: v });
    render(true);
  }, 220);
}
function openTheory(id, line) {
  const preferred = Number(line || (App.state.params && App.state.params.theoryLine) || window.currentLine());
  let selected = preferred;
  if (!theoryForLine(selected).some(t => t.id === id)) {
    const lines = window.readyLines();
    for (let i = 0; i < lines.length; i++) {
      if (theoryForLine(lines[i]).some(t => t.id === id)) { selected = lines[i]; break; }
    }
  }
  App.state.screen = "theory";
  App.state.tab = "theory";
  App.state.params = { theoryLine: selected };
  DB.data.settings.theoryLine = selected;
  DB.save();
  render();
  setTimeout(() => {
    const el = document.getElementById("acc-" + id);
    if (el) { el.classList.add("open"); const y = el.getBoundingClientRect().top + pageScrollTop() - 70; scrollPageTo(y); }
  }, 60);
}

/* ---------------- аналитика ---------------- */
Screens.stats = function () {
  const s = DB.summary();
  const map = DB.skillStats();
  const skills = SKILLS.map(k => ({ ...k, ...(map[k.id] || { ok: 0, bad: 0, total: 0 }) }))
    .map(k => ({ ...k, pct: k.ok + k.bad ? Math.round(k.ok / (k.ok + k.bad) * 100) : -1, seen: k.ok + k.bad }))
    .sort((a, b) => a.pct - b.pct);
  const seen = skills.filter(x => x.seen > 0);
  const sessions = DB.data.sessions.slice(-10);
  const maxTotal = Math.max(1, ...sessions.map(x => x.total));
  return `
  <header class="topbar"><div class="grow"><div class="tb-title">Аналитика</div><div class="tb-sub">Прогресс по заданию №${window.META.taskNo}</div></div></header>
  <div class="content">
    <div class="hero">
      <div class="row" style="justify-content:space-between;align-items:flex-start">
        <div><h3>${s.correct} из ${s.total} решено верно</h3><p>Точность ${s.attempts ? Math.round(s.correct / s.attempts * 100) : 0}% · ${decl(DB.streakCount(), "день", "дня", "дней")} подряд</p></div>
        <div class="pill" style="background:rgba(255,255,255,.18);color:#fff">${I.fire()} ${DB.streakCount()}</div>
      </div>
      <div class="mt" style="margin-top:14px"><div class="bar"><i style="width:${s.pct}%"></i></div></div>
    </div>

    <div class="stat-grid mt">
      <div class="stat"><div class="v" style="color:var(--green)">${s.correct}</div><div class="l">Верно решено</div></div>
      <div class="stat"><div class="v" style="color:var(--red)">${s.wrong}</div><div class="l">С ошибкой</div></div>
      <div class="stat"><div class="v">${s.attempts}</div><div class="l">Всего попыток</div></div>
      <div class="stat"><div class="v">${s.total - s.solved}</div><div class="l">Осталось решить</div></div>
    </div>

    <div class="sect"><div class="t">Слабые темы</div><button class="a" onclick="startTrain('weak')">тренировать →</button></div>
    ${seen.length ? `<div class="list">${seen.slice(0, 5).map(k => `
      <div class="list-row">
        <div class="grow">
          <div class="row" style="justify-content:space-between"><div class="lr-t" style="font-size:13.5px">${esc(k.t)}</div><div class="tiny bold" style="color:${k.pct >= 70 ? "var(--green)" : k.pct >= 40 ? "var(--amber)" : "var(--red)"}">${k.pct}%</div></div>
          <div class="bar mt-s" style="height:5px"><i class="${k.pct >= 70 ? "green" : ""}" style="width:${Math.max(4, k.pct)}%;${k.pct < 40 ? "background:var(--red)" : k.pct < 70 ? "background:var(--amber)" : ""}"></i></div>
        </div>
      </div>`).join("")}</div>` : `<div class="card pad small muted">Решите несколько заданий — здесь появятся ваши слабые места.</div>`}

    <div class="sect"><div class="t">Последние тренировки</div></div>
    ${sessions.length ? `<div class="list">${sessions.slice().reverse().map(x => `
      <div class="list-row">
        <div class="icon-tile ${x.correct / x.total >= .7 ? "green" : x.correct / x.total >= .4 ? "amber" : "red"}">${I.stats()}</div>
        <div class="grow"><div class="lr-t">${x.correct} / ${x.total} верно</div><div class="lr-s">${new Date(x.ts).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}, ${new Date(x.ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</div></div>
        <div class="pill ${x.correct / x.total >= .7 ? "green" : x.correct / x.total >= .4 ? "amber" : "red"}">${Math.round(x.correct / x.total * 100)}%</div>
      </div>`).join("")}</div>` : `<div class="empty"><div class="ic">${I.stats()}</div><div class="h">Пока нет тренировок</div><div class="p">Начните с короткой подборки из 5 заданий</div><button class="btn sm mt" onclick="startTrain('mix')">Начать</button></div>`}

    <div class="sect"><div class="t">Активность</div><div class="tiny muted">7 дней</div></div>
    <div class="card pad">${weekDots()}</div>
  </div>
  ${navHTML()}`;
};

/* ---------------- профиль / ещё ---------------- */
Screens.profile = function () {
  const s = DB.summary();
  const dev = (() => { try { return JSON.parse((window.Native && window.Native.deviceInfo) ? window.Native.deviceInfo() : "null"); } catch (e) { return null; } })();
  return `
  <header class="topbar"><div class="grow"><div class="tb-title">Ещё</div><div class="tb-sub">Профиль и настройки</div></div></header>
  <div class="content">
    <div class="card pad row">
      <div style="width:52px;height:52px;border-radius:17px;background:var(--primary-soft);display:flex;align-items:center;justify-content:center;color:var(--primary);font-weight:800;font-size:20px">Я</div>
      <div class="grow"><div class="bold" style="font-size:16px">Ученик</div><div class="tiny muted mt-s">ЕГЭ · Русский язык · задание №${window.META.taskNo}</div></div>
      <div class="ring" style="--p:${s.pct};--sz:46px"><b style="font-size:11px">${s.pct}%</b></div>
    </div>

    <div class="sect"><div class="t">Мои задания</div></div>
    <div class="list">
      <button class="list-row" onclick="goTab('tasks');setFilter('fav')"><div class="icon-tile red">${I.heart(true)}</div><div class="grow"><div class="lr-t">Избранное</div><div class="lr-s">${DB.data.favorites.length} ${decl(DB.data.favorites.length, "задание", "задания", "заданий")}</div></div>${I.chev()}</button>
      <button class="list-row" onclick="goTab('tasks');setFilter('wrong')"><div class="icon-tile amber">${I.target()}</div><div class="grow"><div class="lr-t">С ошибками в этом типе</div><div class="lr-s">${TASKS.filter(t => DB.isMistake(t.id)).length} заданий · фильтр списка</div></div>${I.chev()}</button>
      <button class="list-row" onclick="startTrain('mistakes')"><div class="icon-tile red">${I.refresh()}</div><div class="grow"><div class="lr-t">Разобрать ошибки по всем типам</div><div class="lr-s">${allMistakeTasks().length} заданий в очереди</div></div>${I.chev()}</button>
      <button class="list-row" onclick="goTab('stats')"><div class="icon-tile green">${I.stats()}</div><div class="grow"><div class="lr-t">Аналитика</div><div class="lr-s">Прогресс и слабые темы</div></div>${I.chev()}</button>
    </div>

    <div class="sect"><div class="t">Настройки</div></div>
    <div class="list">
      <div class="list-row sw-row">
        <div class="icon-tile gray">${I.info()}</div>
        <div class="grow"><div class="lr-t">Вибрация при ответе</div><div class="lr-s">Короткий отклик на нажатие</div></div>
        <i class="switch ${DB.data.settings.vibe !== false ? "on" : ""}" onclick="toggleSetting('vibe',this)"></i>
      </div>
      <div class="list-row sw-row">
        <div class="icon-tile gray">${I.refresh()}</div>
        <div class="grow"><div class="lr-t">Перемешивать задания</div><div class="lr-s">В тренировке «Микс»</div></div>
        <i class="switch ${DB.data.settings.shuffle !== false ? "on" : ""}" onclick="toggleSetting('shuffle',this)"></i>
      </div>
      ${navigationSettingsHTML()}
    </div>

    <div class="sect"><div class="t">Приложение</div></div>
    <div class="list">
      <button class="list-row" onclick="go('about')"><div class="icon-tile indigo">${I.info()}</div><div class="grow"><div class="lr-t">О приложении</div><div class="lr-s">Типы заданий, режим ответа, версия ${esc(window.APP_VERSION || "")}</div></div><span class="chev">${I.chev()}</span></button>
    </div>

    <div class="sect"><div class="t">Данные</div></div>
    <div class="list">
      <button class="list-row" onclick="exportData()"><div class="icon-tile gray">${I.db()}</div><div class="grow"><div class="lr-t">Выгрузить прогресс</div><div class="lr-s">Скопировать JSON в буфер</div></div>${I.chev()}</button>
      <button class="list-row" onclick="resetAll()"><div class="icon-tile red">${I.trash()}</div><div class="grow"><div class="lr-t" style="color:var(--red)">Сбросить прогресс</div><div class="lr-s">Удалить ответы и историю</div></div>${I.chev()}</button>
    </div>

    <div class="sect"><div class="t">Версия</div></div>
    <div class="card pad">
      <div class="row" style="justify-content:space-between"><div class="bold">Репет 11</div><div class="pill gray">v${window.APP_VERSION || "1.0"}</div></div>
      <div class="small muted mt-s">Тренажёр русского языка. Доступно ${window.readyLines().length} ${decl(window.readyLines().length, "тип", "типа", "типов")} заданий: ${window.readyLines().map(n => "№" + n).join(", ")}. Работает офлайн, без рекламы и регистрации; источник указан в каждой карточке.</div>
      <div class="tiny muted mt">Устройство: ${dev ? esc(dev.model) + " · Android " + esc(dev.v) : "веб-превью"}</div>
    </div>
  </div>
  ${navHTML()}`;
};
function toggleSetting(k, el) {
  const v = DB.data.settings[k] !== false;
  DB.data.settings[k] = !v;
  DB.save();
  const sw = el ? (el.classList.contains("switch") ? el : el.querySelector(".switch")) : null;
  if (sw) sw.classList.toggle("on", !v);
  haptic(8);
}
function exportData() {
  const txt = JSON.stringify(DB.data, null, 2);
  const ta = document.createElement("textarea");
  ta.value = txt; document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); toast("Прогресс скопирован в буфер"); } catch (e) { toast("Не удалось скопировать"); }
  document.body.removeChild(ta);
}
function resetAll() {
  if (confirm("Сбросить весь прогресс? Это действие нельзя отменить.")) {
    DB.reset();
    toast("Прогресс сброшен");
    render(true);
  }
}

/* ---------------- шторки ---------------- */
function openSheet(kind) {
  const el = $("#sheet"), sc = $("#scrim");
  if (!el) return;
  el.innerHTML = sheetHTML(kind);
  el.classList.add("on"); sc.classList.add("on"); document.body.classList.add("sheet-open");
  App.state.sheet = kind;
}
function closeSheet() {
  const el = $("#sheet"), sc = $("#scrim");
  if (el) el.classList.remove("on");
  if (sc) sc.classList.remove("on");
  document.body.classList.remove("sheet-open");
  App.state.sheet = null;
}
function sheetHTML(kind) {
  if (kind === "sheet") {
    return `<div class="handle"></div><div class="st">Навигатор по заданиям</div>
      <div class="sum-grid">${Session.ids.map((id, i) => {
        const r = Session.results[id];
        const cls = (i === Session.idx ? "cur " : "") + (r === true ? "ok" : r === false ? "bad" : "");
        return `<button class="sum-cell ${cls}" onclick="jumpTo(${i})" aria-current="${i === Session.idx}">${i + 1}</button>`;
      }).join("")}</div>
      <div class="row mt legend"><span class="row tight tiny muted"><i style="width:10px;height:10px;border-radius:3px;background:var(--green-soft);border:1px solid var(--green);display:block"></i> верно</span>
      <span class="row tight tiny muted"><i style="width:10px;height:10px;border-radius:3px;background:var(--red-soft);border:1px solid var(--red);display:block"></i> ошибка</span></div>
      <button class="btn soft block mt" onclick="finishSession();closeSheet()">Завершить тренировку</button>`;
  }
  if (kind === "lines") {
    const cur = window.currentLine();
    return `<div class="handle"></div><div class="st">Типы заданий</div>
      <div class="sheet-lines">${window.linesSummary().map(l => `
        <button class="line-row ${l.id === cur ? "on" : ""} ${l.ready ? "" : "dim"}"
                onclick="${l.ready ? `switchLine(${l.id});closeSheet()` : `toast('Тип/номер №${l.id} в разработке')`}">
          <div class="lr-num">${l.id}</div>
          <div class="grow">
            <div class="lr-t">Задание №${l.id}</div>
            <div class="lr-s">${esc(l.name)}</div>
          </div>
          ${l.ready
            ? `<div class="lr-meta"><b>${l.correct}/${l.total}</b><span>решено</span></div>
               ${l.id === cur ? `<span class="pill indigo">открыто</span>` : ""}`
            : `<span class="tiny muted">скоро</span>`}
        </button>`).join("")}
      </div>
      <div class="mini-note mt">Доступно ${window.readyLines().length} ${decl(window.readyLines().length, "тип", "типа", "типов")} заданий с учебным банком. Прогресс по каждому типу считается отдельно — переключайтесь здесь.</div>
      <button class="btn soft block mt" onclick="closeSheet();go('about')">Все типы заданий и версия</button>`;
  }
  if (kind === "progress") {
    const s = DB.summary();
    return `<div class="handle"></div><div class="st">Прогресс</div>
      <div class="row" style="justify-content:space-between"><div class="small muted">Решено верно</div><div class="bold">${s.correct} из ${s.total}</div></div>
      <div class="bar mt-s mt"><i style="width:${s.pct}%"></i></div>
      <div class="stat-grid mt">
        <div class="stat"><div class="v" style="color:var(--green)">${s.correct}</div><div class="l">верно</div></div>
        <div class="stat"><div class="v" style="color:var(--red)">${s.wrong}</div><div class="l">с ошибкой</div></div>
      </div>
      <button class="btn block mt" onclick="closeSheet();goTab('stats')">Подробная аналитика</button>`;
  }
  return "";
}
function jumpTo(i) { Session.idx = i; App.state.params = { state: "input", input: "" }; closeSheet(); render(true); scrollPageTo(0); }

/* ---------------- рендер ---------------- */
function render(keepScroll) {
  if (typeof applyNavigationLayout === "function") applyNavigationLayout();
  const y = pageScrollTop();
  const app = $("#app");
  const fn = Screens[App.state.screen] || Screens.home;
  const isTab = ["home", "tasks", "theory", "stats", "profile"].indexOf(App.state.screen) >= 0;
  if (isTab) App.state.tab = App.state.screen;
  app.innerHTML = `<div class="screen">${fn()}</div>`;
  if (!isTab) App.state.tab = App.state.tab || "home";
  if (keepScroll) scrollPageTo(y);
  // таймер мини-экзамена
  clearInterval(App.state.timer);
  if (App.state.screen === "solve" && Session && Session.exam) {
    App.state.timer = setInterval(() => {
      const el = document.getElementById("tmr");
      const left = remaining();
      if (el) el.innerHTML = `${I.clock()} ${fmtTime(left)}`;
      if (left <= 0) { clearInterval(App.state.timer); toast("Время вышло"); finishSession(); }
    }, 1000);
  }
}

/* ---------------- старт ---------------- */
function boot() {
  DB.load();
  if (window.Native && window.Native.ready) { try { window.Native.ready(); } catch (e) {} }
  goTab("home");
  document.addEventListener("visibilitychange", () => { if (!document.hidden) DB.touchStreak(); });
}
/* load-listener moved to the end */

/* ============================================================
   v3: онбординг, вариант ЕГЭ, карточки, достижения
   ============================================================ */

/* ---------- карточки (из теории, ~40 шт.) ---------- */
window.FLASHCARDS = (function () {
  const out = [];
  THEORY.forEach(t => t.rows.forEach((r, i) => {
    out.push({
      id: t.id + ":" + i, skill: t.id, group: t.group, title: t.title,
      front: r.s, back: r.r, ex: r.e, exc: t.exc
    });
  }));
  return out;
})();

const ONBOARD = [
  { art: "🎯", t: "Выберите тип/номер задания", p: "Тренируйтесь по доступным банкам: интерактивные задания, мгновенная проверка и разбор каждого ответа. Типы заданий переключаются в один тап." },
  { art: "📚", t: "Теория, которая работает", p: "Правила по каждому типу задания: сигнал в слове → что писать, с примерами и подсказками. Плюс 7 тем оформления и разбор ошибок." },
  { art: "🔥", t: "Привычка решать каждый день", p: "Серия дней, слабые темы, карточки для памяти и полный вариант с оценкой. Без рекламы и регистрации — всё офлайн." }
];

Screens.onboard = function () {
  const i = App.state.params.i || 0;
  const s = ONBOARD[i];
  const last = i === ONBOARD.length - 1;
  return `
  <div class="center-wrap">
    <div style="text-align:center">
      <div class="logo-mark" style="font-size:30px">Репет<span style="font-size:13px">11</span></div>
    </div>
    <div style="font-size:76px;text-align:center;margin:26px 0 8px;line-height:1">${s.art}</div>
    <div class="h1" style="text-align:center">${esc(s.t)}</div>
    <div class="small muted mt-s" style="text-align:center;line-height:1.55">${esc(s.p)}</div>
    <div class="row" style="justify-content:center;margin:26px 0 0">
      ${ONBOARD.map((_, k) => `<span class="onb-dot${k === i ? " on" : ""}" style="width:${k === i ? 22 : 8}px;transition:.2s;${k ? "margin-left:7px" : ""}"></span>`).join("")}
    </div>
    <div style="height:22px"></div>
    <button class="btn block" onclick="${last ? "finishOnboard()" : `onboardNext(${i + 1})`}">${last ? "Начать заниматься" : "Далее"} ${I.arrow()}</button>
    ${!last ? `<button class="btn ghost block mt-s" onclick="finishOnboard()">Пропустить</button>` :
      `<button class="btn ghost block mt-s" onclick="onboardNext(0)">Показать ещё раз</button>`}
  </div>`;
};
function onboardNext(i) { App.state.params = { i }; render(true); }
function finishOnboard() {
  DB.data.onboarded = true; DB.save();
  goTab("home");
}

/* ---------- сборщик смешанного варианта ЕГЭ ---------- */
function defaultVariantCounts() {
  const counts = {};
  const lines = window.readyLines();
  const activeLine = Number(window.ACTIVE_LINE || window.currentLine() || lines[0] || 0);
  lines.forEach(line => { counts[line] = line === activeLine ? Math.min(1, (window.LINE_BANKS[line] || []).length) : 0; });
  return counts;
}
function startVariant() {
  go("variant-builder", { counts: defaultVariantCounts() });
}
function changeVariantCount(line, delta) {
  const counts = Object.assign({}, (App.state.params || {}).counts || defaultVariantCounts());
  const total = Object.keys(counts).reduce((sum, id) => sum + (Number(counts[id]) || 0), 0);
  const bankSize = (window.LINE_BANKS[Number(line)] || []).length;
  const next = Math.max(0, Math.min(bankSize, 14, (Number(counts[line]) || 0) + delta));
  if (delta > 0 && total >= 14) { toast("В одном варианте можно выбрать не больше 14 заданий"); return; }
  counts[line] = next;
  App.state.params = Object.assign({}, App.state.params, { counts: counts });
  render(true);
}
function variantMinutes(total) { return Math.max(5, Math.ceil(total * 25 / 14)); }
Screens["variant-builder"] = function () {
  const counts = Object.assign({}, defaultVariantCounts(), (App.state.params || {}).counts || {});
  const total = Object.keys(counts).reduce((sum, id) => sum + (Number(counts[id]) || 0), 0);
  const selectedLines = window.readyLines().filter(line => Number(counts[line]) > 0).length;
  const canStart = total > 0;
  return `
  <header class="topbar">
    <button class="tb-btn" onclick="back()">${I.back()}</button>
    <div class="grow"><div class="tb-title">Составить вариант</div><div class="tb-sub">Выберите номера заданий</div></div>
  </header>
  <div class="content no-nav">
    <div class="card pad">
      <div class="bold">Свой вариант</div>
      <div class="small muted mt-s">Выберите задания по одному номеру или нескольким. Из каждого банка случайно возьмутся нужные задания; размер — от 1 до 14.</div>
    </div>
    <div class="sect"><div class="t">Типы и количество</div><div class="tiny muted">до 14 заданий</div></div>
    <div class="list variant-lines">
      ${window.readyLines().map(line => {
        const info = window.LINE_INFO[line] || {};
        const count = Number(counts[line]) || 0;
        const bank = window.LINE_BANKS[line] || [];
        return `<div class="variant-line ${count ? "selected" : ""}">
          <div class="variant-line-info">
            <div class="variant-line-number">№${line}</div>
            <div class="grow"><div class="lr-t">${esc(info.name || ("Задание №" + line))}</div><div class="lr-s">${bank.length} заданий в банке</div></div>
          </div>
          <div class="variant-counter">
            <button class="variant-step" onclick="changeVariantCount(${line},-1)" aria-label="Уменьшить количество заданий типа №${line}" ${count <= 0 ? "disabled" : ""}>−</button>
            <span class="variant-count" aria-live="polite">${count}</span>
            <button class="variant-step" onclick="changeVariantCount(${line},1)" aria-label="Увеличить количество заданий типа №${line}" ${count >= bank.length || total >= 14 ? "disabled" : ""}>+</button>
          </div>
        </div>`;
      }).join("")}
    </div>
    <div class="variant-summary mt">
      <div><div class="vs-t">Вариант</div><div class="vs-s">${total} ${decl(total, "задание", "задания", "заданий")} · примерно ${variantMinutes(total)} мин.</div></div>
      <div class="pill indigo">${selectedLines} ${decl(selectedLines, "номер", "номера", "номеров")}</div>
    </div>
    ${total === 0 ? `<div class="tiny muted mt-s">Выберите от 1 до 14 заданий по одному или нескольким номерам.</div>` : ""}
    <button class="btn block mt-l" onclick="buildVariant()" ${canStart ? "" : "disabled"}>${I.play()} Начать вариант · ${total}</button>
  </div>`;
};
function buildVariant() {
  const counts = Object.assign({}, (App.state.params || {}).counts || {});
  const requestedTotal = Object.keys(counts).reduce((sum, line) => sum + (Number(counts[line]) || 0), 0);
  if (requestedTotal > 14) { toast("В одном варианте можно выбрать не больше 14 заданий"); return; }
  const chosen = [];
  const lines = [];
  window.readyLines().forEach(line => {
    const wanted = Math.max(0, Number(counts[line]) || 0);
    if (!wanted) return;
    const bank = window.LINE_BANKS[line] || [];
    const items = shuffle(bank).slice(0, Math.min(wanted, bank.length));
    if (items.length) { chosen.push.apply(chosen, items); lines.push(line); }
  });
  if (!chosen.length) { toast("Выберите хотя бы одно задание"); return; }
  const tasks = shuffle(chosen);
  const ids = tasks.map(t => t.id);
  const taskMap = {};
  tasks.forEach(t => { taskMap[String(t.id)] = t; });
  Session = {
    ids: ids.slice(), order: ids.slice(), taskMap: taskMap, idx: 0,
    mode: "variant", exam: true, variant: true, variantLines: lines,
    startedAt: Date.now(), timeLimit: variantMinutes(ids.length) * 60, results: {}
  };
  go("solve", { state: "input", input: "" });
}

/* ---------- достижения ---------- */
const ACHS = [
  { id: "first", emoji: "🚀", t: "Первый шаг", d: "Решить первое задание", f: (s) => s.attempts >= 1 },
  { id: "five", emoji: "✅", t: "Пять верных", d: "5 заданий решены верно", f: (s) => s.correct >= 5 },
  { id: "all", emoji: "🏆", t: "Все задания", d: "Решить верно весь банк", f: (s) => s.correct >= s.total },
  { id: "half", emoji: "📈", t: "Экватор", d: "Половина заданий верно", f: (s) => s.correct >= s.total / 2 },
  { id: "streak3", emoji: "🔥", t: "3 дня подряд", d: "Серия из трёх дней", f: (s, x) => x.streak >= 3 },
  { id: "streak7", emoji: "⚡", t: "Неделя силы", d: "Серия из семи дней", f: (s, x) => x.streak >= 7 },
  { id: "exam", emoji: "🎓", t: "Экзаменатор", d: "Мини-экзамен на 70%+", f: (s, x) => x.bestExam >= 0.7 },
  { id: "variant", emoji: "🧭", t: "Полный вариант", d: "Пройти вариант ЕГЭ", f: (s, x) => x.variants >= 1 },
  { id: "cards", emoji: "🃏", t: "Карточки", d: "Повторить 20 карточек", f: (s, x) => x.cards >= 20 },
  { id: "perfect", emoji: "💎", t: "Идеально", d: "Тренировка без ошибок из 5+ заданий", f: (s, x) => x.perfect >= 1 }
];
function achStats() {
  const s = DB.summary();
  const sess = DB.data.sessions || [];
  const exams = sess.filter(x => x.mode === "exam");
  const bestExam = exams.length ? Math.max(...exams.map(x => x.correct / x.total)) : 0;
  return {
    s,
    x: {
      streak: DB.streakCount(),
      bestExam,
      variants: sess.filter(x => x.mode === "variant").length,
      cards: Object.keys(DB.data.cards || {}).length,
      perfect: sess.filter(x => x.total >= 5 && x.correct === x.total).length
    }
  };
}
function checkAchs(silent) {
  const { s, x } = achStats();
  DB.data.ach = DB.data.ach || {};
  const fresh = [];
  ACHS.forEach(a => {
    if (!DB.data.ach[a.id] && a.f(s, x)) { DB.data.ach[a.id] = Date.now(); fresh.push(a); }
  });
  if (fresh.length) { DB.save(); if (!silent) toast(`Достижение: ${fresh[0].emoji} ${fresh[0].t}`, 2200); }
  return fresh;
}

Screens.achievements = function () {
  const { s, x } = achStats();
  DB.data.ach = DB.data.ach || {};
  const done = ACHS.filter(a => DB.data.ach[a.id]);
  return `
  <header class="topbar">
    <button class="tb-btn" onclick="goTab('profile')">${I.back()}</button>
    <div class="grow"><div class="tb-title">Достижения</div><div class="tb-sub">${done.length} из ${ACHS.length} открыто</div></div>
  </header>
  <div class="content">
    <div class="hero"><h3>${done.length} / ${ACHS.length}</h3><p>Открывайте достижения, решая задания каждый день</p>
      <div class="mt" style="margin-top:14px"><div class="bar"><i style="width:${Math.round(done.length / ACHS.length * 100)}%"></i></div></div>
    </div>
    <div class="ach-grid mt">
      ${ACHS.map(a => {
        const on = !!DB.data.ach[a.id];
        return `<div class="ach ${on ? "on" : ""}">
          <div class="ach-e">${on ? a.emoji : "🔒"}</div>
          <div class="ach-t">${esc(a.t)}</div>
          <div class="ach-d">${esc(a.d)}</div>
        </div>`;
      }).join("")}
    </div>
    <button class="btn block mt-l" onclick="startTrain('mix')">${I.play()} Продолжить тренировку</button>
  </div>
  ${navHTML()}`;
};

/* ---------- карточки ---------- */
let CardsSession = null;
function startCards(onlySkill) {
  let deck = window.FLASHCARDS.slice();
  if (onlySkill) deck = deck.filter(c => c.skill === onlySkill);
  deck = shuffle(deck);
  CardsSession = { deck, i: 0, flipped: false, known: 0, again: 0, answers: {} };
  go("cards", {});
}
Screens.cards = function () {
  if (!CardsSession) { startCards(); }
  const c = CardsSession.deck[CardsSession.i];
  if (!c) { return cardsDone(); }
  const pct = Math.round(((CardsSession.i + 1) / CardsSession.deck.length) * 100);
  const selected = Object.prototype.hasOwnProperty.call(CardsSession.answers, CardsSession.i);
  const answer = selected ? CardsSession.answers[CardsSession.i] : null;
  return `
  <header class="topbar">
    <button class="tb-btn" onclick="goTab('home')">${I.close()}</button>
    <div class="grow"><div class="tb-title">Карточки правил</div><div class="tb-sub">${CardsSession.i + 1} из ${CardsSession.deck.length} · ${esc(c.group)}</div></div>
  </header>
  <div class="content no-nav">
    <div class="bar" style="height:5px"><i style="width:${pct}%"></i></div>
    <div class="flash mt" onclick="flipCard()" id="flash" role="button" tabindex="0" aria-label="Перевернуть карточку">
      <div class="flash-inner ${CardsSession.flipped ? "flip" : ""}">
        <div class="flash-face front">
          <div class="pill">${esc(c.group)}</div>
          <div class="flash-q">${esc(c.front)}</div>
          <div class="flash-hint">Нажмите, чтобы увидеть правило</div>
        </div>
        <div class="flash-face back">
          <div class="pill purple">Правило</div>
          <div class="flash-a">${esc(c.back)}</div>
          <div class="flash-ex"><b>Например:</b> ${esc(c.ex)}</div>
          ${c.exc ? `<div class="exc mt-s" style="font-size:12px"><b>Важно:</b> ${esc(c.exc)}</div>` : ""}
        </div>
      </div>
    </div>
    <div class="tiny muted mt-s" style="text-align:center">${selected ? `Вы выбрали: ${answer ? "Знаю" : "Повторить"}. Нажмите «Вперёд», чтобы продолжить.` : CardsSession.flipped ? "Выберите оценку карточки, чтобы открыть переход вперёд." : "Сначала переверните карточку, чтобы увидеть правило."}</div>
    <div class="row mt card-choices">
      <button class="btn ghost card-choice ${answer === false ? "selected" : ""}" onclick="cardAnswer(false)" ${CardsSession.flipped ? "" : "disabled"} aria-pressed="${answer === false}">Повторить</button>
      <button class="btn card-choice ${answer === true ? "selected" : ""}" onclick="cardAnswer(true)" ${CardsSession.flipped ? "" : "disabled"} aria-pressed="${answer === true}">Знаю</button>
    </div>
    <div class="row mt-s card-nav">
      <button class="btn ghost card-nav-button" onclick="cardMove(-1)" ${CardsSession.i > 0 ? "" : "disabled"}>${I.back()} Назад</button>
      <button class="btn card-nav-button" onclick="cardMove(1)" ${selected ? "" : "disabled"}>${CardsSession.i + 1 < CardsSession.deck.length ? "Вперёд" : "Завершить"} ${I.arrow()}</button>
    </div>
    <div class="tiny muted mt" style="text-align:center">Знаю: ${CardsSession.known} · Повторить: ${CardsSession.again}</div>
  </div>`;
};
function flipCard() { CardsSession.flipped = !CardsSession.flipped; render(true); }
function cardAnswer(known) {
  if (!CardsSession || !CardsSession.flipped) return;
  const c = CardsSession.deck[CardsSession.i];
  if (!c) return;
  CardsSession.answers[CardsSession.i] = !!known;
  DB.data.cards = DB.data.cards || {};
  if (known) DB.data.cards[c.id] = 1; else delete DB.data.cards[c.id];
  const choices = Object.keys(CardsSession.answers).map(k => CardsSession.answers[k]);
  CardsSession.known = choices.filter(x => x === true).length;
  CardsSession.again = choices.filter(x => x === false).length;
  DB.save(); checkAchs(true); haptic(8);
  render(true);
}
function cardMove(direction) {
  if (!CardsSession) return;
  if (direction < 0) {
    if (CardsSession.i <= 0) return;
    CardsSession.i--;
  } else {
    if (!Object.prototype.hasOwnProperty.call(CardsSession.answers, CardsSession.i)) return;
    if (CardsSession.i + 1 >= CardsSession.deck.length) CardsSession.i = CardsSession.deck.length;
    else CardsSession.i++;
  }
  CardsSession.flipped = false;
  render();
  scrollPageTo(0);
}
function cardsDone() {
  const total = CardsSession.deck.length;
  return `
  <header class="topbar"><div class="tb-grow"></div><button class="tb-btn" onclick="goTab('home')">${I.close()}</button></header>
  <div class="content no-nav">
    <div class="big-emoji">🃏</div>
    <div class="h1 mt" style="text-align:center">Колода пройдена</div>
    <div class="small muted mt-s" style="text-align:center">Знаю ${CardsSession.known} из ${total}</div>
    <div class="result-ring mt-l" style="--p:${Math.round(CardsSession.known / Math.max(1, total) * 100)}"><b>${CardsSession.known}</b></div>
    <div class="mt-l"></div>
    <button class="btn block" onclick="startCards()">${I.refresh()} Ещё раз</button>
    <button class="btn ghost block mt-s" onclick="startTrain('mix')">${I.play()} Решать задания</button>
    <button class="btn ghost block mt-s" onclick="goTab('theory')">${I.theory()} Вся теория</button>
  </div>`;
}

/* ---------- обновление хаба «Ещё» под v3 ---------- */
const _profileV3 = Screens.profile;
Screens.profile = function () {
  const html = _profileV3().replace(
    `<div class="sect"><div class="t">Мои задания</div></div>`,
    `<div class="sect"><div class="t">Тренажёры</div></div>
    <div class="list">
      <button class="list-row" onclick="startVariant()"><div class="icon-tile purple">${I.timer()}</div><div class="grow"><div class="lr-t">Вариант ЕГЭ</div><div class="lr-s">Смешайте номера и выберите объём варианта</div></div>${I.chev()}</button>
      <button class="list-row" onclick="startCards()"><div class="icon-tile amber">${I.list()}</div><div class="grow"><div class="lr-t">Карточки правил</div><div class="lr-s">${Object.keys(DB.data.cards || {}).length} из ${window.FLASHCARDS.length} выучено</div></div>${I.chev()}</button>
      <button class="list-row" onclick="go('achievements')"><div class="icon-tile green">${I.star()}</div><div class="grow"><div class="lr-t">Достижения</div><div class="lr-s">${ACHS.filter(a => (DB.data.ach || {})[a.id]).length} из ${ACHS.length}</div></div>${I.chev()}</button>
      <button class="list-row" onclick="go('onboard',{i:0})"><div class="icon-tile gray">${I.info()}</div><div class="grow"><div class="lr-t">Как это работает</div><div class="lr-s">Короткое знакомство за 3 экрана</div></div>${I.chev()}</button>
    </div>
    <div class="sect"><div class="t">Мои задания</div></div>`);
  return html;
};

/* ---------- домашний экран: добавляем вариант и карточки ---------- */
const _homeV3 = Screens.home;
Screens.home = function () {
  return _homeV3().replace(
    `<button class="card tap pad qs" onclick="goTab('theory')"`,
    `<button class="card tap pad qs" onclick="startCards()" style="text-align:left;width:100%">
        <div class="icon-tile amber">${I.list()}</div>
        <div class="grow"><div class="bold" style="font-size:14.5px">Карточки правил</div><div class="tiny muted mt-s">Запомнить: сигнал в слове → правило</div></div>
        ${I.chev()}
      </button>
      <button class="card tap pad qs" onclick="startVariant()" style="text-align:left;width:100%">
        <div class="icon-tile purple">${I.timer()}</div>
        <div class="grow"><div class="bold" style="font-size:14.5px">Вариант ЕГЭ</div><div class="tiny muted mt-s">Выберите номера и смешайте задания в свой вариант</div></div>
        ${I.chev()}
      </button>
      <button class="card tap pad qs" onclick="goTab('theory')"`).replace(
    `<div class="sect"><div class="t">Режим дня</div></div>`,
    `<div class="sect"><div class="t">Достижения</div><a class="a" onclick="go('achievements')">все →</a></div>
    <div class="card pad"><div class="row" style="justify-content:space-between">${achStrip()}</div></div>
    <div class="sect"><div class="t">Режим дня</div></div>`);
};
function achStrip() {
  const ach = DB.data.ach || {};
  return ACHS.slice(0, 5).map(a => {
    const on = !!ach[a.id];
    return `<div style="text-align:center;flex:1">
      <div style="font-size:24px;filter:${on ? "none" : "grayscale(1)"};opacity:${on ? 1 : .35}">${a.emoji}</div>
      <div class="tiny" style="font-weight:700;color:${on ? "var(--ink)" : "var(--muted-2)"};margin-top:4px">${esc(a.t.split(" ")[0])}</div>
    </div>`;
  }).join("");
}

/* ---------- результат с оценкой для варианта/экзамена ---------- */
const _resultV3 = Screens.result;
Screens.result = function () {
  const p = App.state.params;
  if (p.mode !== "variant") return _resultV3();
  const pct = Math.round((p.correct / p.total) * 100);
  const mark = pct >= 90 ? 5 : pct >= 70 ? 4 : pct >= 50 ? 3 : 2;
  const verdict = mark === 5 ? "Отлично, уровень уверенный" : mark === 4 ? "Хорошо, но пара тем хромает" : mark === 3 ? "Удовлетворительно: повторите теорию" : "Нужно повторить правила и вернуться";
  return `
  <header class="topbar"><div class="tb-grow"></div><button class="tb-btn" onclick="goTab('home')">${I.close()}</button></header>
  <div class="content no-nav">
    <div class="big-emoji">${mark >= 4 ? "🎓" : mark === 3 ? "📗" : "📚"}</div>
    <div class="h1 mt" style="text-align:center">Вариант пройден</div>
    <div class="small muted mt-s" style="text-align:center">${verdict}</div>
    <div class="variant-score mt-l">
      <div class="vs-mark">${mark}</div>
      <div>
        <div class="vs-t">Оценка</div>
        <div class="vs-s">${p.correct} из ${p.total} верно · ${pct}%</div>
      </div>
    </div>
    <div class="stat-grid mt">
      <div class="stat"><div class="v" style="color:var(--green)">${p.correct}</div><div class="l">первичный балл</div></div>
      <div class="stat"><div class="v" style="color:var(--red)">${p.total - p.correct}</div><div class="l">ошибок</div></div>
    </div>
    <div class="mt-l"></div>
    <button class="btn block" onclick="startVariant()">${I.refresh()} Пройти другой вариант</button>
    <button class="btn ghost block mt-s" onclick="startTrain('mistakes')">${I.target()} Разобрать ошибки</button>
    <button class="btn ghost block mt-s" onclick="goTab('home')">На главную</button>
  </div>`;
};

/* ---------- триггеры достижений ---------- */
const _submitV3 = submitAnswer;
submitAnswer = function () {
  _submitV3();
  checkAchs();
  render(true);
};
const _finishV3 = finishSession;
finishSession = function () {
  _finishV3();
  checkAchs(true);
};

/* ---------- boot: онбординг при первом запуске ---------- */
const _bootV3 = boot;
boot = function () {
  DB.load();
  if (window.Native && window.Native.ready) { try { window.Native.ready(); } catch (e) {} }
  if (!DB.data.onboarded) { App.state.screen = "onboard"; App.state.params = { i: 0 }; render(); }
  else { App.state.screen = "home"; goTab("home"); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) DB.touchStreak(); });
};
/* load-listener moved to the end */


/* ============================================================
   v4: тёмная тема, словарь, закладки теории, «поделиться»
   ============================================================ */
const THEMES = [
  { id: "light",   name: "Как в Репет", desc: "Светлая, по умолчанию", dark: false,
    c: ["#F4F6FB", "#FFFFFF", "#4051F5"] },
  { id: "dark",    name: "Тёмная",      desc: "Мягкий тёмно-синий",   dark: true,
    c: ["#0E1220", "#161B2B", "#6172FF"] },
  { id: "amoled",  name: "AMOLED",      desc: "Чёрный, экономит батарею", dark: true,
    c: ["#000000", "#0B0B0E", "#6F7EFF"] },
  { id: "discord", name: "Discord",     desc: "Серый и блюр-индиго",  dark: true,
    c: ["#313338", "#2B2D31", "#5865F2"] },
  { id: "lista",   name: "Листа",       desc: "Тёмная тёплая зелёная", dark: true,
    c: ["#F6F5F1", "#FFFFFF", "#38644F"] },
  { id: "paper",   name: "Бумага",      desc: "Светлая, но теплее",   dark: false,
    c: ["#EDE9E1", "#FBF8F3", "#4051F5"] },
  { id: "sepia",   name: "Сепия",       desc: "Коричневая, для глаз", dark: false,
    c: ["#D8C2A0", "#E7D5B8", "#8C5A2E"] }
];
const THEME_COLORS = { light: "#F4F6FB", dark: "#0E1220", amoled: "#000000", discord: "#313338", lista: "#121A15", paper: "#EAE5DB", sepia: "#D6BF9C" };

function currentTheme() {
  const t = DB.data.settings.theme || "light";
  return THEMES.find(x => x.id === t) ? t : "light";
}
function applyTheme() {
  const id = currentTheme();
  const th = THEMES.find(x => x.id === id);
  const bg = THEME_COLORS[id] || "#F4F6FB";
  document.body.setAttribute("data-theme", id);
  document.documentElement.setAttribute("data-theme", id);
  document.body.classList.toggle("dark", !!th.dark);
  /* корневой фон тоже красим — иначе при прокрутке/«резинке» сверху и снизу
     видна светлая полоса от html */
  document.documentElement.style.backgroundColor = bg;
  document.body.style.backgroundColor = bg;
  document.documentElement.style.colorScheme = th.dark ? "dark" : "light";
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", bg);
  try { if (window.Native && window.Native.setTheme) window.Native.setTheme(th.dark ? "dark" : "light", THEME_COLORS[id] || "#F4F6FB"); } catch (e) {}
}
function setTheme(id) {
  DB.data.settings.theme = id;
  DB.save(); applyTheme(); haptic(10);
  render(true);
}

/* ---- экран выбора темы ---- */
Screens.themes = function () {
  const cur = currentTheme();
  return `
  <header class="topbar">
    <button class="tb-btn" onclick="goTab('profile')">${I.back()}</button>
    <div class="grow"><div class="tb-title">Тема оформления</div><div class="tb-sub">${(THEMES.find(t => t.id === cur) || {}).name}</div></div>
  </header>
  <div class="content">
    <div class="theme-grid">
      ${THEMES.map(t => `
        <button class="theme-card ${t.id === cur ? "on" : ""}" onclick="setTheme('${t.id}')">
          <div class="theme-prev" style="background:${t.c[0]}">
            <i style="left:6px;top:6px;width:34px;height:10px;border-radius:5px;background:${t.c[2]}"></i>
            <i style="left:6px;bottom:6px;right:6px;height:20px;background:${t.c[1]}"></i>
            <i style="left:12px;bottom:15px;width:44%;height:4px;background:${t.c[2]};opacity:.55"></i>
            <i style="right:8px;top:7px;width:14px;height:14px;border-radius:7px;background:${t.c[2]};opacity:.35"></i>
          </div>
          <div class="theme-name">${t.name}</div>
          <div class="theme-desc">${t.desc}</div>
        </button>`).join("")}
    </div>

    <div class="sect"><div class="t">Предпросмотр</div></div>
    <div class="card pad">
      <div class="row" style="justify-content:space-between">
        <div><div class="bold" style="font-size:14.5px">магни…вый, нов…зна</div>
        <div class="tiny muted mt-s">так выглядит задание в выбранной теме</div></div>
        <span class="pill green">✓</span>
      </div>
      <div class="row mt-s" style="margin-top:12px">
        <span class="blank filled" style="min-width:38px">Е</span>
        <span class="blank active" style="min-width:38px">И</span>
        <span class="blank wrong" style="min-width:38px">А</span>
        <div class="grow"></div>
        <button class="btn sm" style="width:auto">Проверить</button>
      </div>
      <div class="bar mt-s" style="margin-top:12px"><i style="width:64%"></i></div>
      <div class="tiny muted mt-s">Прогресс: 9 из 14 · 64%</div>
    </div>

    <div class="mini-note mt">Тёмные темы автоматически включают тёмные иконки системных панелей. AMOLED использует чистый чёрный фон (#000) — заметно экономит батарею на OLED-экранах.</div>
  </div>
  ${navHTML()}`;
};

/* ---- словарь слов из заданий ---- */
window.DICT = (function () {
  const rows = [];
  TASKS.forEach(t => {
    const byN = {};
    (t.expl || []).forEach(e => byN[e.n] = e);
    t.rows.forEach(r => {
      rows.push({
        taskId: t.id, row: r.n, level: t.level,
        words: r.parts.map(p => p[0] + "·" + p[1]),
        hint: (byN[r.n] || {}).e || "",
        search: r.parts.map(p => p[0] + p[1]).join(" ").toLowerCase()
      });
    });
  });
  return rows;
})();

Screens.dict = function () {
  const p = App.state.params;
  const q = (p.q || "").toLowerCase().trim();
  let list = window.DICT.slice();
  if (q) list = list.filter(d => d.search.indexOf(q) >= 0);
  const total = window.DICT.length;
  return `
  <header class="topbar">
    <button class="tb-btn" onclick="goTab('tasks')">${I.back()}</button>
    <div class="grow"><div class="tb-title">Словарь</div><div class="tb-sub">${total} рядов из заданий</div></div>
  </header>
  <div class="content">
    <div class="search">${I.search()}<input id="dq" placeholder="Найти слово: -чыв-, крючок…" value="${esc(p.q || "")}" oninput="dictSearch(this.value)"></div>
    <div class="tiny muted mt-s" style="padding:0 2px">Задания скрывают букву: здесь ряд целиком и подсказка, какая буква и почему.</div>
    <div class="list mt" style="margin-top:12px">
      ${list.slice(0, 80).map(d => `
        <button class="dict-row" onclick="openTask(${d.taskId})">
          <div class="dict-l"><b>${d.row}</b></div>
          <div class="grow">
            <div class="dict-w">${markWord(d.words.join(", "), q)}</div>
            <div class="dict-r">${esc(d.hint).slice(0, 160)}</div>
          </div>
          <span class="chev" style="margin-left:8px">${I.chev()}</span>
        </button>`).join("")}
      ${list.length ? "" : `<div class="empty"><div class="ic">${I.search()}</div><div class="h">Слово не найдено</div><div class="p">Попробуйте часть слова: «лив», «шек», «здавн»</div></div>`}
    </div>
    ${list.length > 80 ? `<div class="tiny muted mt" style="text-align:center">Показаны первые 80 совпадений — уточните запрос</div>` : ""}
  </div>
  ${navHTML()}`;
};
function markWord(w, q) {
  if (!q) return esc(w);
  const i = w.toLowerCase().indexOf(q);
  if (i < 0) return esc(w);
  return esc(w.slice(0, i)) + "<mark>" + esc(w.slice(i, i + q.length)) + "</mark>" + esc(w.slice(i + q.length));
}
let dictT = null;
function dictSearch(v) {
  clearTimeout(dictT);
  dictT = setTimeout(() => { App.state.params = { q: v }; render(true); const el = $("#dq"); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 240);
}

/* ---- «поделиться ошибкой» через нативный мост ---- */
function shareTask(id) {
  const t = findTaskById(id);
  if (!t) return;
  const line = taskLineNo(t);
  const info = window.LINE_INFO[line] || { topic: "ЕГЭ · русский язык" };
  const txt = "Задание №" + line + " ЕГЭ (" + (info.topic || info.name) + "), вариант #" + t.id + "\n" +
    t.rows.map(r => r.n + ") " + (r.label || (r.parts || []).map(p => p[0] + "…" + p[1]).join(", "))).join("\n") +
    "\nОтвет: " + t.answer + "\nТренажёр «Репет 11»";
  try {
    if (window.Native && window.Native.share) { window.Native.share(txt); toast("Открываем «Поделиться»", 1200); return; }
  } catch (e) {}
  if (navigator.share) { navigator.share({ title: "Репет 11", text: txt }).catch(() => {}); return; }
  const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); toast("Текст скопирован"); } catch (e) { toast("Не удалось поделиться"); }
  document.body.removeChild(ta);
}

/* ---- закладки в теории ---- */
function toggleBookmark(id, e) {
  if (e && e.stopPropagation) e.stopPropagation();
  DB.data.bm = DB.data.bm || {};
  if (DB.data.bm[id]) delete DB.data.bm[id]; else DB.data.bm[id] = Date.now();
  DB.save(); haptic(8);
  render(true);
}
const _theoryV4 = Screens.theory;
Screens.theory = function () {
  let html = _theoryV4();
  const bm = DB.data.bm || {};
  const visibleRules = theoryForLine(selectedTheoryLine());
  // Закладки добавляются только к правилам выбранной линии.
  visibleRules.forEach(t => {
    const on = !!bm[t.id];
    html = html.replace(
      `<span class="t">${esc(t.title)}</span>`,
      `<span class="t">${esc(t.title)}</span><span class="bm ${on ? "on" : ""}" onclick="toggleBookmark('${t.id}',event)">${I.star()}</span>`);
  });
  // Вкладка «избранное» показывается только после выбора линии.
  const favCount = visibleRules.filter(t => bm[t.id]).length;
  html = html.replace(
    /<div class="search(?: mt)?">/,
    `${favCount ? `<button class="chip on" style="margin-bottom:10px" onclick="showBookmarks()">${I.star()} Мои закладки · ${favCount}</button>` : ""}
     <div class="search mt">`);
  return html;
};
function showBookmarks() {
  const bm = DB.data.bm || {};
  theoryForLine(selectedTheoryLine()).forEach(t => { const el = document.getElementById("acc-" + t.id); if (el) el.classList.toggle("open", !!bm[t.id]); });
  toast("Раскрыты правила из закладок", 1400);
}

/* ---- экран «Настройки» с темой ---- */
const _profileV4 = Screens.profile;
Screens.profile = function () {
  let html = _profileV4();
  html = html.replace(
    `<div class="sect"><div class="t">Данные</div></div>`,
    `<div class="sect"><div class="t">Оформление</div></div>
    <div class="list">
      <button class="list-row" onclick="go('themes')">
        <div class="icon-tile gray">${I.spark()}</div>
        <div class="grow"><div class="lr-t">Тема</div><div class="lr-s">${(THEMES.find(t => t.id === currentTheme()) || {}).name} · ещё 6 вариантов</div></div>
        <span class="chev">${I.chev()}</span>
      </button>
      <div class="list-row">
        <div class="icon-tile gray">${I.info()}</div>
        <div class="grow"><div class="lr-t">Размер шрифта</div><div class="lr-s">Текст заданий крупнее</div></div>
        <button class="chip" onclick="cycleFont(this)">${({s:"Обычный",m:"Крупный",l:"Максимум"})[DB.data.settings.font || "s"]}</button>
      </div>
    </div>
    <div class="sect"><div class="t">Данные</div></div>`);
  html = html.replace(
    `<button class="list-row" onclick="exportData()">`,
    `<button class="list-row" onclick="go('dict')"><div class="icon-tile gray">${I.search()}</div><div class="grow"><div class="lr-t">Словарь слов</div><div class="lr-s">${window.DICT.length} слов с подсказками</div></div>${I.chev()}</button>
     <button class="list-row" onclick="exportData()">`);
  return html;
};
function cycleFont(el) {
  const order = ["s", "m", "l"];
  const cur = DB.data.settings.font || "s";
  const next = order[(order.indexOf(cur) + 1) % order.length];
  DB.data.settings.font = next; DB.save(); applyFont();
  if (el) el.textContent = ({ s: "Обычный", m: "Крупный", l: "Максимум" })[next];
}
function applyFont() {
  const f = DB.data.settings.font || "s";
  document.documentElement.style.setProperty("--fs", f === "m" ? "16.5px" : f === "l" ? "18px" : "15px");
  document.body.style.fontSize = f === "m" ? "16.5px" : f === "l" ? "18px" : "15px";
}

/* ---- кнопка «Поделиться» на экране задания ---- */
const _solveV4 = Screens.solve;
Screens.solve = function () {
  let html = _solveV4();
  if (!html) return html;
  if (Session && Session.ids && Session.ids.length) {
    const id = Session.ids[Session.idx];
    html = html.replace(
      `<button class="tb-btn" onclick="openSheet('sheet')">${I.list()}</button>`,
      `<button class="tb-btn" onclick="shareTask(${id})">${I.send()}</button>
       <button class="tb-btn" onclick="openSheet('sheet')">${I.list()}</button>`);
  }
  return html;
};

/* ---- запуск темы/шрифта ---- */
const _bootV4 = boot;
boot = function () {
  DB.load();
  if (window.applyLine) window.applyLine(true);
  applyTheme(); applyFont();
  if (window.Native && window.Native.ready) { try { window.Native.ready(); } catch (e) {} }
  if (!DB.data.onboarded) { App.state.screen = "onboard"; App.state.params = { i: 0 }; render(); }
  else goTab("home");
  document.addEventListener("visibilitychange", () => { if (!document.hidden) DB.touchStreak(); });
  const sp = document.getElementById("splash");
  if (sp) setTimeout(() => { sp.classList.add("off"); setTimeout(() => sp.remove(), 420); }, 620);
};


/* ============================================================
   v6: подключаем интерактивные пропуски к экрану задания
   ============================================================ */
rowsBlockHTML = function (t, st) {
  const useGaps = typeof gapMode === "function" ? !!gapMode(t) : false;
  if (!useGaps && !(t.expl || []).some(e => e.let && e.let.length)) {
    return t.rows.map(r => rowHTML(r, st, t)).join("");
  }
  return t.rows.map((r, ri) => gapRowHTML(r, t, ri)).join("");
};
inputBlockHTML = function (t, stObj) {
  const useGaps = typeof gapMode === "function" ? !!gapMode(t) : false;
  if (useGaps) {
    const s = (typeof gapState === "function") ? gapState(t) : { filled: 0, total: 0, rowsDone: 0 };
    return `<div class="mt">
      <div class="tiny muted" id="gapHint">${s.filled === 0
        ? "Нажмите на любой пропуск и выберите букву — как на сайте"
        : `Заполнено ${s.filled} из ${s.total} пропусков · подходящих рядов: ${s.rowsDone}`}</div>
      <div class="row mt-s" style="flex-wrap:wrap">
        <button class="btn" style="flex:1;min-width:150px" onclick="submitAnswer()">Проверить</button>
        <button class="btn ghost" style="width:auto;padding:0 16px" onclick="openSheet('gapnum')">Ввести номера</button>
      </div>
      <div class="tiny muted mt-s">Буквы ставите в пропуски, ответ можно также ввести цифрами.</div>
    </div>`;
  }
  const value = String(stObj.input || "");
  const slots = answerSlotCount(t);
  const digits = Array.from({ length: slots }, (_, index) => String(index + 1));
  return `<div class="mt">
    <div class="row tight"><span class="tiny muted" style="flex:1">Ответ — цифрами, без пробелов и запятых</span></div>
    <div class="row mt-s">
      <input id="ansInput" inputmode="none" readonly autocomplete="off" maxlength="${slots}" placeholder="Например 235" value="${esc(value)}"
        aria-label="Ваш ответ цифрами"
        style="flex:1;height:50px;border-radius:13px;border:1px solid var(--line);padding:0 14px;font-size:17px;font-weight:700;letter-spacing:2px;color:var(--ink);outline:0;background:var(--surface);min-width:0">
      <button class="btn" style="width:56px;padding:0" onclick="submitAnswer()" aria-label="Проверить ответ">${I.send()}</button>
    </div>
    <div class="task-keyboard" role="group" aria-label="Цифровая клавиатура">
      ${digits.map(n => `<button class="task-key num-key ${value.indexOf(n) >= 0 ? "on" : ""}" onclick="tapNum('${n}')" aria-pressed="${value.indexOf(n) >= 0}">${n}</button>`).join("")}
    </div>
    ${(t.expl || []).some(e => e.let && e.let.length) ? `<div class="row tight mt-s"><button class="chip" style="padding:7px 12px" onclick="toggleAnswerMode()">Перейти к буквам в пропуски</button></div>` : ""}
  </div>`;
};

window.addEventListener("load", boot);
