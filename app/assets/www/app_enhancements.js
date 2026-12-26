/* ============================================================
   Общая аналитика, варианты, словарь и продолжение сессий
   ============================================================ */

function allBankTasks() {
  const found = [];
  const seen = new Set();
  Object.keys(window.LINE_BANKS || {}).forEach(line => {
    (window.LINE_BANKS[line] || []).forEach(task => {
      const key = String(task.id);
      if (seen.has(key)) return;
      seen.add(key);
      task.line = Number(task.line || line);
      found.push(task);
    });
  });
  return found;
}

function dictionaryTokens(value) {
  return String(value || "").match(/[А-Яа-яЁё\u0301]+/g) || [];
}
function normalizeDictionaryToken(value) {
  let text = String(value || "");
  if (text.normalize) text = text.normalize("NFD");
  text = text.replace(/\u0301/g, "");
  if (text.normalize) text = text.normalize("NFC");
  return text.toLowerCase().replace(/ё/g, "е");
}
function hasDictionaryStressMark(token) {
  if (/[\u0301ёЁ]/.test(token)) return true;
  return Array.from(token).some((letter, index) => index > 0 && /[АЕЁИОУЫЭЮЯ]/.test(letter));
}
function findDictionaryStressWord(label, hint) {
  const sourceWords = dictionaryTokens(label).map(normalizeDictionaryToken).filter(word => word.length > 1);
  const candidates = dictionaryTokens(hint);
  let match = "";
  candidates.forEach(candidate => {
    if (hasDictionaryStressMark(candidate) && sourceWords.indexOf(normalizeDictionaryToken(candidate)) >= 0) match = candidate;
  });
  return match;
}
function formatDictionaryStressWord(token) {
  let text = String(token || "");
  if (text.normalize) text = text.normalize("NFD");
  const chars = Array.from(text);
  let result = "";
  for (let i = 0; i < chars.length; i++) {
    const letter = chars[i];
    if (letter === "\u0301") continue;
    const hasAcute = chars[i + 1] === "\u0301";
    const stressed = hasAcute || letter === "ё" || letter === "Ё" || (i > 0 && /[АЕЁИОУЫЭЮЯ]/.test(letter));
    result += stressed ? letter.toLowerCase().toUpperCase() : letter.toLowerCase();
    if (hasAcute) {
      if (i === 0) result += "\u0301";
      i++;
    }
  }
  return result.normalize ? result.normalize("NFC") : result;
}
function replaceDictionaryStressWord(label, sourceToken, correctToken) {
  let replaced = false;
  const correct = formatDictionaryStressWord(correctToken);
  return String(label || "").replace(/[А-Яа-яЁё\u0301]+/g, token => {
    if (!replaced && normalizeDictionaryToken(token) === normalizeDictionaryToken(sourceToken)) {
      replaced = true;
      return correct;
    }
    return token;
  });
}
function lineFourRowHasWrongStress(task, row) {
  const question = String(task.q || "");
  const answer = String(task.answer || (task.answers && task.answers[0]) || "").replace(/\D/g, "");
  const isAnswerRow = Array.from(answer).indexOf(String(row.n)) >= 0;
  if (/допущена ошибка/i.test(question)) return isAnswerRow;
  if (/верно выделена/i.test(question)) return !isAnswerRow;
  return false;
}
function dictionaryRows() {
  const rows = [];
  allBankTasks().forEach(task => {
    const line = taskLineNo(task);
    const theory = (window.LINE_THEORY && window.LINE_THEORY[line]) || [];
    const ruleIds = Array.from(new Set([].concat(task.theory || [], ...(task.expl || []).map(e => e.ruleKeys || []))));
    const ruleNames = ruleIds.map(id => {
      const rule = theory.find(item => item.id === id);
      return rule ? rule.title : id;
    });
    const explanations = {};
    (task.expl || []).forEach(item => { explanations[item.n] = item; });
    (task.rows || []).forEach(row => {
      const explanation = explanations[row.n] || {};
      const rawLabel = row.label || "";
      let words = row.parts && row.parts.length
        ? row.parts.map(part => part[0] + "·" + part[1])
        : [rawLabel];
      let sourceWords = null;
      let normalizedStress = false;
      if (line === 4 && rawLabel) {
        const stressWord = findDictionaryStressWord(rawLabel, explanation.e || "");
        if (stressWord) {
          words = [replaceDictionaryStressWord(rawLabel, stressWord, stressWord)];
          normalizedStress = true;
        }
        if (normalizedStress && lineFourRowHasWrongStress(task, row)) sourceWords = [rawLabel];
      }
      const full = row.parts && row.parts.length
        ? row.parts.map(part => part[0] + part[1]).join(" ")
        : rawLabel;
      rows.push({
        taskId: task.id,
        line,
        row: row.n,
        level: task.level || 1,
        words,
        sourceWords,
        normalizedStress,
        hint: explanation.e || task.solutionIntro || "",
        rules: ruleNames,
        ruleIds,
        search: `${full} ${words.join(" ")} ${(sourceWords || []).join(" ")} ${ruleNames.join(" ")} ${line} ${task.id}`.toLowerCase()
      });
    });
  });
  return rows;
}
window.DICT = dictionaryRows();

DB.deleteAnswer = function (id) {
  const key = String(id);
  delete this.data.answers[key];
  this.data.mistakes = (this.data.mistakes || []).filter(item => String(item) !== key);
  if (this.data.gaps) delete this.data.gaps[key];
  this.save();
};

/* ---------- главная и подписи «тип/номер задания» ---------- */
const _homeWithAllFeatures = Screens.home;
Screens.home = function () {
  let html = _homeWithAllFeatures();
  html = html.replace(/<div class="logo-mark">Репет<span>\d+<\/span><\/div>/, '<div class="logo-mark">Репет<span>11</span></div>');
  html = html.replace(/<div class="small muted mt-s">Задание №\d+ · [\s\S]*?<\/div>/, '<div class="small muted mt-s">ЕГЭ · русский язык</div>');
  const errorBuilder = `<button class="card tap pad qs" onclick="startMistakeVariant()" style="text-align:left;width:100%;margin-top:10px">
      <div class="icon-tile red">${I.target()}</div>
      <div class="grow"><div class="bold" style="font-size:14.5px">Собрать вариант из ошибок</div><div class="tiny muted mt-s">Выберите типы, количество заданий и таймер</div></div>
      ${I.chev()}
    </button>`;
  html = html.replace('<div class="sect"><div class="t">Задания по уровню</div>', `${errorBuilder}<div class="sect"><div class="t">Задания по уровню</div>`);
  return html;
};

/* ---------- конструктор обычного варианта и варианта из ошибок ---------- */
function variantPoolForLine(line, source) {
  const bank = window.LINE_BANKS[Number(line)] || [];
  return source === "mistakes" ? bank.filter(task => DB.isMistake(task.id)) : bank.slice();
}
function defaultVariantCounts(source) {
  const counts = {};
  const lines = window.readyLines();
  lines.forEach(line => { counts[line] = 0; });
  const activeLine = Number(window.currentLine() || lines[0] || 0);
  if (source === "mistakes") {
    if (variantPoolForLine(activeLine, source).length) counts[activeLine] = 1;
    else {
      const firstWithMistakes = lines.find(line => variantPoolForLine(line, source).length);
      if (firstWithMistakes) counts[firstWithMistakes] = 1;
    }
  } else if (activeLine && (window.LINE_BANKS[activeLine] || []).length) {
    counts[activeLine] = 1;
  }
  return counts;
}
function variantMinutes(total) { return Math.max(5, Math.ceil(total * 25 / 14)); }
function variantBuilderTotal(counts) {
  return Object.keys(counts || {}).reduce((sum, line) => sum + (Number(counts[line]) || 0), 0);
}
function normalizedVariantCounts(source, supplied) {
  const counts = supplied && typeof supplied === "object" ? Object.assign({}, supplied) : defaultVariantCounts(source);
  window.readyLines().forEach(line => { counts[line] = Math.max(0, Number(counts[line]) || 0); });
  return counts;
}
function startVariant(source) {
  source = source === "mistakes" ? "mistakes" : "all";
  go("variant-builder", {
    source,
    counts: defaultVariantCounts(source),
    timerEnabled: false,
    timerMinutes: 0
  });
}
function startMistakeVariant() { startVariant("mistakes"); }
function setVariantSource(source) {
  source = source === "mistakes" ? "mistakes" : "all";
  const params = Object.assign({}, App.state.params || {});
  params.source = source;
  params.counts = defaultVariantCounts(source);
  App.state.params = params;
  render(true);
}
function changeVariantCount(line, delta) {
  const params = Object.assign({}, App.state.params || {});
  const source = params.source === "mistakes" ? "mistakes" : "all";
  const counts = normalizedVariantCounts(source, params.counts);
  const total = variantBuilderTotal(counts);
  const poolSize = variantPoolForLine(line, source).length;
  const next = Math.max(0, Math.min(poolSize, 14, (Number(counts[line]) || 0) + Number(delta || 0)));
  if (delta > 0 && total >= 14) { toast("В одном варианте можно выбрать не больше 14 заданий"); return; }
  counts[line] = next;
  params.counts = counts;
  App.state.params = params;
  render(true);
}
function setVariantTimerEnabled(enabled) {
  const params = Object.assign({}, App.state.params || {});
  params.timerEnabled = !!enabled;
  if (params.timerEnabled && !(Number(params.timerMinutes) > 0)) {
    params.timerMinutes = variantMinutes(variantBuilderTotal(params.counts || {}));
  }
  App.state.params = params;
  render(true);
}
function adjustVariantMinutes(delta) {
  const params = Object.assign({}, App.state.params || {});
  params.timerMinutes = Math.max(1, Math.min(180, (Number(params.timerMinutes) || 5) + Number(delta || 0)));
  App.state.params = params;
  render(true);
}
Screens["variant-builder"] = function () {
  const p = App.state.params || {};
  const source = p.source === "mistakes" ? "mistakes" : "all";
  const counts = normalizedVariantCounts(source, p.counts);
  const total = variantBuilderTotal(counts);
  const timerEnabled = !!p.timerEnabled;
  const minutes = Math.max(1, Number(p.timerMinutes) || variantMinutes(total));
  const selectedLines = window.readyLines().filter(line => Number(counts[line]) > 0).length;
  const errorsAvailable = allMistakeTasks().length;
  const canStart = total > 0;
  return `
  <header class="topbar">
    <button class="tb-btn" onclick="back()">${I.back()}</button>
    <div class="grow"><div class="tb-title">Составить вариант</div><div class="tb-sub">Выберите типы и количество заданий</div></div>
  </header>
  <div class="content no-nav">
    <div class="card pad">
      <div class="bold">Свой вариант</div>
      <div class="small muted mt-s">Выберите задания по одному или нескольким номерам. В одном варианте можно до 14 заданий.</div>
    </div>
    <div class="hscroll mt" aria-label="Источник заданий">
      <button class="chip ${source === "all" ? "on" : ""}" onclick="setVariantSource('all')">Все задания</button>
      <button class="chip ${source === "mistakes" ? "on" : ""}" onclick="setVariantSource('mistakes')">Только с ошибками · ${errorsAvailable}</button>
    </div>
    <div class="sect"><div class="t">Типы и количество</div><div class="tiny muted">до 14 заданий</div></div>
    <div class="list variant-lines">
      ${window.readyLines().map(line => {
        const info = window.LINE_INFO[line] || {};
        const count = Number(counts[line]) || 0;
        const bank = variantPoolForLine(line, source);
        const totalBank = (window.LINE_BANKS[line] || []).length;
        const bankText = source === "mistakes"
          ? `${bank.length} с ошибками · из ${totalBank}`
          : `${bank.length} заданий в банке`;
        return `<div class="variant-line ${count ? "selected" : ""}">
          <div class="variant-line-info">
            <div class="variant-line-number">№${line}</div>
            <div class="grow"><div class="lr-t">${esc(info.name || ("Задание №" + line))}</div><div class="lr-s">${bankText}</div></div>
          </div>
          <div class="variant-counter">
            <button class="variant-step" onclick="changeVariantCount(${line},-1)" aria-label="Уменьшить количество заданий типа №${line}" ${count <= 0 ? "disabled" : ""}>−</button>
            <span class="variant-count" aria-live="polite">${count}</span>
            <button class="variant-step" onclick="changeVariantCount(${line},1)" aria-label="Увеличить количество заданий типа №${line}" ${count >= bank.length || total >= 14 ? "disabled" : ""}>+</button>
          </div>
        </div>`;
      }).join("")}
    </div>
    ${source === "mistakes" && !errorsAvailable ? `<div class="card pad small muted mt">Пока нет заданий с ошибками. Ошибочные ответы появятся здесь после проверки.</div>` : ""}
    <div class="card pad variant-timer mt">
      <label class="row" style="justify-content:space-between;cursor:pointer">
        <span><span class="bold">Таймер</span><span class="tiny muted" style="display:block;margin-top:3px">По умолчанию выключен</span></span>
        <input type="checkbox" aria-label="Включить таймер" ${timerEnabled ? "checked" : ""} onchange="setVariantTimerEnabled(this.checked)">
      </label>
      ${timerEnabled ? `<div class="row variant-duration mt">
        <span class="small muted grow">Длительность</span>
        <button class="variant-step" onclick="adjustVariantMinutes(-1)" aria-label="Уменьшить время" ${minutes <= 1 ? "disabled" : ""}>−</button>
        <span class="variant-count" aria-live="polite">${minutes} мин</span>
        <button class="variant-step" onclick="adjustVariantMinutes(1)" aria-label="Увеличить время" ${minutes >= 180 ? "disabled" : ""}>+</button>
      </div>` : ""}
    </div>
    <div class="variant-summary mt">
      <div><div class="vs-t">Вариант</div><div class="vs-s">${total} ${decl(total, "задание", "задания", "заданий")} · ${timerEnabled ? `таймер ${minutes} мин` : "без времени"}</div></div>
      <div class="pill indigo">${selectedLines} ${decl(selectedLines, "тип", "типа", "типов")}</div>
    </div>
    ${total === 0 ? `<div class="tiny muted mt-s">Выберите от 1 до 14 заданий. Для варианта из ошибок сначала добавьте задания с неправильными ответами.</div>` : ""}
    <button class="btn block mt-l" onclick="buildVariant()" ${canStart ? "" : "disabled"}>${I.play()} Начать вариант · ${total}</button>
  </div>`;
};
function buildVariant() {
  const params = App.state.params || {};
  const source = params.source === "mistakes" ? "mistakes" : "all";
  const counts = normalizedVariantCounts(source, params.counts);
  const requestedTotal = variantBuilderTotal(counts);
  if (requestedTotal > 14) { toast("В одном варианте можно выбрать не больше 14 заданий"); return; }
  if (!requestedTotal) { toast("Выберите хотя бы одно задание"); return; }
  if (DB.data.activeSession) {
    if (!confirm("Начать новый вариант? Сохранённый незавершённый вариант будет заменён.")) return;
  }
  const chosen = [];
  const lines = [];
  const taskMap = {};
  window.readyLines().forEach(line => {
    const wanted = Math.max(0, Number(counts[line]) || 0);
    if (!wanted) return;
    const pool = variantPoolForLine(line, source);
    const items = shuffle(pool).slice(0, Math.min(wanted, pool.length));
    if (items.length) {
      chosen.push.apply(chosen, items);
      lines.push(Number(line));
      items.forEach(task => { taskMap[String(task.id)] = task; });
    }
  });
  if (!chosen.length) { toast(source === "mistakes" ? "Ошибок не найдено в выбранных типах" : "Выберите хотя бы одно задание"); return; }
  const tasks = shuffle(chosen);
  const ids = tasks.map(task => task.id);
  const timerEnabled = !!params.timerEnabled;
  const timeLimit = timerEnabled ? Math.max(1, Math.min(180, Number(params.timerMinutes) || variantMinutes(ids.length))) * 60 : 0;
  Session = {
    sessionId: `variant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ids: ids.slice(), order: ids.slice(), taskMap,
    idx: 0, mode: "variant", source, exam: timeLimit > 0, variant: true,
    variantLines: lines, startedAt: Date.now(), timeLimit,
    results: {}, visited: {}, drafts: {}
  };
  persistActiveVariantSession();
  go("solve", { state: "input", input: "" });
}

/* ---------- сохранение активного варианта без сброса между вкладками ---------- */
function persistActiveVariantSession() {
  if (!Session || Session.mode !== "variant" || Session.finished || !DB.data) return;
  const session = {
    sessionId: Session.sessionId || `variant-${Session.startedAt || Date.now()}`,
    mode: "variant",
    source: Session.source || "all",
    ids: (Session.ids || []).slice(),
    order: (Session.order || Session.ids || []).slice(),
    idx: Number(Session.idx) || 0,
    variantLines: (Session.variantLines || []).slice(),
    startedAt: Number(Session.startedAt) || Date.now(),
    timeLimit: Number(Session.timeLimit) || 0,
    exam: !!Session.exam,
    results: Object.assign({}, Session.results || {}),
    visited: Object.assign({}, Session.visited || {}),
    drafts: Object.assign({}, Session.drafts || {})
  };
  DB.data.activeSession = session;
  DB.save();
}
function restoreActiveVariantSession() {
  const saved = DB.data && DB.data.activeSession;
  if (!saved || saved.mode !== "variant") return false;
  const all = allBankTasks();
  const taskMap = {};
  all.forEach(task => { taskMap[String(task.id)] = task; });
  const ids = (saved.ids || []).filter(id => taskMap[String(id)]);
  if (!ids.length) {
    delete DB.data.activeSession;
    DB.save();
    return false;
  }
  Session = Object.assign({}, saved, {
    ids,
    order: (saved.order || ids).filter(id => taskMap[String(id)]),
    taskMap,
    idx: Math.max(0, Math.min(ids.length - 1, Number(saved.idx) || 0)),
    results: Object.assign({}, saved.results || {}),
    visited: Object.assign({}, saved.visited || {}),
    drafts: Object.assign({}, saved.drafts || {}),
    mode: "variant",
    variant: true,
    finished: false
  });
  return true;
}
function hasUnfinishedVariant() {
  return !!(DB.data && DB.data.activeSession && DB.data.activeSession.mode === "variant");
}
function resumeVariant() {
  if (!Session || Session.mode !== "variant" || Session.finished) restoreActiveVariantSession();
  if (!Session || Session.mode !== "variant" || Session.finished) {
    toast("Незавершённый вариант не найден");
    return;
  }
  const currentId = Session.ids[Session.idx];
  if ((Session.order || Session.ids).every(id => typeof Session.results[String(id)] === "boolean" || typeof Session.results[id] === "boolean")) {
    finishSession();
    return;
  }
  const result = Session.results[String(currentId)] !== undefined ? Session.results[String(currentId)] : Session.results[currentId];
  if (typeof result === "boolean") {
    const answer = DB.ans(currentId);
    App.state.params = { state: result ? "correct" : "wrong", user: answer ? answer.user : "", input: "" };
  } else {
    const draft = (Session.drafts || {})[String(currentId)] || {};
    App.state.params = Object.assign({ state: "input", input: "" }, draft);
  }
  App.state.history = [];
  App.state.screen = "solve";
  App.state.tab = App.state.tab || "home";
  render();
  window.scrollTo(0, 0);
}
function resumeSession() { resumeVariant(); }

function persistCurrentVariantDraft() {
  if (!Session || Session.mode !== "variant" || Session.finished || App.state.screen !== "solve") return;
  const currentId = Session.ids[Session.idx];
  if ((App.state.params || {}).state === "input") {
    Session.drafts = Session.drafts || {};
    Session.drafts[String(currentId)] = { state: "input", input: String((App.state.params || {}).input || "") };
  }
  persistActiveVariantSession();
}
const _previewInputForVariantDraft = previewInput;
previewInput = function (value) {
  _previewInputForVariantDraft(value);
  persistCurrentVariantDraft();
};
const _setGapLetterForVariantDraft = setGapLetter;
setGapLetter = function (task, rowIndex, gapIndex, letter) {
  _setGapLetterForVariantDraft(task, rowIndex, gapIndex, letter);
  persistCurrentVariantDraft();
};

const _goTabForVariantPersistence = goTab;
goTab = function (tab) {
  if (Session && Session.mode === "variant" && !Session.finished) {
    if (App.state.screen === "solve") {
      const currentId = Session.ids[Session.idx];
      if ((App.state.params || {}).state === "input") {
        Session.drafts = Session.drafts || {};
        Session.drafts[String(currentId)] = {
          state: "input",
          input: String((App.state.params || {}).input || "")
        };
      }
    }
    if (Session.autoFinishTimer) { clearTimeout(Session.autoFinishTimer); Session.autoFinishTimer = null; }
    persistActiveVariantSession();
  }
  return _goTabForVariantPersistence(tab);
};

const _navWithResumeVariant = navHTML;
navHTML = function () {
  let html = _navWithResumeVariant();
  const showResume = App.state.screen !== "solve" && hasUnfinishedVariant();
  if (document.body && document.body.classList) document.body.classList.toggle("has-active-session", showResume);
  if (showResume) {
    const active = DB.data.activeSession;
    const total = (active.order || active.ids || []).length;
    const complete = Object.keys(active.results || {}).filter(id => typeof active.results[id] === "boolean").length;
    const resume = `<button class="nav-resume" onclick="resumeSession()" aria-label="Продолжить активный вариант">
      <span class="nav-resume-icon">${I.play()}</span><span><b>Продолжить вариант</b><small>${complete} из ${total} заданий · ${active.timeLimit ? "с таймером" : "без таймера"}</small></span>${I.chev()}
    </button>`;
    html = html.replace("</nav>", `</nav>${resume}`);
  }
  return html;
};

const _submitWithVariantPersistence = submitAnswer;
submitAnswer = function () {
  const active = Session;
  _submitWithVariantPersistence();
  if (!active || Session !== active || active.mode !== "variant" || active.finished) return;
  const id = active.ids[active.idx];
  if (typeof active.results[String(id)] !== "boolean" && typeof active.results[id] !== "boolean") return;
  persistActiveVariantSession();
  const complete = (active.order || active.ids).every(taskId =>
    typeof active.results[String(taskId)] === "boolean" || typeof active.results[taskId] === "boolean");
  if (complete) {
    if (active.autoFinishTimer) clearTimeout(active.autoFinishTimer);
    active.autoFinishTimer = setTimeout(() => {
      if (Session === active && !active.finished && App.state.screen === "solve") {
        toast("Все задания пройдены — вариант завершён", 1400);
        finishSession();
      }
    }, 1100);
  }
};
const _nextTaskWithPersistence = nextTask;
nextTask = function () {
  const active = Session;
  _nextTaskWithPersistence();
  if (Session === active && active && active.mode === "variant" && !active.finished) persistActiveVariantSession();
};

/* ---------- история сессии: снимок ответов не меняется от повторных попыток ---------- */
finishSession = function () {
  if (!Session || Session.finished) return;
  if (Session.autoFinishTimer) { clearTimeout(Session.autoFinishTimer); Session.autoFinishTimer = null; }
  const ids = (Session.order || Session.ids || []).slice();
  const resultMap = Session.results || {};
  const tasks = ids.map(id => {
    const task = findTaskById(id);
    const result = resultMap[String(id)] !== undefined ? resultMap[String(id)] : resultMap[id];
    return {
      id,
      line: task ? taskLineNo(task) : Number(Session.taskLines && Session.taskLines[String(id)]) || 0,
      correct: typeof result === "boolean" ? result : null
    };
  });
  const correct = tasks.filter(task => task.correct === true).length;
  const allLines = Array.from(new Set(tasks.map(task => task.line).filter(Boolean)));
  const record = {
    sid: Session.sessionId || `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ts: Date.now(),
    correct,
    total: ids.length,
    mode: Session.mode || "mix",
    source: Session.source || "all",
    lines: (Session.variantLines && Session.variantLines.length ? Session.variantLines : allLines).slice(),
    tasks,
    timeLimit: Number(Session.timeLimit) || 0
  };
  Session.finished = true;
  Session.sessionRecord = record;
  DB.data.sessions = DB.data.sessions || [];
  DB.data.sessions.push(record);
  if (DB.data.sessions.length > 300) DB.data.sessions.splice(0, DB.data.sessions.length - 300);
  if (Session.mode === "variant" && DB.data.activeSession && DB.data.activeSession.sessionId === Session.sessionId) {
    delete DB.data.activeSession;
  }
  DB.save();
  if (typeof checkAchs === "function") checkAchs(true);
  go("result", { correct, total: ids.length, mode: Session.mode || "mix", sessionId: record.sid });
};

openTask = function (id) {
  const task = allBankTasks().find(item => String(item.id) === String(id));
  if (!task) { toast("Задание не найдено"); return; }
  const key = String(task.id);
  Session = {
    sessionId: `single-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ids: [task.id], idx: 0, mode: "single", exam: false,
    startedAt: Date.now(), timeLimit: 0, results: {}, order: [task.id],
    taskMap: { [key]: task }, taskLines: { [key]: taskLineNo(task) }
  };
  go("solve", { state: "input", input: "" });
};
function openHistoryTask(id, event) {
  if (event && event.stopPropagation) event.stopPropagation();
  DB.data.gaps = DB.data.gaps || {};
  delete DB.data.gaps[String(id)];
  DB.save();
  openTask(id);
}
function deleteTaskResult(id, event) {
  if (event && event.stopPropagation) event.stopPropagation();
  const task = allBankTasks().find(item => String(item.id) === String(id));
  if (!DB.ans(id)) { toast("Сохранённого результата нет"); return; }
  if (!confirm(`Удалить сохранённый результат задания №${task ? taskLineNo(task) : ""} · #${id}? Его можно будет решить заново.`)) return;
  DB.deleteAnswer(id);
  toast("Результат удалён — задание можно пройти заново");
  render(true);
}
function exitSession() {
  if (Session && Session.mode === "variant") {
    persistActiveVariantSession();
    const target = App.state.tab && Screens[App.state.tab] ? App.state.tab : "home";
    goTab(target);
    return;
  }
  if (Session && Object.keys(Session.results || {}).length) { finishSession(); return; }
  if (back()) return;
  goTab("tasks");
}

const _taskCardWithReset = taskCardHTML;
taskCardHTML = function (task) {
  const answer = DB.ans(task.id);
  const html = _taskCardWithReset(task);
  if (!answer) return html;
  return html.replace(
    `<button class="heart ${DB.fav(task.id) ? "on" : ""}" onclick="toggleFav(${task.id}, this)">${I.heart(DB.fav(task.id))}</button>`,
    `<button class="heart ${DB.fav(task.id) ? "on" : ""}" onclick="toggleFav(${task.id}, this)" aria-label="${DB.fav(task.id) ? "Убрать из избранного" : "Добавить в избранное"}">${I.heart(DB.fav(task.id))}</button>
     <button class="clear-answer" onclick="deleteTaskResult(${task.id},event)" aria-label="Удалить результат задания #${task.id}" title="Удалить результат">${I.trash()}</button>`
  );
};

/* ---------- аналитика по выбранным типам/номерам ---------- */
function selectedStatsLines() {
  const ready = window.readyLines();
  const saved = DB.data.settings.statsLines;
  if (!Array.isArray(saved) || !saved.length) return ready;
  return ready.filter(line => saved.indexOf(Number(line)) >= 0);
}
function setStatsLines(mode, line) {
  const ready = window.readyLines();
  let selected = selectedStatsLines().slice();
  if (mode === "all") selected = ready.slice();
  else if (mode === "toggle") {
    const n = Number(line);
    selected = selected.indexOf(n) >= 0 ? selected.filter(item => item !== n) : selected.concat(n);
    if (!selected.length) { toast("Оставьте выбранным хотя бы один тип задания"); return; }
  }
  DB.data.settings.statsLines = selected;
  DB.save();
  App.state.statsOpenSession = null;
  render(true);
}
function statsForLines(selected) {
  const allowed = new Set(selected.map(Number));
  const tasks = allBankTasks().filter(task => allowed.has(taskLineNo(task)));
  const result = { tasks, correct: 0, wrong: 0, answered: 0, attempts: 0, skills: {} };
  tasks.forEach(task => {
    const answer = DB.ans(task.id);
    if (answer) {
      result.answered++;
      if (answer.correct) result.correct++;
      else result.wrong++;
      result.attempts += Number(answer.tries) || 1;
    }
    const line = taskLineNo(task);
    const theory = (window.LINE_THEORY && window.LINE_THEORY[line]) || [];
    (task.theory || []).forEach(skillId => {
      const rule = theory.find(item => item.id === skillId);
      const skill = result.skills[skillId] || (result.skills[skillId] = { id: skillId, title: rule ? rule.title : skillId, ok: 0, bad: 0, total: 0 });
      skill.total++;
      if (answer) {
        if (answer.correct) skill.ok++;
        else skill.bad++;
      }
    });
  });
  result.total = tasks.length;
  result.unseen = Math.max(0, result.total - result.answered);
  result.skills = Object.keys(result.skills).map(id => {
    const skill = result.skills[id];
    skill.seen = skill.ok + skill.bad;
    skill.pct = skill.seen ? Math.round(skill.ok / skill.seen * 100) : -1;
    skill.state = skill.seen && skill.pct >= 75 ? "Знаю" : skill.seen && skill.pct < 60 ? "Подтянуть" : "В работе";
    return skill;
  }).sort((a, b) => (a.pct < 0 ? 101 : a.pct) - (b.pct < 0 ? 101 : b.pct));
  return result;
}
function statsSessionForLines(session, selected, allSelected) {
  if (Array.isArray(session.tasks)) {
    const allowed = new Set(selected.map(Number));
    const tasks = session.tasks.filter(task => allowed.has(Number(task.line)));
    if (!tasks.length) return null;
    return {
      total: tasks.length,
      correct: tasks.filter(task => task.correct === true).length,
      answered: tasks.filter(task => typeof task.correct === "boolean").length,
      tasks
    };
  }
  if (allSelected) return { total: Number(session.total) || 0, correct: Number(session.correct) || 0, answered: Number(session.total) || 0, tasks: null };
  return null;
}
function toggleSessionDetails(sid) {
  App.state.statsOpenSession = App.state.statsOpenSession === sid ? null : sid;
  render(true);
}
function sessionModeLabel(mode) {
  return ({ variant: "Вариант", exam: "Мини-экзамен", mistakes: "Работа над ошибками", single: "Самостоятельно", mix: "Тренировка", level: "По уровню", weak: "Слабая тема", skill: "По правилу", shuffle: "Перемешано", filtered: "Подборка" })[mode] || "Тренировка";
}
function sessionTaskRowsHTML(tasks) {
  const completed = (tasks || []).filter(task => typeof task.correct === "boolean");
  if (!completed.length) return `<div class="small muted">В этой сессии ещё нет завершённых заданий.</div>`;
  return `<div class="session-task-list">${completed.map(task => {
    const correct = task.correct === true;
    return `<div class="session-task-row">
      <button class="session-task-open" onclick="openHistoryTask(${Number(task.id)},event)" title="Открыть задание без ответа">
        <span class="badge-num">№${Number(task.line) || "?"}</span><span class="grow">Задание #${esc(task.id)}</span><span class="pill ${correct ? "green" : "red"}">${correct ? "Верно" : "Ошибка"}</span>
      </button>
      ${DB.ans(task.id) ? `<button class="clear-answer" onclick="deleteTaskResult(${Number(task.id)},event)" aria-label="Удалить результат задания #${esc(task.id)}" title="Удалить сохранённый результат">${I.trash()}</button>` : `<span class="tiny muted">нет результата</span>`}
    </div>`;
  }).join("")}</div>`;
}
Screens.stats = function () {
  const selected = selectedStatsLines();
  const ready = window.readyLines();
  const allSelected = selected.length === ready.length;
  const data = statsForLines(selected);
  const perLine = selected.map(line => {
    const tasks = data.tasks.filter(task => taskLineNo(task) === Number(line));
    const correct = tasks.filter(task => { const answer = DB.ans(task.id); return answer && answer.correct; }).length;
    const wrong = tasks.filter(task => { const answer = DB.ans(task.id); return answer && !answer.correct; }).length;
    const info = window.LINE_INFO[line] || {};
    return { line, title: info.name || `Задание №${line}`, total: tasks.length, correct, wrong, unseen: tasks.length - correct - wrong, pct: tasks.length ? Math.round(correct / tasks.length * 100) : 0 };
  });
  const knownSkills = data.skills.filter(skill => skill.state === "Знаю");
  const reviewSkills = data.skills.filter(skill => skill.state === "Подтянуть");
  const workingSkills = data.skills.filter(skill => skill.state === "В работе");
  const sessions = (DB.data.sessions || []).slice(-12).reverse().map((session, reverseIndex) => {
    const absoluteIndex = DB.data.sessions.length - 1 - reverseIndex;
    const view = statsSessionForLines(session, selected, allSelected);
    if (!view) return null;
    return { session, view, sid: session.sid || `old-session-${absoluteIndex}` };
  }).filter(Boolean);
  const sessionList = sessions.length ? `<div class="list">${sessions.map(({ session, view, sid }) => {
    const pct = view.total ? Math.round(view.correct / view.total * 100) : 0;
    const opened = App.state.statsOpenSession === sid;
    const date = new Date(session.ts || Date.now());
    const lineLabel = (view.tasks || []).length ? Array.from(new Set(view.tasks.map(task => Number(task.line)).filter(Boolean))).map(line => `№${line}`).join(", ") : "старые данные";
    return `<div class="card session-history-card">
      <button class="session-history-head" onclick="toggleSessionDetails('${esc(sid)}')" aria-expanded="${opened}">
        <span class="icon-tile ${pct >= 70 ? "green" : pct >= 40 ? "amber" : "red"}">${I.stats()}</span>
        <span class="grow"><span class="lr-t">${esc(sessionModeLabel(session.mode))} · ${view.correct} / ${view.total} верно</span><span class="lr-s">${date.toLocaleDateString("ru-RU", { day: "numeric", month: "long" })} · ${esc(lineLabel)}${view.answered < view.total ? ` · отвечено ${view.answered}` : ""}</span></span>
        <span class="pill ${pct >= 70 ? "green" : pct >= 40 ? "amber" : "red"}">${pct}%</span>
      </button>
      ${opened ? `<div class="session-history-details">${view.tasks ? sessionTaskRowsHTML(view.tasks) : `<div class="small muted">Список заданий для этой старой тренировки не сохранялся. Новые сессии будут содержать тип/номер каждого задания.</div>`}</div>` : ""}
    </div>`;
  }).join("")}</div>` : `<div class="empty"><div class="ic">${I.stats()}</div><div class="h">Пока нет тренировок</div><div class="p">Завершите вариант или тренировку — здесь появится история по выбранным типам.</div><button class="btn sm mt" onclick="startVariant()">Составить вариант</button></div>`;
  const mistakeCount = allMistakeTasks().filter(task => selected.indexOf(taskLineNo(task)) >= 0).length;
  const skillRows = (items, emptyText) => items.length ? `<div class="list">${items.map(skill => {
    const color = skill.pct >= 75 ? "var(--green)" : skill.pct < 60 ? "var(--red)" : "var(--amber)";
    return `<div class="list-row stats-skill-row"><div class="grow"><div class="row" style="justify-content:space-between"><div class="lr-t">${esc(skill.title)}</div><span class="pill ${skill.state === "Знаю" ? "green" : skill.state === "Подтянуть" ? "red" : "amber"}">${skill.pct}% · ${skill.state}</span></div><div class="bar mt-s" style="height:5px"><i style="width:${Math.max(4, skill.pct)}%;background:${color}"></i></div><div class="lr-s">${skill.ok} верно · ${skill.bad} с ошибкой · ${skill.total} заданий с правилом</div></div></div>`;
  }).join("")}</div>` : `<div class="card pad small muted">${emptyText}</div>`;
  return `
  <header class="topbar"><div class="grow"><div class="tb-title">Аналитика</div><div class="tb-sub">${allSelected ? "Все доступные типы/номера" : `Выбрано типов: ${selected.length}`}</div></div></header>
  <div class="content">
    <div class="card pad stats-filter">
      <div class="bold">Типы и номера заданий</div><div class="tiny muted mt-s">Выберите один или несколько; по умолчанию показаны все.</div>
      <div class="hscroll mt">
        <button class="chip ${allSelected ? "on" : ""}" onclick="setStatsLines('all')">Все типы</button>
        ${ready.map(line => `<button class="chip ${selected.indexOf(line) >= 0 ? "on" : ""}" onclick="setStatsLines('toggle',${line})">№${line}</button>`).join("")}
      </div>
    </div>

    <div class="hero mt">
      <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3>${data.correct} заданий уже получается</h3><p>${data.wrong} нужно повторить · ${data.unseen} ещё не решено</p></div><div class="pill" style="background:rgba(255,255,255,.18);color:#fff">${I.fire()} ${DB.streakCount()}</div></div>
      <div class="bar mt" style="margin-top:14px"><i style="width:${data.total ? Math.round(data.correct / data.total * 100) : 0}%"></i></div>
      <div class="tiny" style="margin-top:7px;opacity:.9">${data.correct} из ${data.total} заданий решено верно · ${data.attempts} попыток</div>
    </div>

    <div class="stat-grid mt stats-summary-grid">
      <div class="stat"><div class="v" style="color:var(--green)">${data.correct}</div><div class="l">Знаю · верно</div></div>
      <div class="stat"><div class="v" style="color:var(--red)">${data.wrong}</div><div class="l">Подтянуть</div></div>
      <div class="stat"><div class="v">${data.unseen}</div><div class="l">Не решено</div></div>
      <div class="stat"><div class="v">${data.attempts}</div><div class="l">Всего попыток</div></div>
    </div>

    <div class="sect"><div class="t">По типу/номеру</div></div>
    <div class="list stats-line-list">${perLine.map(line => `<div class="list-row"><div class="line-row-number">№${line.line}</div><div class="grow"><div class="row" style="justify-content:space-between"><div class="lr-t">${esc(line.title)}</div><div class="tiny bold" style="color:${line.pct >= 70 ? "var(--green)" : line.pct >= 40 ? "var(--amber)" : "var(--red)"}">${line.pct}%</div></div><div class="lr-s">${line.correct} знаю · ${line.wrong} подтянуть · ${line.unseen} не решено</div><div class="bar mt-s" style="height:5px"><i style="width:${line.pct}%;background:${line.pct >= 70 ? "var(--green)" : line.pct >= 40 ? "var(--amber)" : "var(--red)"}"></i></div></div></div>`).join("")}</div>

    <div class="sect"><div class="t">Уже знаю</div><div class="tiny muted">${knownSkills.length} тем</div></div>
    ${skillRows(knownSkills, "Пока нет тем с устойчиво верными ответами — решайте задания и возвращайтесь к этой сводке.")}

    <div class="sect"><div class="t">Нужно подтянуть</div><button class="a" onclick="${mistakeCount ? "startMistakeVariant()" : "startTrain('weak')"}">${mistakeCount ? "вариант из ошибок →" : "тренировать →"}</button></div>
    ${skillRows(reviewSkills, "Ошибок по выбранным типам пока нет. Для тренировки можно открыть слабые темы или решить новые задания.")}

    ${workingSkills.length ? `<div class="sect"><div class="t">В работе</div><div class="tiny muted">${workingSkills.length} тем</div></div>${skillRows(workingSkills, "")}` : ""}

    <div class="sect"><div class="t">Последние тренировки</div><div class="tiny muted">${sessions.length}</div></div>
    ${sessionList}

    ${!allSelected && (DB.data.sessions || []).some(session => !Array.isArray(session.tasks)) ? `<div class="tiny muted mt">Старые сессии без списка заданий видны только при выборе всех типов. Новые варианты сохраняют подробный список.</div>` : ""}
    <div class="sect"><div class="t">Активность</div><div class="tiny muted">7 дней</div></div>
    <div class="card pad">${weekDots()}</div>
  </div>
  ${navHTML()}`;
};

/* ---------- словарь по типам, правилам и категориям ---------- */
function setDictFilter(key, value) {
  App.state.params = Object.assign({}, App.state.params || {}, { [key]: value, q: key === "q" ? value : (App.state.params || {}).q || "" });
  render(true);
}
Screens.dict = function () {
  const p = App.state.params || {};
  const q = String(p.q || "").toLowerCase().trim();
  const line = Number(p.dictLine) || 0;
  const rule = String(p.dictRule || "");
  const group = p.dictGroup || "all";
  const rules = [];
  const ruleSeen = new Set();
  window.readyLines().forEach(n => ((window.LINE_THEORY || {})[n] || []).forEach(item => {
    if (!ruleSeen.has(item.id)) { ruleSeen.add(item.id); rules.push({ id: item.id, title: item.title, line: n }); }
  }));
  let list = (window.DICT || []).slice();
  if (line) list = list.filter(item => item.line === line);
  if (rule) list = list.filter(item => item.ruleIds.indexOf(rule) >= 0);
  if (group === "hard") list = list.filter(item => Number(item.level) >= 3);
  if (group === "mistakes") list = list.filter(item => {
    const answer = DB.ans(item.taskId);
    return DB.isMistake(item.taskId) || (answer && Number(answer.tries) > 1);
  });
  if (q) list = list.filter(item => item.search.indexOf(q) >= 0);
  const total = (window.DICT || []).length;
  const visible = list.slice(0, 100);
  return `
  <header class="topbar">
    <button class="tb-btn" onclick="goTab('profile')">${I.back()}</button>
    <div class="grow"><div class="tb-title">Словарь</div><div class="tb-sub">${total} строк из заданий всех типов</div></div>
  </header>
  <div class="content">
    <div class="search">${I.search()}<input id="dq" placeholder="Найти слово или правило…" value="${esc(p.q || "")}" oninput="dictSearch(this.value)">${q ? `<button onclick="setDictFilter('q','')" style="color:var(--muted)">${I.close()}</button>` : ""}</div>
    <div class="sect"><div class="t">Тип задания</div><div class="tiny muted">${line ? `№${line}` : "все"}</div></div>
    <div class="hscroll"><button class="chip ${!line ? "on" : ""}" onclick="setDictFilter('dictLine',0)">Все типы</button>${window.readyLines().map(n => `<button class="chip ${line === n ? "on" : ""}" onclick="setDictFilter('dictLine',${n})">№${n}</button>`).join("")}</div>
    <div class="row mt dict-select-row">
      <label class="tiny muted grow" for="dictRule">Правило</label>
      <select id="dictRule" onchange="setDictFilter('dictRule',this.value)">
        <option value="">Все правила</option>
        ${rules.map(item => `<option value="${esc(item.id)}" ${rule === item.id ? "selected" : ""}>№${item.line} · ${esc(item.title)}</option>`).join("")}
      </select>
    </div>
    <div class="hscroll mt" aria-label="Категории слов">
      <button class="chip ${group === "all" ? "on" : ""}" onclick="setDictFilter('dictGroup','all')">Все слова</button>
      <button class="chip ${group === "hard" ? "on" : ""}" onclick="setDictFilter('dictGroup','hard')">Сложные</button>
      <button class="chip ${group === "mistakes" ? "on" : ""}" onclick="setDictFilter('dictGroup','mistakes')">Легко ошибиться · мои ошибки</button>
    </div>
    <div class="tiny muted mt-s" style="padding:0 2px">Сложные — высокий уровень задания. «Легко ошибиться» — строки, где уже была ошибка или понадобилась повторная попытка.</div>
    ${line === 4 ? `<div class="tiny muted mt-s nav-norm-note">В заданиях №4 иногда специально дано ошибочное ударение. Здесь сверху всегда нормативная форма, а исходное слово из задания подписано отдельно.</div>` : ""}
    <div class="tiny muted mt" style="padding:0 2px">${list.length} совпадений · буква в слове скрыта, подсказка объясняет правило.</div>
    <div class="list mt dict-results">
      ${visible.map(item => {
        const mistake = DB.isMistake(item.taskId) || ((DB.ans(item.taskId) || {}).tries > 1);
        const tags = `${item.level >= 3 ? `<span class="pill red">Сложное</span>` : ""}${mistake ? `<span class="pill amber">Есть ошибка</span>` : ""}`;
        const ruleNames = item.rules.slice(0, 2).join(" · ");
        const sourceWord = item.sourceWords && item.sourceWords.length
          ? `<span class="dict-source">В задании было: ${markWord(item.sourceWords.join(", "), q)}</span><br>`
          : "";
        const normLabel = item.line === 4 && item.normalizedStress ? `<span class="dict-norm-label">Нормативно</span>` : "";
        return `<button class="dict-row" onclick="openTask(${Number(item.taskId)})">
          <div class="dict-l"><b>№${item.line}</b><small>ряд ${esc(item.row)}</small></div>
          <div class="grow"><div class="dict-w">${markWord(item.words.join(", "), q)}${normLabel}</div>
            <div class="dict-r">${sourceWord}${esc(item.hint).slice(0, 180)}</div>
            <div class="dict-meta"><span>${esc(ruleNames || "Без привязки к правилу")}</span>${tags}</div>
          </div><span class="chev" style="margin-left:8px">${I.chev()}</span>
        </button>`;
      }).join("")}
      ${list.length ? "" : `<div class="empty"><div class="ic">${I.search()}</div><div class="h">Ничего не найдено</div><div class="p">Попробуйте другое слово, правило или тип задания.</div></div>`}
    </div>
    ${list.length > 100 ? `<div class="tiny muted mt" style="text-align:center">Показаны первые 100 совпадений — уточните фильтр</div>` : ""}
  </div>
  ${navHTML()}`;
};
function dictSearch(value) {
  clearTimeout(dictT);
  dictT = setTimeout(() => {
    App.state.params = Object.assign({}, App.state.params || {}, { q: value });
    render(true);
    const input = $("#dq");
    if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  }, 220);
}

/* ---------- Проверка опубликованной HTML-версии и переход к релизам ---------- */
const UPDATE_RELEASES_URL = "https://github.com/Demiyanvp/Repeat_local/releases/latest";
const UPDATE_RELEASE_API_URL = "https://api.github.com/repos/Demiyanvp/Repeat_local/releases/latest";
window.htmlUpdateState = { state: "idle", message: "Проверьте, доступна ли новая HTML-версия." };
window.androidUpdateState = { message: "Откройте страницу релизов, чтобы проверить обновление и скачать APK." };
function compareUpdateVersions(left, right) {
  const parse = value => {
    const match = String(value || "").trim().replace(/^v/i, "").match(/^(\d+(?:\.\d+){0,3})$/);
    return match ? match[1].split(".").map(Number) : null;
  };
  const a = parse(left), b = parse(right);
  if (!a || !b) return null;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] || 0) - (b[i] || 0);
    if (difference) return difference > 0 ? 1 : -1;
  }
  return 0;
}
function updateHtmlStatus(payload) {
  payload = payload || {};
  const state = payload.state || "idle";
  const version = payload.version ? ` v${String(payload.version).replace(/^v/i, "")}` : "";
  const messages = {
    checking: "Проверяем релизы GitHub…",
    available: payload.hasHtml
      ? `Доступна новая версия${version}. Откройте релиз, чтобы скачать HTML-файл.`
      : `Доступна новая версия${version}, но HTML-файл пока не прикреплён к релизу.`,
    notAvailable: `Установлена последняя HTML-версия${version}.`,
    error: String(payload.message || "Не удалось проверить обновления. Откройте страницу релизов вручную."),
    idle: "Проверьте, доступна ли новая HTML-версия."
  };
  window.htmlUpdateState = {
    state,
    version: payload.version || "",
    releaseUrl: payload.releaseUrl || UPDATE_RELEASES_URL,
    hasHtml: !!payload.hasHtml,
    hasApk: !!payload.hasApk,
    message: messages[state] || messages.idle
  };
  const info = document.getElementById("htmlUpdateInfo");
  const action = document.getElementById("htmlUpdateAction");
  const row = document.getElementById("htmlUpdateRow");
  if (info) info.textContent = window.htmlUpdateState.message;
  if (action) action.textContent = state === "checking" ? "…" : state === "available" || state === "error" ? "Открыть релизы" : "Проверить";
  if (row) row.onclick = state === "available" || state === "error" ? openHtmlReleasePage : checkHtmlUpdates;
}
async function checkHtmlUpdates() {
  updateHtmlStatus({ state: "checking" });
  try {
    if (typeof window.fetch !== "function") throw new Error("браузер не поддерживает сетевую проверку");
    const response = await window.fetch(UPDATE_RELEASE_API_URL, {
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-store"
    });
    if (response.status === 404) {
      updateHtmlStatus({ state: "error", message: "Релизы ещё не опубликованы. Откройте страницу релизов позже." });
      return;
    }
    if (!response.ok) throw new Error(`сервер вернул HTTP ${response.status}`);
    const release = await response.json();
    const version = String(release.tag_name || "").replace(/^v/i, "");
    const comparison = compareUpdateVersions(version, window.APP_VERSION || "");
    if (comparison === null) throw new Error("не удалось определить номер версии релиза");
    const assets = Array.isArray(release.assets) ? release.assets : [];
    updateHtmlStatus({
      state: comparison > 0 ? "available" : "notAvailable",
      version,
      releaseUrl: release.html_url || UPDATE_RELEASES_URL,
      hasHtml: assets.some(asset => asset.name === "Repet11.html"),
      hasApk: assets.some(asset => asset.name === "Repet11.apk")
    });
  } catch (error) {
    updateHtmlStatus({
      state: "error",
      message: `Проверка не удалась: ${String(error && error.message || "проверьте подключение к интернету")}`
    });
  }
}
function openHtmlReleasePage() {
  window.open(UPDATE_RELEASES_URL, "_blank", "noopener,noreferrer");
}
function openAndroidReleasePage() {
  window.androidUpdateState.message = "Открываем страницу релизов GitHub — там можно скачать APK и установить его.";
  const info = document.getElementById("androidUpdateInfo");
  if (info) info.textContent = window.androidUpdateState.message;
  if (window.Native && typeof window.Native.openLatestRelease === "function") {
    window.Native.openLatestRelease();
  } else {
    window.location.href = UPDATE_RELEASES_URL;
  }
}

/* ---------- обновления Windows-версии из настроек ---------- */
window.desktopUpdateState = { state: "idle", message: "Проверку обновлений можно запустить вручную." };
function updateDesktopStatus(payload) {
  payload = payload || {};
  const state = payload.state || "idle";
  const version = payload.version ? ` ${String(payload.version)}` : "";
  const percent = Number(payload.percent) || 0;
  const messages = {
    checking: "Проверяем обновления…",
    available: `Найдена новая версия${version}. Загружаем…`,
    downloading: `Загрузка обновления · ${Math.max(0, Math.min(100, Math.round(percent)))}%`,
    downloaded: `Обновление${version} готово к установке.`,
    notAvailable: "Установлена последняя версия.",
    error: `Проверка не удалась: ${String(payload.message || "проверьте подключение к интернету")}`,
    idle: "Проверку обновлений можно запустить вручную."
  };
  window.desktopUpdateState = { state, message: messages[state] || messages.idle, version: payload.version || "" };
  const info = document.getElementById("desktopUpdateInfo");
  const action = document.getElementById("desktopUpdateAction");
  const row = document.getElementById("desktopUpdateRow");
  if (info) info.textContent = window.desktopUpdateState.message;
  if (action) action.textContent = state === "downloaded" ? "Установить" : state === "checking" || state === "downloading" ? "" : "Проверить";
  if (row) row.onclick = state === "downloaded" ? installDesktopUpdate : checkDesktopUpdates;
  if (state === "downloaded") toast("Обновление готово — нажмите «Установить» в настройках", 3500);
  else if (state === "notAvailable") toast("У вас установлена последняя версия", 1800);
  else if (state === "error") toast("Не удалось проверить обновления", 2200);
}
async function checkDesktopUpdates() {
  const bridge = window.desktopBridge;
  if (!bridge || typeof bridge.checkForUpdates !== "function") {
    updateDesktopStatus({ state: "idle" });
    window.desktopUpdateState.message = "Автообновление доступно в Windows-приложении.";
    const info = document.getElementById("desktopUpdateInfo");
    if (info) info.textContent = window.desktopUpdateState.message;
    toast("Проверка обновлений доступна в версии для ПК", 2200);
    return;
  }
  updateDesktopStatus({ state: "checking" });
  try {
    const result = await bridge.checkForUpdates();
    if (result && result.state && result.state !== "checking") updateDesktopStatus(result);
  } catch (error) {
    updateDesktopStatus({ state: "error", message: error && error.message ? error.message : "неизвестная ошибка" });
  }
}
async function installDesktopUpdate() {
  const bridge = window.desktopBridge;
  if (!bridge || typeof bridge.installUpdate !== "function") return;
  try { await bridge.installUpdate(); }
  catch (error) { updateDesktopStatus({ state: "error", message: error && error.message ? error.message : "не удалось установить" }); }
}
function initDesktopUpdates() {
  const bridge = window.desktopBridge;
  if (!bridge || !bridge.isDesktop) return;
  if (typeof bridge.onUpdateStatus === "function") bridge.onUpdateStatus(updateDesktopStatus);
  if (typeof bridge.getUpdateStatus === "function") bridge.getUpdateStatus().then(updateDesktopStatus).catch(() => {});
}
window.addEventListener("load", () => setTimeout(initDesktopUpdates, 300));

const _profileWithDesktopUpdates = Screens.profile;
Screens.profile = function () {
  let html = _profileWithDesktopUpdates();
  const isDesktop = !!(window.desktopBridge && window.desktopBridge.isDesktop);
  const isAndroid = !!(window.Native && typeof window.Native.deviceInfo === "function");
  let updateRow;
  if (isDesktop) {
    updateRow = `<button class="list-row" id="desktopUpdateRow" onclick="checkDesktopUpdates()">
      <div class="icon-tile indigo">${I.refresh()}</div><div class="grow"><div class="lr-t">Обновление приложения</div><div class="lr-s" id="desktopUpdateInfo">${esc(window.desktopUpdateState.message)}</div></div>
      <span class="pill gray" id="desktopUpdateAction">Проверить</span>
    </button>`;
  } else if (isAndroid) {
    updateRow = `<button class="list-row" id="androidUpdateRow" onclick="openAndroidReleasePage()">
      <div class="icon-tile indigo">${I.refresh()}</div><div class="grow"><div class="lr-t">Обновление приложения</div><div class="lr-s" id="androidUpdateInfo">${esc(window.androidUpdateState.message)}</div></div>
      <span class="pill gray">Проверить</span>
    </button>`;
  } else {
    const openRelease = window.htmlUpdateState.state === "available" || window.htmlUpdateState.state === "error";
    updateRow = `<button class="list-row" id="htmlUpdateRow" onclick="${openRelease ? "openHtmlReleasePage()" : "checkHtmlUpdates()"}">
      <div class="icon-tile indigo">${I.refresh()}</div><div class="grow"><div class="lr-t">Обновление приложения</div><div class="lr-s" id="htmlUpdateInfo">${esc(window.htmlUpdateState.message)}</div></div>
      <span class="pill gray" id="htmlUpdateAction">${openRelease ? "Открыть релизы" : "Проверить"}</span>
    </button>`;
  }
  html = html.replace(
    /(<div class="sect"><div class="t">Настройки<\/div><\/div>\s*<div class="list">[\s\S]*?)(\s*<\/div>\s*<div class="sect"><div class="t">Приложение<\/div><\/div>)/,
    (_match, settingsList, appSection) => `${settingsList}${updateRow}${appSection}`
  );
  const errorVariantRow = `<button class="list-row" onclick="startMistakeVariant()"><div class="icon-tile red">${I.target()}</div><div class="grow"><div class="lr-t">Вариант только из ошибок</div><div class="lr-s">Выбрать типы, количество и таймер</div></div>${I.chev()}</button>`;
  html = html.replace(/(<button class="list-row" onclick="startVariant\(\)">[\s\S]*?<\/button>)/, `$1${errorVariantRow}`);
  return html;
};

/* После основного boot данные уже загружены и текущий тип применён. */
window.addEventListener("load", () => {
  if (DB && DB.data) {
    const restored = restoreActiveVariantSession();
    if (restored && App.state.screen !== "onboard") render(true);
  }
});
