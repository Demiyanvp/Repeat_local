"""Проверка линий: переключение №11 ↔ №12, решение заданий, теория, прогресс по линиям."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = ROOT / "build" / "preview.html"
SHOTS = ROOT / "build" / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 412, "height": 915})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(PREVIEW.as_uri())
    pg.wait_for_timeout(1500)
    pg.evaluate("DB.data.onboarded=true;DB.save();render(true)")
    pg.wait_for_timeout(300)

    print("готовые линии:", pg.evaluate("window.readyLines()"))
    for ln in (11, 12):
        print(f"  линия {ln}: "
              f"{pg.evaluate(f'window.LINE_BANKS[{ln}].length')} заданий, "
              f"{pg.evaluate(f'(window.LINE_THEORY[{ln}]||[]).length')} правил")

    # ---- переключение на 12 ----
    pg.evaluate("switchLine(12)")
    pg.wait_for_timeout(600)
    print("после switchLine(12): линия", pg.evaluate("window.META.taskNo"),
          "| заданий", pg.evaluate("TASKS.length"),
          "| тема", pg.evaluate("window.META.topic"),
          "| экран", pg.evaluate("App.state.screen"))

    # ---- решаем задание линии 12 правильно (буквы из expl) ----
    res = pg.evaluate("""
      (function(){
        const t = TASKS[0];
        openTask(t.id);
        return {id: t.id, answer: t.answer, rows: t.rows.length};
      })()
    """)
    pg.wait_for_timeout(400)
    print("задание линии 12:", res)
    solved = pg.evaluate("""
      (function(){
        const t = TASKS[0];
        // ставим правильные буквы во все пропуски подходящих рядов
        t.expl.forEach(function (ex, ri) {
          ex.let.forEach(function (letter, gi) { setGapLetter(t, ri, gi, letter || '-'); });
        });
        repaintRows(t); updateGapHint(t);
        return DB.data.gaps[t.id] ? Object.keys(DB.data.gaps[t.id]).length : 0;
      })()
    """)
    print("заполнено рядов:", solved)
    pg.evaluate("submitAnswer()")
    pg.wait_for_timeout(500)
    print("результат решения (ожидаем correct):", pg.evaluate("App.state.params.state"),
          "| ответ:", pg.evaluate("App.state.params.user"))
    pg.screenshot(path=str(SHOTS / "N5_результат_12.png"))

    # ---- прогресс по линии 12 ----
    pg.evaluate("goTab('stats')")
    pg.wait_for_timeout(400)
    print("аналитика линии 12:", pg.evaluate("JSON.stringify(DB.summary())"))

    # ---- теория линии 12 ----
    pg.evaluate("goTab('theory');selectTheoryLine(12)")
    pg.wait_for_timeout(400)
    print("заголовок теории:", pg.evaluate("document.querySelector('.tb-sub').textContent"))
    print("правил на экране:", pg.evaluate("document.querySelectorAll('.acc').length"))
    pg.screenshot(path=str(SHOTS / "N6_теория_12.png"))

    # ---- переключение обратно на 11: прогресс 11 не тронут ----
    pg.evaluate("goTab('home');switchLine(11)")
    pg.wait_for_timeout(600)
    print("вернулись на линию:", pg.evaluate("window.META.taskNo"), "| заданий:", pg.evaluate("TASKS.length"))
    print("прогресс линии 11:", pg.evaluate("JSON.stringify(DB.summary())"))
    print("прогресс линии 12 сохранён:", pg.evaluate("(function(){let c=0;(window.LINE_BANKS[12]||[]).forEach(t=>{const a=DB.ans(t.id);if(a&&a.correct)c++});return c})()"))

    # ---- линия в localStorage переживает перезапуск ----
    pg.evaluate("switchLine(12)")
    pg.wait_for_timeout(400)
    pg.reload()
    pg.wait_for_timeout(1500)
    print("после перезагрузки линия:", pg.evaluate("window.META.taskNo"),
          "| экран:", pg.evaluate("App.state.screen"),
          "| онбординг:", pg.evaluate("DB.data.onboarded"))

    # ---- шторка линий ----
    pg.evaluate("openSheet('lines')")
    pg.wait_for_timeout(400)
    print("шторка линий: строк", pg.evaluate("document.querySelectorAll('.line-row').length"),
          "| активная:", pg.evaluate("(document.querySelector('.line-row.on .lr-t')||{}).textContent"))
    pg.screenshot(path=str(SHOTS / "N7_шторка_линий.png"))
    pg.evaluate("closeSheet()")

    print("errors:", errs)
    b.close()
