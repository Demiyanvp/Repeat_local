/* ============================================================
   v6: интерактивные пропуски (как на repet.ai), режим ответа
       «пропуски / номера рядов», экран «О приложении»
   ============================================================ */

/* ---------- режим ответа ---------- */
function answerMode() {
  /* по умолчанию — как на сайтах ЕГЭ: буквы вписываются в пропуски */
  return DB.data.settings.answerMode === "rows" ? "rows" : "gaps";
}

/* ---------- буква для пропуска ---------- */
function gapLetter(t, ri, gi) {
  const stored = (DB.data.gaps || {})[t.id];
  if (stored && stored[ri] && typeof stored[ri][gi] === "string") return stored[ri][gi];
  return "";
}
function setGapLetter(t, ri, gi, ch) {
  DB.data.gaps = DB.data.gaps || {};
  const row = DB.data.gaps[t.id] || [];
  row[ri] = row[ri] || [];
  row[ri][gi] = ch;
  DB.data.gaps[t.id] = row;
  DB.save();
}

const GAP_ALPHABET = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ".split("");
let SHARED_GAP_CHOICES = null;
function gapChoicesFor() {
  if (SHARED_GAP_CHOICES !== null) return SHARED_GAP_CHOICES;
  const used = new Set();
  /* Одна раскладка для всех линий: объединение правильных букв из всего банка. */
  Object.keys(window.LINE_BANKS || {}).forEach(line => {
    (window.LINE_BANKS[line] || []).forEach(task => (task.expl || []).forEach(explanation => (explanation.let || []).forEach(value => {
      const letter = String(value || "").toUpperCase();
      if (/^[А-ЯЁ]$/.test(letter)) used.add(letter);
    })));
  });
  SHARED_GAP_CHOICES = GAP_ALPHABET.filter(letter => used.has(letter));
  return SHARED_GAP_CHOICES;
}

/* Выбор буквы открывает собственную клавиатуру только во время решения. */
function pickGap(ri, gi) {
  const t = currentSessionTask();
  if (!t) return;
  const cur = gapLetter(t, ri, gi);
  App.state.gap = { ri: ri, gi: gi };
  const el = $("#sheet"), sc = $("#scrim");
  if (!el) return;
  const letters = gapChoicesFor();
  el.innerHTML = `<div class="handle"></div>
    <div class="st">Буква для пропуска</div>
    <div class="gap-pick" role="group" aria-label="Клавиатура букв">
      ${letters.map(ch => `<button class="gp ${cur === ch ? "on" : ""}" onclick="setGapPick('${ch}')">${ch}</button>`).join("")}
    </div>
    <button class="gap-no-letter ${cur === "-" ? "on" : ""}" onclick="setGapPick('-')" aria-pressed="${cur === "-"}">В слове нет пропущенной буквы</button>`;
  el.classList.add("on"); sc.classList.add("on");
  App.state.sheet = "gap";
}
function setGapPick(ch) {
  const g = App.state.gap;
  const t = currentSessionTask();
  if (!g || !t) return;
  const same = gapLetter(t, g.ri, g.gi) === ch;
  setGapLetter(t, g.ri, g.gi, same ? "" : ch);
  haptic(8);
  closeSheet();
  repaintRows(t);
  updateGapHint(t);
}
function clearGaps() {
  const t = currentSessionTask();
  if (!t) return;
  DB.data.gaps = DB.data.gaps || {};
  delete DB.data.gaps[t.id];
  DB.save();
  closeSheet();
  repaintRows(t);
  updateGapHint(t);
}
function repaintRows(t) {
  const cont = $(".rows-card");
  if (!cont || !t) return;
  cont.innerHTML = t.rows.map((r, ri) => gapRowHTML(r, t, ri)).join("");
}
function gapState(t) {
  /* сколько пропусков заполнено и совпадает ли ряд по введённым буквам */
  const rows = t.rows;
  let filled = 0, total = 0, done = 0;
  rows.forEach((r, ri) => {
    let rowFilled = 0;
    r.parts.forEach((p, gi) => {
      total++;
      if (gapLetter(t, ri, gi) !== "") { filled++; rowFilled++; }
    });
    if (rowFilled === r.parts.length) {
      const letters = r.parts.map((p, gi) => {
        const l = gapLetter(t, ri, gi);
        return l === "-" ? "" : l;
      });
      if (new Set(letters).size === 1) done++;
    }
  });
  return { filled: filled, total: total, rowsDone: done };
}
function updateGapHint(t) {
  const el = $("#gapHint");
  if (!el) return;
  const s = gapState(t);
  el.textContent = s.filled === 0
    ? "Нажмите на любой пропуск и выберите букву — как на сайте"
    : `Заполнено ${s.filled} из ${s.total} пропусков · подходящих рядов: ${s.rowsDone}`;
}

/* строка задания с интерактивными пропусками */
function gapRowHTML(r, t, ri) {
  const st = App.state.params || {};
  const stt = st.state || "input";
  const ans = answersOf(t);
  const sel = String(st.input || "").indexOf(String(r.n)) >= 0;
  const ex = (t.expl || []).find(e => e.n === r.n);
  const locked = stt !== "input";

  let words = "";
  r.parts.forEach((p, pi) => {
    if (pi > 0) words += `<span class="wd-comma">,</span> `;
    const letter = gapLetter(t, ri, pi);
    const right = ex && ex.let && ex.let[pi] ? ex.let[pi] : "";
    let cls = "blank";
    let txt = letter === "-" ? "—" : letter;
    if (letter !== "") cls += " filled";
    if (locked && letter !== "") {
      const mine = letter === "-" ? "" : letter;
      cls += mine === right ? " correct" : " wrong";
    }
    if (locked && letter === "" && right) cls += " missed";
    const shown = txt !== "" ? txt : "";
    words += `<span class="wd">` + esc(p[0]) +
      `<button type="button" class="${cls}" ${locked ? "disabled" : `onclick="pickGap(${ri},${pi})"`}>${esc(shown)}</button>` +
      esc(p[1]) + `</span>`;
  });

  /* после проверки — подсказка, какие буквы были нужны */
  let hint = "";
  if (locked && ex && ex.let) {
    const parts = r.parts.map((p, gi) => `<b>${esc(ex.let[gi] || "—")}</b>`).join(" / ");
    hint = `<div class="tiny muted row-hint">нужно: ${parts}</div>`;
  }

  return `<div class="row-line ${!locked && sel ? "sel" : ""}" ${!locked ? `onclick="toggleRow(${r.n},event)"` : ""}>
    <div class="row-n ${!locked && sel ? "onn" : ""}">${r.n}</div>
    <div class="row-words">${words}${hint}</div>
    ${locked && ex ? `<span class="row-tag ${ex.ok ? "ok" : "bad"}">${ex.ok ? "✓" : "✕"}</span>` : ""}
  </div>`;
}

/* ---------- допустимые ответы задания ---------- */
function answersOf(t) {
  if (t.answers && t.answers.length) return t.answers;
  return [String(t.answer || "")];
}
function answerMatches(t, val) {
  const norm = v => normAnswer(v).join("");
  const v = norm(val);
  return answersOf(t).some(a => norm(a) === v);
}

/* ---------- проверка в режиме пропусков: сначала автоподбор, потом ручной ввод ---------- */
function gapsToRows(t) {
  const res = [];
  t.rows.forEach((r, ri) => {
    const letters = r.parts.map((p, gi) => {
      const l = gapLetter(t, ri, gi);
      return l === "-" ? "" : l;
    });
    if (letters.every(x => x !== "") && new Set(letters).size === 1) res.push(String(r.n));
  });
  return res.join("");
}

/* показывать ли подсказку «буквы в пропуски» */
function gapMode(t) {
  /* режим пропусков — если выбран в настройках и в данных есть буквы */
  const hasLetters = !!(t.expl || []).find(e => e.let && e.let.length);
  return answerMode() === "gaps" && hasLetters;
}

/* переключение режима из задания */
function toggleAnswerMode() {
  DB.data.settings.answerMode = answerMode() === "gaps" ? "rows" : "gaps";
  DB.save();
  App.state.params = { state: "input", input: "" };
  render(true);
  toast(answerMode() === "gaps" ? "Режим: буквы в пропуски" : "Режим: номера рядов");
}

/* ---------- защита submitAnswer: учитываем пропуски ---------- */
const _submitV6 = submitAnswer;
submitAnswer = function () {
  const t = currentSessionTask();
  if (!t) return _submitV6();
  if (gapMode(t)) {
    const fromGaps = gapsToRows(t);
    const gs = gapState(t);
    const inp = $("#ansInput");
    const typed = inp ? inp.value.replace(/[^0-9]/g, "") : "";
    const val = typed || fromGaps;
    if (!val) {
      const el = $("#sheet"), sc = $("#scrim");
      if (gs.filled > 0) {
        toast("Пропуски заполнены не во всех словах");
      } else {
        openSheet("gapnum");
      }
      return;
    }
    const good = answerMatches(t, val);
    const dt = Math.round((Date.now() - Session.startedAt) / 1000);
    App.state.params = { state: good ? "correct" : "wrong", user: val, input: "" };
    Session.results[t.id] = good;
    DB.setAns(t.id, good, val, dt);
    DB.touchStreak();
    haptic(good ? [14] : [20, 60, 20]);
    if (typeof checkAchs === "function") checkAchs();
    render(true);
    window.scrollTo(0, 0);
    return;
  }
  _submitV6();
};

/* ---------- шторка ручного ввода номеров ---------- */
const _sheetV6 = sheetHTML;
sheetHTML = function (kind) {
  if (kind === "gapnum") {
    const t = currentSessionTask();
    const slots = answerSlotCount(t);
    const digits = Array.from({ length: slots }, (_, index) => String(index + 1));
    return `<div class="handle"></div><div class="st">Номера рядов</div>
      <div class="row mt-s">
        <input id="ansInput2" inputmode="none" readonly autocomplete="off" maxlength="${slots}" placeholder="Например 235"
          aria-label="Ответ цифрами"
          style="flex:1;height:50px;border-radius:13px;border:1px solid var(--line);padding:0 14px;font-size:17px;font-weight:700;letter-spacing:2px;color:var(--ink);outline:0;background:var(--surface);min-width:0">
        <button class="btn" style="width:56px;padding:0" onclick="submitNums()" aria-label="Проверить ответ">${I.send()}</button>
      </div>
      <div class="task-keyboard" role="group" aria-label="Цифровая клавиатура">
        ${digits.map(n => `<button class="task-key" onclick="numPick('${n}')">${n}</button>`).join("")}
      </div>`;
  }
  return _sheetV6(kind);
};
function numPick(n) {
  const inp = $("#ansInput2");
  if (!inp) return;
  let v = inp.value.replace(/[^0-9]/g, "");
  if (v.indexOf(n) >= 0) v = v.replace(n, "");
  else if (v.length < answerSlotCount(currentSessionTask())) v += n;
  inp.value = v.split("").sort().join("");
  $$("#sheet .task-key").forEach(key => key.classList.toggle("on", inp.value.indexOf(key.textContent.trim()) >= 0));
  haptic(8);
}
function numClear() { const i = $("#ansInput2"); if (i) i.value = ""; }
function submitNums() {
  const i = $("#ansInput2");
  const v = i ? i.value.replace(/[^0-9]/g, "") : "";
  if (!v) { toast("Введите номера рядов"); return; }
  closeSheet();
  const tmp = document.createElement("input");
  tmp.id = "ansInput"; tmp.value = v; tmp.style.display = "none";
  document.body.appendChild(tmp);
  submitAnswer();
  tmp.remove();
}

/* ---------- экран «О приложении» ---------- */
Screens.about = function () {
  const lines = (window.LINES && window.LINES.length) ? window.LINES : [{ id: 11, name: "Правописание суффиксов", count: TASKS.length, ready: true }];
  return `
  <header class="topbar">
    <button class="tb-btn" onclick="goTab('profile')">${I.back()}</button>
    <div class="grow"><div class="tb-title">О приложении</div><div class="tb-sub">Версия ${esc(window.APP_VERSION || "")}</div></div>
  </header>
  <div class="content">
    <div class="card pad">
      <div class="row tight"><div class="logo-mark" style="font-size:22px">Репет<span style="font-size:11px">${window.META.taskNo}</span></div>
      <div class="grow"></div><span class="pill green">офлайн</span></div>
      <div class="small muted mt-s">Тренажёр русского языка для подготовки к ЕГЭ. Работает без интернета, без рекламы и регистрации. Источники импортированных заданий и учебных подборок указаны в карточках; разборы доступны офлайн.</div>
    </div>

    <div class="sect"><div class="t">Типы заданий</div></div>
    <div class="list">
      ${lines.map(l => `
        <div class="list-row ${l.ready ? "" : "dim"}" ${l.ready ? `onclick="switchLine(${l.id})"` : `onclick="toast('Тип/номер №${l.id} в разработке')"`}>
          <div class="icon-tile ${l.ready ? "indigo" : "gray"}">${l.id}</div>
          <div class="grow"><div class="lr-t">Задание №${l.id}</div><div class="lr-s">${esc(l.name)}</div></div>
          ${l.ready ? `<span class="pill ${l.id === window.currentLine() ? "indigo" : "gray"}">${l.count}</span>` : `<span class="tiny muted">скоро</span>`}
        </div>`).join("")}
    </div>
    <div class="tiny muted mt-s">${(() => {
      const ls = window.linesSummary ? window.linesSummary().filter(l => l.ready) : [];
      const total = ls.reduce((a, l) => a + l.total, 0);
      const done = ls.reduce((a, l) => a + l.correct, 0);
      return `Доступно ${ls.length} ${decl(ls.length, "тип", "типа", "типов")} заданий — ${total} ${decl(total, "задание", "задания", "заданий")} с разбором, решено верно ${done}. Активный тип/номер: №${window.META.taskNo}. Переключайте номера в разделе «Типы заданий».`;
    })()}</div>

    <div class="sect"><div class="t">Настройки</div></div>
    <div class="list">
      <button class="list-row" onclick="go('themes')"><div class="icon-tile gray">${I.spark()}</div><div class="grow"><div class="lr-t">Тема оформления</div><div class="lr-s">${(THEMES.find(t => t.id === currentTheme()) || {}).name}</div></div><span class="chev">${I.chev()}</span></button>
      <button class="list-row" onclick="toggleAnswerMode()"><div class="icon-tile indigo">${I.target()}</div><div class="grow"><div class="lr-t">Как отвечать</div><div class="lr-s">${answerMode() === "gaps" ? "Вписывать буквы в пропуски" : "Номера рядов цифрами"}</div></div><span class="pill ${answerMode() === "gaps" ? "indigo" : "gray"}">сменить</span></button>
      <button class="list-row" onclick="showOnboard()"><div class="icon-tile gray">${I.info()}</div><div class="grow"><div class="lr-t">Как пользоваться</div><div class="lr-s">Короткое знакомство, 3 экрана</div></div><span class="chev">${I.chev()}</span></button>
    </div>

    <div class="mini-note mt">Клавиатура и жесты: кнопка «назад» на телефоне сначала закрывает шторки, потом возвращает на главную. Прогресс хранится только на устройстве.</div>
  </div>
  ${navHTML()}`;
};

/* switchLine теперь в lines.js (переключает активную линию) */

/* ---------- онбординг: показать повторно можно, но сам он не всплывает ---------- */
function showOnboard() {
  App.state.screen = "onboard";
  App.state.params = { i: 0 };
  render();
  window.scrollTo(0, 0);
}
