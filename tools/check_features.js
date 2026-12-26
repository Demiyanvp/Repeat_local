#!/usr/bin/env node
/* Behavioral checks for global stats, saved variants, navigation preferences and dictionary consistency. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const desktopCss = fs.readFileSync(path.join(root, "app/assets/www/desktop-features.css"), "utf8");
const desktopPackage = JSON.parse(fs.readFileSync(path.join(root, "desktop/package.json"), "utf8"));
const desktopLock = JSON.parse(fs.readFileSync(path.join(root, "desktop/package-lock.json"), "utf8"));
const desktopMain = fs.readFileSync(path.join(root, "desktop/main.cjs"), "utf8");
const androidManifest = fs.readFileSync(path.join(root, "app/AndroidManifest.xml"), "utf8");
const releaseWorkflow = fs.readFileSync(path.join(root, ".github/workflows/desktop-release.yml"), "utf8");
assert.match(desktopCss, /\.screen\{height:100vh;height:100dvh;min-height:0;overflow-x:hidden;overflow-y:auto/, "desktop screen must have an explicit wheel-scroll container");
assert.match(desktopCss, /\.content > \.hero,.content > \.card,.content > \.list:not\(\.stats-line-list\):not\(\.dict-results\),.content > \.variant-summary\{max-width:100%\}/, "wide desktop cards should use the full content width");
assert.match(desktopCss, /\.level-cards\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\);gap:12px;overflow:visible;margin:0;padding:0\}/, "desktop level cards should expand into three equal full-width columns");
assert.match(desktopCss, /\.level-cards > \.level-card\{margin-top:0\}/, "level cards should reset the generic stacked-card top margin so all three align");
assert.match(desktopCss, /text-overflow:ellipsis/, "narrow side navigation labels should truncate with an ellipsis");
assert.match(desktopCss, /body\.nav-left\.nav-collapsed \.nav-item \.nav-label\{display:none\}/, "collapsed side navigation should show icons only");
assert.match(desktopCss, /body\.nav-left\.nav-collapsed \.nav-resume > span:not\(\.nav-resume-icon\)/, "collapsed-side resume card should keep only its icon");
assert.equal(desktopPackage.build.win.icon, "icon.ico");
assert.equal(desktopPackage.build.win.signAndEditExecutable, true, "Windows executable resources must be edited so the taskbar uses the app icon");
assert.equal(desktopPackage.build.nsis.installerIcon, "icon.ico");
assert.equal(desktopPackage.build.nsis.uninstallerIcon, "icon.ico");
assert(desktopPackage.build.files.includes("icon.ico"), "runtime icon must be packaged with Electron");
assert(fs.existsSync(path.join(root, "desktop/icon.ico")), "Windows icon asset should exist");
assert.match(desktopMain, /icon: path\.join\(__dirname, "icon\.ico"\)/, "Electron window should use the application icon");
assert.match(desktopMain, /setAppUserModelId\("ru\.repet11\.desktop"\)/, "Windows taskbar grouping should use the app identity");
assert.equal(desktopLock.version, desktopPackage.version);
assert.equal(desktopLock.packages[""].version, desktopPackage.version);
assert.match(releaseWorkflow, /build-android:[\s\S]*?runs-on: ubuntu-latest/);
assert.match(releaseWorkflow, /\.\/build\/build\.sh Repet11\.apk/);
assert.match(releaseWorkflow, /actions\/download-artifact@v8/);
const androidVersionName = (androidManifest.match(/android:versionName="([^"]+)"/) || [])[1];
const androidVersionCode = Number((androidManifest.match(/android:versionCode="(\d+)"/) || [])[1]);
assert.ok(Number.isInteger(androidVersionCode) && androidVersionCode > 0, "Android versionCode should be a positive integer");
const storage = {};
const classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
const documentListeners = Object.create(null);
const desktopScroller = { scrollTop: 0 };
const document = {
  querySelector: selector => selector === "#app > .screen" ? desktopScroller : null,
  querySelectorAll: () => [],
  getElementById: () => null,
  addEventListener(type, listener) {
    (documentListeners[type] || (documentListeners[type] = [])).push(listener);
  },
  body: { style: {}, classList },
  documentElement: { style: { setProperty() {} }, setAttribute() {} },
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
  matchMedia: query => ({ matches: query === "(min-width: 900px)" }),
  scrollTo() {}, addEventListener() {},
  setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
  confirm: () => true, alert() {},
  window: null
};
context.window = context;
vm.createContext(context);

assert.match(releaseWorkflow, /android_version=.*AndroidManifest\.xml/);
assert.match(releaseWorkflow, /lock_version=.*package-lock\.json/);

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
vm.runInContext("scrollPageTo(240)", context);
assert.equal(desktopScroller.scrollTop, 240, "desktop navigation/reset logic should scroll the explicit screen container");
assert.equal(vm.runInContext("pageScrollTop()", context), 240, "desktop scroll-position restoration should read the screen container");
vm.runInContext("scrollPageTo(0)", context);
assert.equal(context.APP_VERSION, desktopPackage.version, "Web and desktop versions should be released together");
assert.equal(androidVersionName, desktopPackage.version, "Android and desktop versions should be released together");

vm.runInContext(`
  DB.reset();
  window.applyLine(true);
  go = function (screen, params) {
    App.state.history.push({ screen: App.state.screen, params: App.state.params });
    App.state.screen = screen;
    App.state.params = params || {};
  };
  render = function () {};
`, context);
const homeHtml = vm.runInContext("Screens.home()", context);
assert.match(homeHtml, /class="hscroll level-cards"/);
assert.equal((homeHtml.match(/class="card tap level-card"/g) || []).length, 3, "home screen should render all three level cards in the responsive grid");

const bankSummary = vm.runInContext(`({
  lines: window.readyLines().slice(),
  dictionaryRows: window.DICT.length,
  defaultLines: selectedStatsLines().slice(),
  totalStatsTasks: statsForLines(window.readyLines()).total
})`, context);
assert.deepEqual(Array.from(bankSummary.lines), [4, 9, 10, 11, 12, 13, 14, 15, 16]);
assert.equal(bankSummary.totalStatsTasks, 838, "global stats should include every supported task type");
assert.equal(bankSummary.dictionaryRows > 3000, true, "dictionary should include rows across all task types");
assert.deepEqual(Array.from(bankSummary.defaultLines), Array.from(bankSummary.lines), "stats should default to all types/numbers");

const stressDictionary = vm.runInContext("window.DICT.filter(item => item.line === 4)", context);
assert.equal(stressDictionary.length, 515, "line-4 dictionary should include every word row");
assert.equal(stressDictionary.filter(item => !item.normalizedStress).length, 0, "every line-4 word should use the stress shown in its explanation");
assert.equal(vm.runInContext(`window.DICT.filter(item => item.line === 4).every(item =>
  dictionaryTokens(item.words[0]).some(word => dictionaryTokens(item.hint).some(candidate =>
    normalizeDictionaryToken(word) === normalizeDictionaryToken(candidate) && hasDictionaryStressMark(word) && hasDictionaryStressMark(candidate)
  ))
)`, context), true, "the displayed stress mark must agree with the word in the explanation");
assert.equal(stressDictionary.filter(item => item.sourceWords && item.sourceWords.length).length, 224, "only intentionally incorrect source forms should be shown separately");
const correctedStressRow = vm.runInContext("window.DICT.find(item => item.taskId === 4001 && item.row === 2)", context);
assert.equal(correctedStressRow.words[0], "каталОг");
assert.equal(correctedStressRow.sourceWords[0], "катАлог");
assert.match(correctedStressRow.hint, /каталОг/);
assert.equal(vm.runInContext("formatDictionaryStressWord('о́тзыв')", context), "О́тзыв", "initial stress must remain visible when a capitalized word starts a sentence");

const navigationProfile = vm.runInContext("Screens.profile()", context);
assert.match(navigationProfile, /Положение меню/);
assert.match(navigationProfile, /больших экранов и планшетов рекомендуем нижнее меню/);
vm.runInContext(`DB.data.settings.navPosition = "left"; DB.data.settings.navCollapsed = false; DB.data.settings.navWidth = 244`, context);
const resizeHandle = { closest(selector) { return selector === ".nav-resize-handle" ? this : null; } };
const fireDocumentEvent = (type, event) => (documentListeners[type] || []).forEach(listener => listener(event || {}));
fireDocumentEvent("pointerdown", { target: resizeHandle, button: 0, clientX: 244, preventDefault() {} });
fireDocumentEvent("pointermove", { clientX: 300 });
fireDocumentEvent("pointerup");
assert.equal(vm.runInContext("DB.data.settings.navWidth", context), 300, "dragging the divider should persist the sidebar width");
assert.equal(vm.runInContext("DB.data.settings.navPosition", context), "left");
fireDocumentEvent("pointerdown", { target: resizeHandle, button: 0, clientX: 300, preventDefault() {} });
fireDocumentEvent("pointermove", { clientX: 100 });
fireDocumentEvent("pointerup");
assert.equal(vm.runInContext("DB.data.settings.navCollapsed", context), true, "dragging the divider to the threshold should collapse to icons");
assert.equal(vm.runInContext("DB.data.settings.navWidth", context), 300, "collapsing should retain the expanded width for later restore");
vm.runInContext("toggleNavigationCollapsed()", context);
assert.equal(vm.runInContext("DB.data.settings.navPosition", context), "left", "collapsing the side panel must not change the saved menu position");
assert.equal(vm.runInContext("DB.data.settings.navCollapsed", context), false);
assert.match(vm.runInContext("navHTML()", context), /nav-collapse/);
vm.runInContext(`setNavigationPosition("bottom"); const collapsed = DB.data.settings.navCollapsed; toggleNavigationCollapsed(); window.__navState = {position:DB.data.settings.navPosition,collapsed:DB.data.settings.navCollapsed,collapsedBefore:collapsed}`, context);
assert.equal(vm.runInContext("window.__navState.position", context), "bottom");
assert.equal(vm.runInContext("window.__navState.collapsed", context), vm.runInContext("window.__navState.collapsedBefore", context), "bottom-nav selection must stay independent from sidebar collapse state");

const tasksToSeed = vm.runInContext(`({
  easy: window.LINE_BANKS[9][0],
  hard: window.LINE_BANKS[16][0],
  taskFour: window.LINE_BANKS[4][0]
})`, context);
vm.runInContext(`
  DB.setAns(${tasksToSeed.easy.id}, true, "12", 5);
  DB.setAns(${tasksToSeed.hard.id}, false, "1", 4);
  DB.data.settings.statsLines = [9, 16];
  DB.save();
`, context);
const filteredStats = vm.runInContext(`({
  lines: selectedStatsLines().slice(),
  data: statsForLines(selectedStatsLines()),
  html: Screens.stats()
})`, context);
assert.deepEqual(Array.from(filteredStats.lines), [9, 16]);
assert.equal(filteredStats.data.correct, 1);
assert.equal(filteredStats.data.wrong, 1);
assert.equal(filteredStats.data.total, 166);
const answeredCard = vm.runInContext(`taskCardHTML(findTaskById(${tasksToSeed.easy.id}))`, context);
assert.match(answeredCard, /class="clear-answer"/, "answered task cards should offer an individual reset action");
assert.match(filteredStats.html, /Все типы/);
assert.match(filteredStats.html, /№9/);
assert.match(filteredStats.html, /№16/);
assert.match(filteredStats.html, /stats-summary-grid/, "analytics should separate summary progress from the four metric tiles");

vm.runInContext("DB.data.settings.statsLines = [9]; DB.save()", context);
assert.deepEqual(Array.from(vm.runInContext("selectedStatsLines()", context)), [9], "stats can be filtered to one type");
vm.runInContext("DB.data.settings.statsLines = window.readyLines(); DB.save()", context);

vm.runInContext("startVariant()", context);
vm.runInContext("setVariantSource('mistakes')", context);
assert.equal(vm.runInContext("App.state.params.source", context), "mistakes", "builder source toggle should switch to error-only tasks");
vm.runInContext("setVariantSource('all')", context);
const initialBuilder = vm.runInContext(`({
  source: App.state.params.source,
  timerEnabled: App.state.params.timerEnabled,
  html: Screens["variant-builder"]()
})`, context);
assert.equal(initialBuilder.source, "all");
assert.equal(initialBuilder.timerEnabled, false, "variant timer should be off by default");
assert.match(initialBuilder.html, /без времени/);
assert.doesNotMatch(initialBuilder.html, /checked onchange="setVariantTimerEnabled/);
vm.runInContext("setVariantTimerEnabled(true)", context);
assert.equal(vm.runInContext("App.state.params.timerEnabled", context), true);
vm.runInContext("setVariantTimerEnabled(false); App.state.params.counts = {9: 1}; App.state.params.timerMinutes = 0; buildVariant()", context);
const builtVariant = vm.runInContext(`({
  mode: Session.mode,
  count: Session.ids.length,
  line: taskLineNo(currentSessionTask()),
  timeLimit: Session.timeLimit,
  activeSaved: DB.data.activeSession && DB.data.activeSession.sessionId === Session.sessionId,
  sessionId: Session.sessionId
})`, context);
assert.equal(builtVariant.mode, "variant");
assert.equal(builtVariant.count, 1);
assert.equal(builtVariant.line, 9);
assert.equal(builtVariant.timeLimit, 0, "untimed variants should have no countdown");
assert.equal(builtVariant.activeSaved, true, "active variant should be persisted");

vm.runInContext(`App.state.params = {state:"input", input:"2"}; persistCurrentVariantDraft(); goTab("stats")`, context);
const suspended = vm.runInContext(`({
  screen: App.state.screen,
  sameSession: DB.data.activeSession.sessionId === "${builtVariant.sessionId}",
  draft: DB.data.activeSession.drafts[String(Session.ids[Session.idx])].input,
  nav: navHTML()
})`, context);
assert.equal(suspended.screen, "stats");
assert.equal(suspended.sameSession, true, "changing tabs must retain the active variant");
assert.equal(suspended.draft, "2", "answer draft should survive tab navigation");
assert.match(suspended.nav, /Продолжить вариант/);
vm.runInContext("Session = null; resumeSession()", context);
assert.equal(vm.runInContext("App.state.screen", context), "solve");
assert.equal(vm.runInContext("App.state.params.input", context), "2");

/* The persisted result list is a snapshot; opening/re-solving its task cannot rewrite it. */
const taskId = builtVariant.count ? vm.runInContext("Session.ids[0]", context) : 0;
vm.runInContext(`
  DB.setAns(${taskId}, true, "12", 3);
  Session.results[String(${taskId})] = true;
  finishSession();
`, context);
const completedRecord = vm.runInContext(`DB.data.sessions[DB.data.sessions.length - 1]`, context);
assert.equal(completedRecord.mode, "variant");
assert.equal(completedRecord.tasks.length, 1);
assert.equal(completedRecord.tasks[0].line, 9);
assert.equal(completedRecord.tasks[0].correct, true);
assert.equal(vm.runInContext("DB.data.activeSession", context), undefined, "finished variant should leave the resume queue");
vm.runInContext(`App.state.screen = 'stats'; App.state.tab = 'stats'; App.state.params = {}; App.state.statsOpenSession = '${completedRecord.sid}'`, context);
const detailHtml = vm.runInContext("Screens.stats()", context);
assert.match(detailHtml, /Вариант/);
assert.match(detailHtml, /toggleSessionDetails/);
assert.match(detailHtml, /openHistoryTask/);
assert.match(detailHtml, /deleteTaskResult/);
assert.match(detailHtml, /№9/);
const recordBeforeRetry = JSON.stringify(completedRecord);
vm.runInContext(`openHistoryTask(${taskId})`, context);
assert.equal(vm.runInContext("App.state.params.state", context), "input", "history task opens as a fresh unsolved attempt");
assert.equal(vm.runInContext("Session.mode", context), "single", "history re-attempt is a standalone session");
vm.runInContext(`DB.setAns(${taskId}, false, "1", 2)`, context);
assert.equal(JSON.stringify(completedRecord), recordBeforeRetry, "repeat attempt must not mutate original session stats");

/* A result can be removed without deleting the immutable session snapshot. */
vm.runInContext(`DB.deleteAnswer(${taskId})`, context);
assert.equal(vm.runInContext(`DB.ans(${taskId})`, context), null);
assert.equal(JSON.stringify(completedRecord), recordBeforeRetry);

/* The error-only variant takes its source pool exclusively from recorded mistakes. */
vm.runInContext(`
  DB.reset(); window.applyLine(true);
  const wrong4 = window.LINE_BANKS[4][0];
  const wrong15 = window.LINE_BANKS[15][0];
  DB.setAns(wrong4.id, false, "1", 1);
  DB.setAns(wrong15.id, false, "1", 1);
  startMistakeVariant();
`, context);
const errorBuilder = vm.runInContext(`({
  source: App.state.params.source,
  line4: variantPoolForLine(4,"mistakes").length,
  line15: variantPoolForLine(15,"mistakes").length,
  html: Screens["variant-builder"]()
})`, context);
assert.equal(errorBuilder.source, "mistakes");
assert.equal(errorBuilder.line4, 1);
assert.equal(errorBuilder.line15, 1);
assert.match(errorBuilder.html, /Только с ошибками/);
vm.runInContext("App.state.params.counts = {4:1, 15:1}; buildVariant()", context);
const mistakeVariant = vm.runInContext(`({
  mode: Session.mode,
  ids: Session.ids.slice(),
  lines: Session.ids.map(id => taskLineNo(findTaskById(id)))
})`, context);
assert.equal(mistakeVariant.mode, "variant");
assert.deepEqual(Array.from(mistakeVariant.lines).sort((a,b) => a-b), [4, 15]);
assert(mistakeVariant.ids.every(id => vm.runInContext(`DB.isMistake(${id})`, context)), "error variant must not include an unflagged task");

const htmlProfileHtml = vm.runInContext("Screens.profile()", context);
assert.match(htmlProfileHtml, /Обновление приложения/);
assert.match(htmlProfileHtml, /id="htmlUpdateRow"/);
assert(htmlProfileHtml.indexOf("Обновление приложения") < htmlProfileHtml.indexOf('<div class="sect"><div class="t">Приложение'), "update action should be in settings, before the app-information section");
assert.match(htmlProfileHtml, /Вариант только из ошибок/);
const dictionaryHtml = vm.runInContext(`(() => {
  App.state.params = {dictLine:16, dictGroup:"hard", dictRule:"", q:""};
  return Screens.dict();
})()`, context);
assert.match(dictionaryHtml, /№16/);
assert.match(dictionaryHtml, /Сложные/);
assert.match(dictionaryHtml, /Легко ошибиться/);
assert.match(dictionaryHtml, /Правило/);
const stressDictionaryHtml = vm.runInContext(`(() => {
  App.state.params = {dictLine:4, dictGroup:"all", dictRule:"", q:""};
  return Screens.dict();
})()`, context);
assert.match(stressDictionaryHtml, /Нормативно/);
assert.match(stressDictionaryHtml, /В задании было:/);
assert.match(stressDictionaryHtml, /каталОг/);
assert.match(stressDictionaryHtml, /катАлог/);

vm.runInContext("toast = function () {}", context);
context.fetch = async () => ({
  ok: true,
  status: 200,
  json: async () => ({
    tag_name: "v1.7.0",
    html_url: "https://github.com/Demiyanvp/Repeat_local/releases/tag/v1.7.0",
    assets: [{name: "Repet11.html"}, {name: "Repet11.apk"}]
  })
});
(async () => {
  await vm.runInContext("checkDesktopUpdates()", context);
  const desktopFallback = vm.runInContext("window.desktopUpdateState", context);
  assert.equal(desktopFallback.state, "idle");
  assert.equal(desktopFallback.message, "Автообновление доступно в Windows-приложении.");

  await vm.runInContext("checkHtmlUpdates()", context);
  const htmlStatus = vm.runInContext("window.htmlUpdateState", context);
  assert.equal(htmlStatus.state, "available");
  assert.equal(htmlStatus.version, "1.7.0");
  assert.equal(htmlStatus.hasHtml, true);
  assert.equal(htmlStatus.hasApk, true);
  assert.equal(vm.runInContext('compareUpdateVersions("v1.7.0", "1.6.0")', context), 1);
  assert.match(vm.runInContext("Screens.profile()", context), /Открыть релизы/);

  context.fetch = async () => ({ok: false, status: 404});
  await vm.runInContext("checkHtmlUpdates()", context);
  const missingRelease = vm.runInContext("window.htmlUpdateState", context);
  assert.equal(missingRelease.state, "error");
  assert.match(missingRelease.message, /Релизы ещё не опубликованы/);

  vm.runInContext(`window.Native = {
    deviceInfo: () => "{}",
    openLatestRelease: () => { window.releaseOpened = true; }
  }`, context);
  const androidProfileHtml = vm.runInContext("Screens.profile()", context);
  assert.match(androidProfileHtml, /id="androidUpdateRow"/);
  assert.doesNotMatch(androidProfileHtml, /id="htmlUpdateRow"/);
  vm.runInContext("openAndroidReleasePage()", context);
  assert.equal(vm.runInContext("window.releaseOpened", context), true);
  context.location = {href: "file:///android_asset/www/index.html"};
  vm.runInContext(`window.Native = {deviceInfo: () => "{}"}; openAndroidReleasePage()`, context);
  assert.equal(context.location.href, "https://github.com/Demiyanvp/Repeat_local/releases/latest", "older Android shells should fall back to the existing external-link handler");

  context.desktopBridge = { isDesktop: true };
  const desktopProfileHtml = vm.runInContext("Screens.profile()", context);
  assert.match(desktopProfileHtml, /id="desktopUpdateRow"/);
  assert.doesNotMatch(desktopProfileHtml, /id="htmlUpdateRow"|id="androidUpdateRow"/);
  console.log("PASS: global/selectable stats, timer-off variants, persistent resume, resizable navigation, desktop wheel scrolling, full-width level cards, taskbar icon configuration, normalized stress dictionary, and update actions.");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
