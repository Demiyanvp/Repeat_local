/* ============================================================
   Типы/номера заданий: банк, теория, прогресс и метрики
   привязаны к выбранному типу (9–16).
   Подключается последним — после app.js и app_v6.js.
   ============================================================ */
(function () {
  /* ---------- описания линий ---------- */
  window.LINE_INFO = {
    4: { name: "Орфоэпические нормы", topic: "Орфоэпические нормы (ударение)", short: "Ударения" },
    9: { name: "Правописание корней", topic: "Правописание корней", short: "Корни" },
    10: { name: "Правописание приставок", topic: "Правописание приставок", short: "Приставки" },
    11: { name: "Правописание суффиксов", topic: "Правописание суффиксов", short: "Суффиксы" },
    12: { name: "Окончания глаголов и причастий", topic: "Окончания и формы глагола", short: "Окончания" },
    13: { name: "Правописание НЕ и НИ", topic: "Правописание НЕ и НИ", short: "НЕ/НИ" },
    14: { name: "Слитно, раздельно, через дефис", topic: "Слитное и раздельное написание", short: "Слитно/раздельно" },
    15: { name: "Н и НН", topic: "Н и НН", short: "Н/НН" },
    16: { name: "Знаки препинания", topic: "Знаки препинания при однородных членах и в ССП", short: "Пунктуация" }
  };

  /* Типы/номера, для которых импортирован банк заданий */
  window.LINE_BANKS = {};
  if (window.TASKS_LINE_4 && window.TASKS_LINE_4.length) window.LINE_BANKS[4] = window.TASKS_LINE_4;
  if (window.TASKS_LINE_9 && window.TASKS_LINE_9.length) window.LINE_BANKS[9] = window.TASKS_LINE_9;
  if (window.TASKS_LINE_10 && window.TASKS_LINE_10.length) window.LINE_BANKS[10] = window.TASKS_LINE_10;
  if (window.TASKS_REPET && window.TASKS_REPET.length) window.LINE_BANKS[11] = window.TASKS_REPET;
  if (window.TASKS_LINE_12 && window.TASKS_LINE_12.length) window.LINE_BANKS[12] = window.TASKS_LINE_12;
  if (window.TASKS_LINE_13 && window.TASKS_LINE_13.length) window.LINE_BANKS[13] = window.TASKS_LINE_13;
  if (window.TASKS_LINE_14 && window.TASKS_LINE_14.length) window.LINE_BANKS[14] = window.TASKS_LINE_14;
  if (window.TASKS_LINE_15 && window.TASKS_LINE_15.length) window.LINE_BANKS[15] = window.TASKS_LINE_15;
  if (window.TASKS_LINE_16 && window.TASKS_LINE_16.length) window.LINE_BANKS[16] = window.TASKS_LINE_16;
  /* У каждого задания сохранён номер типа, в том числе в смешанном варианте. */
  Object.keys(window.LINE_BANKS).forEach(line => {
    window.LINE_BANKS[line].forEach(task => { task.line = Number(line); });
  });

  /* Теория хранится отдельно по каждому типу; глобальная THEORY остаётся активной для старых экранов. */
  window.LINE_THEORY = { 11: window.THEORY || [] };
  if (window.THEORY_LINE_4) window.LINE_THEORY[4] = window.THEORY_LINE_4;
  if (window.THEORY_LINE_9) window.LINE_THEORY[9] = window.THEORY_LINE_9;
  if (window.THEORY_LINE_10) window.LINE_THEORY[10] = window.THEORY_LINE_10;
  if (window.THEORY_LINE_12) window.LINE_THEORY[12] = window.THEORY_LINE_12;
  if (window.THEORY_LINE_13) window.LINE_THEORY[13] = window.THEORY_LINE_13;
  if (window.THEORY_LINE_14) window.LINE_THEORY[14] = window.THEORY_LINE_14;
  if (window.THEORY_LINE_15) window.LINE_THEORY[15] = window.THEORY_LINE_15;
  if (window.THEORY_LINE_16) window.LINE_THEORY[16] = window.THEORY_LINE_16;

  const AVAILABLE = Object.keys(window.LINE_BANKS).map(Number).sort((a, b) => a - b);

  /* ---------- список типов заданий для экранов ---------- */
  window.LINES = [4, 9, 10, 11, 12, 13, 14, 15, 16].map(id => {
    const bank = window.LINE_BANKS[id];
    return {
      id: id,
      name: (window.LINE_INFO[id] || {}).name || ("Задание №" + id),
      topic: (window.LINE_INFO[id] || {}).topic || "",
      count: bank ? bank.length : 0,
      ready: !!bank
    };
  });

  /* ---------- выбранный тип задания ---------- */
  window.currentLine = function () {
    const fallback = window.LINE_BANKS[11] ? 11 : (AVAILABLE[0] || 11);
    const raw = (DB.data.settings && DB.data.settings.line) || fallback;
    const n = Number(raw);
    return window.LINE_BANKS[n] ? n : (AVAILABLE[0] || 11);
  };

  /* подменяет глобальные TASKS/THEORY/META под выбранный тип — остальной код не трогаем */
  window.applyLine = function (silent) {
    const line = window.currentLine();
    const bank = window.LINE_BANKS[line] || [];
    const theory = window.LINE_THEORY[line] || [];
    const info = window.LINE_INFO[line] || {};

    /* Вопросы импортированы вместе с банком: сохраняем точную формулировку каждого типа. */
    bank.forEach(t => { t.line = line; });
    window.TASKS = bank.slice();
    window.THEORY = theory;
    window.ACTIVE_LINE = line;
    window.META = Object.assign({}, window.META, {
      taskNo: line,
      topic: info.topic || info.name || ("Задание №" + line),
      lineName: info.name || ""
    });
    /* карточки правил собираются из теории выбранного типа */
    window.FLASHCARDS = [];
    theory.forEach(t => (t.rows || []).forEach((r, i) => {
      window.FLASHCARDS.push({
        id: t.id + ":" + i, skill: t.id, group: t.group, title: t.title,
        front: r.s, back: r.r, ex: r.e, exc: t.exc
      });
    }));
    if (!silent) return line;
    return line;
  };

  /* какие типы готовы — для бейджей в интерфейсе */
  window.readyLines = function () { return AVAILABLE.slice(); };

  /* ---------- переключение типа задания из интерфейса ---------- */
  window.switchLine = function (id) {
    const n = Number(id);
    if (!window.LINE_BANKS[n]) {
      toast("Тип/номер №" + n + " ещё в разработке");
      return;
    }
    if (n === window.currentLine()) {
      toast("Тип/номер №" + n + " уже открыт");
      goTab("home");
      return;
    }
    DB.data.settings.line = n;
    DB.save();
    window.applyLine();
    /* Активный смешанный вариант не зависит от выбранного типа — сохраняем его для продолжения. */
    try { if (typeof persistActiveVariantSession === "function") persistActiveVariantSession(); } catch (e) {}
    App.state.screen = "home"; App.state.tab = "home"; App.state.params = {};
    render(true);
    window.scrollTo(0, 0);
    haptic(12);
    toast("Открыто задание №" + n + " · " + window.META.topic);
  };

  /* Запуск правила из вкладки теории переводит тренировку на выбранный тип,
     не смешивая задания соседних номеров. */
  window.trainTheoryRule = function (line, skill) {
    const n = Number(line);
    if (!window.LINE_BANKS[n]) { toast("Для этого типа заданий пока нет банка"); return; }
    DB.data.settings.line = n;
    DB.save();
    window.applyLine(true);
    App.state.params = Object.assign({}, App.state.params, { theoryLine: n });
    startTrain("skill", { skill: skill });
  };

  /* ---------- «потренировать правило»: не уводим в пустую тренировку ---------- */
  if (typeof window.startTrain === "function") {
    const _startTrain = window.startTrain;
    window.startTrain = function (mode, opts) {
      if (mode === "skill" && opts && opts.skill) {
        const pool = window.TASKS.filter(t => t.theory.indexOf(opts.skill) >= 0);
        if (!pool.length) {
          toast("По этому правилу отдельных заданий нет — открываю весь тип/номер");
          return _startTrain("mix", {});
        }
      }
      return _startTrain(mode, opts);
    };
  }

  /* ---------- метрики считаем по активному типу ---------- */
  const _summary = DB.summary;
  DB.summary = function () {
    const total = window.TASKS.length;
    let correct = 0, wrong = 0, solved = 0;
    window.TASKS.forEach(t => {
      const a = DB.ans(t.id);
      if (!a) return;
      if (a.correct) { correct++; solved++; }
      else { wrong++; if (a.solvedOnce) solved++; }
    });
    return {
      correct: correct, wrong: wrong, solved: solved, total: total,
      pct: total ? Math.round((correct / total) * 100) : 0,
      attempts: correct + wrong
    };
  };

  /* сводка по всем типам — для экрана «О приложении» и переключателя */
  window.linesSummary = function () {
    return LINES.map(l => {
      let correct = 0;
      (window.LINE_BANKS[l.id] || []).forEach(t => { const a = DB.ans(t.id); if (a && a.correct) correct++; });
      return { id: l.id, name: l.name, total: l.count, correct: correct, ready: l.ready };
    });
  };

  /* ---------- старт ----------
     применяем тип только когда база уже загружена (экран ещё не нарисован,
     поэтому просто откладываем до первого db-ready) */
  if (DB && DB.data) {
    window.applyLine();
  } else {
    document.addEventListener("DOMContentLoaded", function () { if (DB && DB.data) window.applyLine(); });
    window.addEventListener("load", function () { if (DB && DB.data) window.applyLine(); });
  }
})();
