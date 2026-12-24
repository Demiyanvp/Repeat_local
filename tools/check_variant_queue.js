#!/usr/bin/env node
/* Runtime checks for single-line variants and the cross-line mistake queue. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const storage = {};
const document = {
  querySelector: () => null,
  querySelectorAll: () => [],
  getElementById: () => null,
  addEventListener() {},
  body: { style: {}, classList: { add() {}, remove() {}, toggle() {} } },
  documentElement: { style: { setProperty() {} } },
  hidden: false
};
const context = {
  console, document,
  localStorage: {
    getItem: key => storage[key] || null,
    setItem: (key, value) => { storage[key] = value; },
    removeItem: key => { delete storage[key]; }
  },
  navigator: {},
  scrollTo() {}, addEventListener() {},
  setInterval: () => 0, clearInterval() {}, setTimeout: () => 0,
  confirm: () => true, alert() {},
  window: null
};
context.window = context;
vm.createContext(context);

for (const file of [
  "app/assets/www/data.js",
  "app/assets/www/tasks2.js",
  "app/assets/www/tasks_ege11.js",
  "app/assets/www/theory_line12.js",
  "app/assets/www/tasks_line12.js",
  "app/assets/www/tasks_extra.js",
  "app/assets/www/tasks_extra_authored.js",
  "app/assets/www/tasks_line16.js",
  "app/assets/www/theory_extra.js",
  "app/assets/www/tasks_imported_fipi.js",
  "app/assets/www/tasks_imported_fipi_16.js",
  "app/assets/www/app.js",
  "app/assets/www/app_v6.js",
  "app/assets/www/lines.js",
  "app/assets/www/app_enhancements.js"
]) {
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename: file });
}

vm.runInContext(`
  DB.reset();
  window.applyLine(true);
  go = function (screen, params) {
    App.state.screen = screen;
    App.state.params = params || {};
  };
  render = function () {};
`, context);

const highDigitResult = vm.runInContext(`(() => {
  const task = window.TASKS_LINE_15.find(item => item.id === 1218);
  const html = inputBlockHTML(task, { input: "" });
  return {
    slots: answerSlotCount(task),
    maxlength: html.includes('maxlength="8"') ? 8 : 0,
    digits: Array.from({ length: 8 }, (_, index) => String(index + 1)).filter(digit => html.includes("tapNum(" + String.fromCharCode(39) + digit + String.fromCharCode(39) + ")")),
    reversedAnswerAccepted: answerMatches(task, "876541")
  };
})()`, context);
assert.equal(highDigitResult.slots, 8, "line 15 source task should expose all eight numbered positions");
assert.equal(highDigitResult.maxlength, 8, "line 15 answer input should accept up to eight digits");
assert.deepEqual(Array.from(highDigitResult.digits), ["1", "2", "3", "4", "5", "6", "7", "8"]);
assert.equal(highDigitResult.reversedAnswerAccepted, true, "accepted answer permutations should remain order-insensitive");

const gapKeyboardCoverage = vm.runInContext(`(() => {
  const missing = [];
  Object.keys(window.LINE_BANKS).forEach(line => {
    window.LINE_BANKS[line].forEach(task => {
      const choices = gapChoicesFor();
      (task.expl || []).forEach(explanation => (explanation.let || []).forEach(letter => {
        if (/^[А-ЯЁ]$/.test(letter) && !choices.includes(letter)) missing.push({ line, id: task.id, letter });
      }));
    });
  });
  const task880 = window.LINE_BANKS[11].find(task => task.id === 880);
  const keyboardsByLine = {};
  const keyboardVariantsByLine = {};
  Object.keys(window.LINE_BANKS).forEach(line => {
    const bank = window.LINE_BANKS[line];
    keyboardsByLine[line] = gapChoicesFor().join("");
    keyboardVariantsByLine[line] = new Set(bank.map(() => gapChoicesFor().join(""))).size;
  });
  return {
    missing,
    keyboardsByLine,
    keyboardVariantsByLine,
    task880Required: task880.expl.find(item => item.n === 5).let[0],
    task880HasRequiredKey: gapChoicesFor().includes("С")
  };
})()`, context);
assert.deepEqual(Array.from(gapKeyboardCoverage.missing), [], "every answer letter with a physical gap is available on its line keyboard");
assert.deepEqual(JSON.parse(JSON.stringify(gapKeyboardCoverage.keyboardsByLine)), {
  4: "АЕЁЗИОСУЧЩЪЫЮЯ", 9: "АЕЁЗИОСУЧЩЪЫЮЯ", 10: "АЕЁЗИОСУЧЩЪЫЮЯ",
  11: "АЕЁЗИОСУЧЩЪЫЮЯ", 12: "АЕЁЗИОСУЧЩЪЫЮЯ", 13: "АЕЁЗИОСУЧЩЪЫЮЯ",
  14: "АЕЁЗИОСУЧЩЪЫЮЯ", 15: "АЕЁЗИОСУЧЩЪЫЮЯ", 16: "АЕЁЗИОСУЧЩЪЫЮЯ"
}, "one shared keyboard should contain only letters used in answers anywhere in the app");
assert.equal(gapKeyboardCoverage.task880Required, "С", "task 880 row 5 requires С");
assert.equal(gapKeyboardCoverage.task880HasRequiredKey, true, "line 11 keyboard must include С for task 880");
assert.deepEqual(JSON.parse(JSON.stringify(gapKeyboardCoverage.keyboardVariantsByLine)), {
  4: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1, 16: 1
}, "each line must use one identical keyboard across all of its tasks");

const importedRenderResult = vm.runInContext(`(() => {
  const task = window.TASKS_LINE_9.find(item => item.id === 682);
  const html = resultBlockHTML(task, "wrong", { user: "1" });
  return {
    hasSolutionIdea: html.includes(task.solutionIntro),
    hasSourceLink: taskSourceHTML(task).includes("open original") || taskSourceHTML(task).includes("открыть оригинал"),
    noMissingTheoryLink: !html.includes("openTheory('undefined'") && !html.includes('openTheory("undefined"')
  };
})()`, context);
assert.equal(importedRenderResult.hasSolutionIdea, true, "imported solution introduction should render");
assert.equal(importedRenderResult.hasSourceLink, true, "imported task should link to its source page");
assert.equal(importedRenderResult.noMissingTheoryLink, true, "source tasks without a local rule must not create a broken theory link");

const line16RenderResult = vm.runInContext(`(() => {
  const task = window.TASKS_LINE_16.find(item => item.id === 1253);
  const html = resultBlockHTML(task, "wrong", { user: "1" });
  return {
    rows: task.rows.length,
    hasSolutionIdea: html.includes(task.solutionIntro),
    hasSourceLink: taskSourceHTML(task).includes("open original") || taskSourceHTML(task).includes("открыть оригинал"),
    hasLocalRule: html.includes(window.ORTHO_RULE_TEXT["l16-double"]),
    permutationsAccepted: answerMatches(window.TASKS_LINE_16.find(item => item.id === 1302), "4321")
  };
})()`, context);
assert.equal(line16RenderResult.rows, 5, "line 16 should expose five numbered sentences");
assert.equal(line16RenderResult.hasSolutionIdea, true, "line-16 solution idea should render");
assert.equal(line16RenderResult.hasSourceLink, true, "line-16 task should link to its source page");
assert.equal(line16RenderResult.hasLocalRule, true, "line-16 explanation should use the local shared rule text");
assert.equal(line16RenderResult.permutationsAccepted, true, "line-16 answer variants should remain order-insensitive");

const sheetDigitResult = vm.runInContext(`(() => {
  const task = window.TASKS_LINE_15.find(item => item.id === 1218);
  Session = { ids: [task.id], idx: 0, mode: "single" };
  const html = sheetHTML("gapnum");
  return {
    maxlength: html.includes('maxlength="8"') ? 8 : 0,
    digits: Array.from({ length: 8 }, (_, index) => String(index + 1)).filter(digit => html.includes("numPick(" + String.fromCharCode(39) + digit + String.fromCharCode(39) + ")"))
  };
})()`, context);
assert.equal(sheetDigitResult.maxlength, 8, "manual answer sheet should accept eight digits too");
assert.deepEqual(Array.from(sheetDigitResult.digits), ["1", "2", "3", "4", "5", "6", "7", "8"]);

const defaultCounts = vm.runInContext(`startVariant(); App.state.params.counts`, context);
assert.equal(Object.values(defaultCounts).reduce((sum, count) => sum + Number(count || 0), 0), 1,
  "default variant should allow one task on the active line");
assert.equal(defaultCounts[11], 1, "default variant should select one task from the active line");

for (const line of [13, 14, 16]) {
  vm.runInContext(`
    App.state.params = { counts: { ${line}: 1 } };
    buildVariant();
  `, context);
  const result = vm.runInContext(`({
    count: Session.ids.length,
    line: taskLineNo(currentSessionTask()),
    variantLines: Session.variantLines.slice()
  })`, context);
  assert.equal(result.count, 1, `line ${line} should build a one-task variant`);
  assert.equal(result.line, line, `single-line variant should contain only line ${line}`);
  assert.deepEqual(Array.from(result.variantLines), [line]);
}

const queueResult = vm.runInContext(`(() => {
  const first = window.LINE_BANKS[9][0].id;
  const second = window.LINE_BANKS[16][0].id;
  DB.setAns(first, false, "1", 1);
  DB.setAns(second, false, "1", 1);
  DB.load();
  window.applyLine(true);

  startTrain("mistakes");
  const initialCount = Session.ids.length;
  const initialNext = hasNextTask();
  const firstCurrent = Session.ids[Session.idx];
  DB.setAns(firstCurrent, true, "1", 1);
  Session.results[firstCurrent] = true;
  const nextAfterCorrect = hasNextTask();
  nextTask();
  const nextId = Session.ids[Session.idx];
  const secondStillQueued = DB.isMistake(second);

  DB.setAns(second, true, "1", 1);
  Session.results[second] = true;
  const lastHasNext = hasNextTask();
  nextTask();
  const bothCleared = !DB.isMistake(first) && !DB.isMistake(second);

  DB.setAns(first, false, "1", 1);
  DB.setAns(second, false, "1", 1);
  startTrain("mistakes");
  const wrongCurrent = Session.ids[Session.idx];
  DB.setAns(wrongCurrent, false, "2", 1);
  Session.results[wrongCurrent] = false;
  nextTask();
  const afterWrongNextId = Session.ids[Session.idx];
  const afterWrongHasNext = hasNextTask();
  DB.setAns(afterWrongNextId, true, "1", 1);
  Session.results[afterWrongNextId] = true;
  nextTask();
  return {
    initialCount, initialNext, nextAfterCorrect, firstCurrent, nextId,
    secondStillQueued, lastHasNext, bothCleared, afterWrongNextId,
    afterWrongHasNext, firstMistakeStillSaved: DB.isMistake(first),
    resolvedSecondRemoved: !DB.isMistake(second),
    globalRemainingMistakes: allMistakeTasks().map(task => task.id)
  };
})()`, context);

assert.equal(queueResult.initialCount, 2, "mistake training should include errors from both lines");
assert.equal(queueResult.initialNext, true);
assert.equal(queueResult.nextAfterCorrect, true, "other errors must remain queued after a correct answer");
assert.equal(queueResult.nextId, 1253, "next cross-line line-16 error should be selected");
assert.equal(queueResult.secondStillQueued, true);
assert.equal(queueResult.lastHasNext, false, "last resolved error should finish the queue");
assert.equal(queueResult.bothCleared, true);
assert.equal(queueResult.afterWrongNextId, 1253, "a wrong answer should not block the following line-16 task");
assert.equal(queueResult.afterWrongHasNext, false, "each error is visited at most once per run");
assert.equal(queueResult.firstMistakeStillSaved, true, "an unresolved error must persist after the run");
assert.equal(queueResult.resolvedSecondRemoved, true, "a correctly resolved error should be removed");
assert.deepEqual(Array.from(queueResult.globalRemainingMistakes), [9001]);

console.log("PASS: one shared answer-letter keyboard across all lines, restricted to letters used in answers; up-to-8-digit entry, imported rendering and global queue also validated.");
