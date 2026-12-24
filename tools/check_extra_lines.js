#!/usr/bin/env node
/* Structural and key audit for the additional EGE practice banks. */
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const window = {};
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
  "app/assets/www/tasks_imported_fipi_16.js"
]) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  vm.runInNewContext(source, { window, console });
}

const expectedCounts = { 4: 103, 9: 85, 10: 106, 13: 87, 14: 87, 15: 117, 16: 81 };
const expectedAnswers = {
  4009: "4", 4010: "3", 4011: "3", 4012: "4", 4013: "5",
  9009: "1234", 9010: "234", 9011: "1234", 9012: "123", 9013: "1234", 9014: "15", 9015: "1234",
  10009: "1234", 10010: "1234", 10011: "1245", 10012: "1245", 10013: "1245", 10014: "25", 10015: "25",
  13009: "1234", 13010: "1234", 13011: "124", 13012: "1234", 13013: "13", 13014: "1234", 13015: "135",
  14009: "135", 14010: "4", 14011: "135", 14012: "12", 14013: "123", 14014: "15", 14015: "3",
  15001: "12", 15002: "123", 15003: "124", 15004: "123", 15005: "235", 15006: "35", 15007: "124", 15008: "123", 15009: "245", 15010: "235", 15011: "145", 15012: "145", 15013: "1235", 15014: "123", 15015: "135"
};
const seen = new Set();
const theoryKeys = new Set();
const banks = Object.fromEntries(Object.keys(expectedCounts).map(line => [line, window[`TASKS_LINE_${line}`]]));
const findTask = id => Object.values(banks).reduce((found, bank) => found || bank.find(task => String(task.id) === String(id)), null);
let total = 0;

for (const line of Object.keys(expectedCounts).map(Number)) {
  const bank = window[`TASKS_LINE_${line}`];
  const theory = window[`THEORY_LINE_${line}`] || [];
  assert(Array.isArray(bank), `missing task bank for line ${line}`);
  assert.equal(bank.length, expectedCounts[line], `task count for line ${line}`);
  const ids = new Set(theory.map(topic => topic.id));
  theory.forEach(topic => theoryKeys.add(topic.id));

  for (const task of bank) {
    total++;
    assert.equal(Number(task.line), line, `wrong line on task ${task.id}`);
    assert(!seen.has(task.id), `duplicate task id ${task.id}`);
    seen.add(task.id);
    assert(task.source && task.source.trim(), `missing source on task ${task.id}`);
    assert(task.q && task.q.trim(), `missing prompt on task ${task.id}`);
    assert.equal(task.rows.length, task.expl.length, `row/explanation count on task ${task.id}`);
    assert(task.expl.every(item => item.e && item.e.trim()), `empty explanation on task ${task.id}`);

    const answerFromExplanations = task.expl.filter(item => item.ok).map(item => String(item.n)).join("");
    assert.equal(task.answer, answerFromExplanations, `answer does not match explained rows on task ${task.id}`);
    assert(task.answers.includes(task.answer), `answer alias missing on task ${task.id}`);
    assert(Array.isArray(task.theory), `theory list missing on task ${task.id}`);
    if (!task.sourceUrl) assert(task.theory.length, `no linked theory on authored task ${task.id}`);
    for (const key of task.theory) assert(ids.has(key), `task ${task.id} refers to missing theory ${key}`);
    for (const item of task.expl) {
      for (const key of item.ruleKeys || []) assert(ids.has(key), `task ${task.id} explanation refers to missing theory ${key}`);
      if (task.sourceUrl) assert(item.status && item.status.trim(), `missing imported explanation label on task ${task.id}, row ${item.n}`);
    }
    if (task.sourceUrl) {
      assert.match(task.sourceUrl, /^https:\/\/repet\.ai\/tests\/ege\/russian\/\d+$/, `invalid source URL on task ${task.id}`);
      assert(task.solutionIntro && task.solutionIntro.trim(), `missing imported solution idea on task ${task.id}`);
      assert(task.answers.every(answer => /^[1-8]+$/.test(answer)), `invalid imported answer variant on task ${task.id}`);
      const answerSets = new Set(task.answers.map(answer => Array.from(answer).sort().join("")));
      assert.equal(answerSets.size, 1, `answer permutations disagree on task ${task.id}`);
      assert.equal(Array.from(answerSets)[0], task.answer, `canonical answer mismatch on task ${task.id}`);
    }
  }
}

for (const task of window.TASKS_LINE_15) {
  if (task.sourceUrl) {
    assert(["Н", "НН"].includes(task.targetLetter), `line 15 target letter missing on task ${task.id}`);
    assert(task.rows.length >= 3 && task.rows.length <= 8, `line 15 numbered gaps outside supported range on task ${task.id}`);
    assert(task.rows.every((row, index) => row.n === index + 1 && row.label && row.label.includes(`(${row.n})`)), `line 15 source gap mapping missing on task ${task.id}`);
    assert(task.answers.every(answer => Array.from(answer).every(digit => Number(digit) <= task.rows.length)), `line 15 answer exceeds gap count on task ${task.id}`);
  } else {
    assert(task.q.includes("пишется НН"), `line 15 authored prompt missing НН instruction on task ${task.id}`);
    assert(task.rows.every(row => row.label && row.label.includes("[Н/НН]")), `line 15 authored placeholder missing on task ${task.id}`);
  }
}

assert.equal(total, 666, "additional bank size, including imported source tasks");
assert.equal(window.TASKS_REPET.length, 87, "line 11 bank size; source tasks already exist and must not be duplicated");
assert.equal(window.TASKS_LINE_12.length, 85, "line 12 bank size; source tasks already exist and must not be duplicated");
assert.equal(total + window.TASKS_REPET.length + window.TASKS_LINE_12.length, 838, "all supported bank size");
assert.deepEqual(JSON.parse(JSON.stringify(window.REPETAI_EGE_IMPORT.importedCounts)), { 4: 90, 9: 70, 10: 91, 13: 72, 14: 72, 15: 102 }, "unique imported counts");
assert.equal(window.REPETAI_EGE_IMPORT.omittedPlaceholders["13"], 10, "empty line-13 placeholders omitted");
assert.equal(window.REPETAI_EGE_IMPORT.reusedLines["11"], 87, "line 11 source records reuse the existing bank");
assert.equal(window.REPETAI_EGE_IMPORT.reusedLines["12"], 85, "line 12 source records reuse the existing bank");
const import16 = JSON.parse(JSON.stringify(window.REPETAI_EGE_IMPORT_16));
assert.equal(import16.sourceRecords, 82, "line 16 source record count");
assert.equal(import16.importedCount, 81, "line 16 unique imported count");
assert.match(import16.sourceSha256, /^[0-9a-f]{64}$/, "line 16 source fingerprint");
assert.deepEqual(import16.omittedDuplicateIds, [[1284, 1294]], "line 16 duplicate statement group");
assert.equal(window.TASKS_IMPORTED_FIPI_16.length, 81, "line 16 generated bank size");
assert.equal(window.TASKS_LINE_16.find(task => task.id === 1253).answer, "125", "line 16 reviewed answer");
const permutationTask16 = window.TASKS_LINE_16.find(task => task.id === 1302);
assert.equal(permutationTask16.answer, "1234", "line 16 canonical answer order");
assert.equal(permutationTask16.answers.length, 24, "line 16 accepts all source answer permutations");
assert(window.TASKS_LINE_16.some(task => task.id === 1284), "first line 16 duplicate retained");
assert(!window.TASKS_LINE_16.some(task => task.id === 1294), "repeated line 16 question omitted");
for (const task of window.TASKS_LINE_16) {
  assert.equal(task.rows.length, 5, `line 16 task ${task.id} should have five sentences`);
  assert(task.rows.every((row, index) => row.n === index + 1 && row.label), `line 16 task ${task.id} has invalid sentence rows`);
  assert(task.theory.length > 0, `line 16 task ${task.id} has no mapped local theory`);
}
for (const line of [11, 12]) {
  const bank = line === 11 ? window.TASKS_REPET : window.TASKS_LINE_12;
  const reference = window.REPETAI_EGE_IMPORT.reusedLineAnswersAndRows[String(line)];
  assert.equal(Object.keys(reference).length, bank.length, `source reuse reference count for line ${line}`);
  for (const [id, expected] of Object.entries(reference)) {
    const task = bank.find(item => String(item.id) === id);
    assert(task, `source task ${id} on line ${line} should already be in the app`);
    assert.equal(Array.from(String(task.answer)).sort().join(""), expected.answer, `reused source answer ${id}`);
    const rowText = task.rows.map(row => row.label != null
      ? normalizeQuestionPart(row.label, line)
      : row.parts.map(part => normalizeQuestionPart(part.join(""), line)).join("")).join("||");
    const rowHash = crypto.createHash("sha256").update(rowText, "utf8").digest("hex");
    assert.equal(rowHash, expected.rowsSha256, `reused source question rows ${id}`);
  }
}
assert.equal(theoryKeys.size, 54, "theory key count");

const canonicalRuleText = window.ORTHO_RULE_TEXT || {};
const fullBanks = {
  4: window.TASKS_LINE_4, 9: window.TASKS_LINE_9, 10: window.TASKS_LINE_10,
  11: window.TASKS_REPET, 12: window.TASKS_LINE_12,
  13: window.TASKS_LINE_13, 14: window.TASKS_LINE_14, 15: window.TASKS_LINE_15,
  16: window.TASKS_LINE_16
};
const fullTheory = {
  4: window.THEORY_LINE_4, 9: window.THEORY_LINE_9, 10: window.THEORY_LINE_10,
  11: window.THEORY, 12: window.THEORY_LINE_12,
  13: window.THEORY_LINE_13, 14: window.THEORY_LINE_14, 15: window.THEORY_LINE_15,
  16: window.THEORY_LINE_16
};
const allTheoryIds = new Set();
const canonicalRuleIds = new Set();
let checkedSharedRuleDescriptions = 0;
for (const line of [4, 9, 10, 11, 12, 13, 14, 15, 16]) {
  const topics = fullTheory[line] || [];
  const topicIds = new Set();
  for (const topic of topics) {
    assert(!topicIds.has(topic.id), `duplicate theory key ${topic.id} on line ${line}`);
    assert(!allTheoryIds.has(topic.id), `theory key ${topic.id} is reused across lines`);
    topicIds.add(topic.id);
    allTheoryIds.add(topic.id);
    if (Object.prototype.hasOwnProperty.call(canonicalRuleText, topic.id)) {
      canonicalRuleIds.add(topic.id);
      for (const row of topic.rows || []) {
        assert.equal(row.r, canonicalRuleText[topic.id], `shared rule description differs for ${topic.id} on line ${line}`);
        checkedSharedRuleDescriptions++;
      }
    }
  }
  const validKeys = new Set(topics.map(topic => topic.id));
  for (const task of fullBanks[line] || []) {
    for (const key of task.theory || []) assert(validKeys.has(key), `task ${task.id} has no theory topic ${key} on line ${line}`);
    for (const item of task.expl || []) {
      for (const key of item.ruleKeys || []) assert(validKeys.has(key), `task ${task.id} explanation has no rule ${key} on line ${line}`);
    }
  }
}
assert.equal(canonicalRuleIds.size, Object.keys(canonicalRuleText).length, "each shared rule text must have a theory topic");
assert(checkedSharedRuleDescriptions > canonicalRuleIds.size, "shared descriptions should be checked against all repeated theory rows");

for (const [id, answer] of Object.entries(expectedAnswers)) {
  const record = findTask(id);
  assert(record, `missing expected task ${id}`);
  assert.equal(record.answer, answer, `reviewed answer key for task ${id}`);
}

function normalizeQuestionPart(value, line) {
  let text = String(value || "").normalize("NFC");
  if (line !== 4) text = text.toLowerCase();
  return text.replace(/[^\p{L}\p{N}\p{M}]/gu, "");
}
for (const line of Object.keys(expectedCounts).map(Number)) {
  const questionKeys = new Map();
  for (const task of window[`TASKS_LINE_${line}`]) {
    const rowKeys = task.rows.map(row => row.label != null
      ? normalizeQuestionPart(row.label, line)
      : row.parts.map(part => normalizeQuestionPart(part.join(""), line)).join("|"));
    const key = [line, normalizeQuestionPart(task.q, line), ...rowKeys].join("::");
    assert(!questionKeys.has(key), `duplicate question in line ${line}: ${questionKeys.get(key)} and ${task.id}`);
    questionKeys.set(key, task.id);
  }
}
assert.deepEqual(Object.keys(window.TASKS_IMPORTED_FIPI).sort(), ["10", "13", "14", "15", "4", "9"], "only missing lines should be imported");

for (const line of [9, 10]) {
  const firstNewId = line === 9 ? 9009 : 10009;
  const tasks = window[`TASKS_LINE_${line}`].filter(task => !task.sourceUrl && task.id >= firstNewId);
  for (const task of tasks) {
    for (let rowIndex = 0; rowIndex < task.rows.length; rowIndex++) {
      const row = task.rows[rowIndex];
      const explanation = task.expl[rowIndex];
      const words = Array.from(explanation.e.matchAll(/«([^»]+)» — (буквы нет|[А-ЯЁ])\./g));
      assert.equal(words.length, row.parts.length, `word count in task ${task.id}, row ${rowIndex + 1}`);
      assert.equal(explanation.let.length, row.parts.length, `letter count in task ${task.id}, row ${rowIndex + 1}`);
      for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
        const [left, right] = row.parts[wordIndex];
        const letter = words[wordIndex][2] === "буквы нет" ? "" : words[wordIndex][2].toLowerCase();
        const rebuilt = (left + letter + right).toLowerCase();
        assert.equal(rebuilt, words[wordIndex][1].toLowerCase(), `spelling mismatch in task ${task.id}, row ${rowIndex + 1}`);
        assert.equal(explanation.let[wordIndex], letter.toUpperCase(), `answer letter mismatch in task ${task.id}, row ${rowIndex + 1}`);
      }
    }
  }
}

for (const id of Object.keys(expectedAnswers)) {
  const task = findTask(id);
  assert(task.source.startsWith("Авторская учебная подборка"), `non-authored provenance label on task ${id}`);
}

const DB = { summary: () => ({}), ans: () => null, data: { settings: { line: 11 } } };
vm.runInNewContext(fs.readFileSync(path.join(root, "app/assets/www/lines.js"), "utf8"), {
  window, console, DB, document: { addEventListener() {} }
});
const allIds = new Set();
let allBankCount = 0;
for (const [line, bank] of Object.entries(window.LINE_BANKS)) {
  for (const task of bank) {
    allBankCount++;
    assert(!allIds.has(String(task.id)), `duplicate task ID across line banks: ${task.id}`);
    allIds.add(String(task.id));
  }
}
assert.equal(allBankCount, 838, "all ready line bank size");
assert.equal(allIds.size, 838, "unique IDs across all ready lines");

const allExpectedCounts = { 4: 103, 9: 85, 10: 106, 11: 87, 12: 85, 13: 87, 14: 87, 15: 117, 16: 81 };
for (const line of Object.keys(allExpectedCounts).map(Number)) {
  DB.data.settings.line = line;
  window.applyLine(true);
  assert.equal(window.ACTIVE_LINE, line, `active line after applyLine(${line})`);
  assert.equal(window.TASKS.length, allExpectedCounts[line], `app task view for line ${line}`);
  const topicIds = new Set((window.THEORY || []).map(topic => topic.id));
  for (const task of window.TASKS) {
    for (const key of task.theory) assert(topicIds.has(key), `runtime theory missing ${key} on task ${task.id}`);
  }
}

const indexHtml = fs.readFileSync(path.join(root, "app/assets/www/index.html"), "utf8");
const scriptOrder = ["tasks_extra.js", "tasks_extra_authored.js", "tasks_line16.js", "theory_extra.js", "tasks_imported_fipi.js", "tasks_imported_fipi_16.js", "app.js"]
  .map(name => indexHtml.indexOf(`src=\"${name}\"`));
assert(scriptOrder.every(index => index >= 0), "missing app script in index.html");
assert(scriptOrder.every((index, i) => i === 0 || scriptOrder[i - 1] < index), "additional bank/theory script order is incorrect");
assert(!indexHtml.includes("tasks_extra_imported.js"), "stale draft script is still referenced");

console.log(`PASS: ${total} additional tasks across 7 lines (${total + window.TASKS_REPET.length + window.TASKS_LINE_12.length} total); runtime mapping, ${theoryKeys.size} shared rule keys/descriptions, all task-rule links, answer keys, sources, and line-15/16 formats validated.`);
