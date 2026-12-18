"""Проверка v6: пропуски, режимы ответа, темы и онбординг."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = ROOT / "build" / "preview.html"
SHOTS = ROOT / "build" / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)
errs, logs = [], []

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 412, "height": 915})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: logs.append(m.text) if m.type == "error" else None)
    pg.goto(PREVIEW.as_uri())
    pg.wait_for_timeout(1500)

    print("заданий:", pg.evaluate("TASKS.length"))
    print("онбординг на старте (первый запуск):", pg.evaluate("App.state.screen"))
    pg.screenshot(path=str(SHOTS / "20_онбординг.png"))

    # Проходим онбординг.
    pg.evaluate("finishOnboard()")
    pg.wait_for_timeout(400)
    print("после онбординга:", pg.evaluate("App.state.screen"), "| onboarded:", pg.evaluate("DB.data.onboarded"))

    # Режим пропусков.
    pg.evaluate("DB.data.settings.answerMode='gaps';DB.save();openTask(915)")
    pg.wait_for_timeout(500)
    print("пропусков на экране:", pg.evaluate("document.querySelectorAll('button.blank').length"))
    print("кнопка Проверить:", pg.locator(".btn[onclick='submitAnswer()']").count() > 0)
    pg.screenshot(path=str(SHOTS / "21_задание_пропуски.png"))

    # Нажимаем на пропуск и выбираем букву.
    pg.click("button.blank >> nth=0")
    pg.wait_for_timeout(400)
    print("шторка выбора буквы:", pg.evaluate("!!document.querySelector('.gap-pick')"))
    pg.screenshot(path=str(SHOTS / "22_выбор_буквы.png"))
    pg.click(".gp >> text=Я")
    pg.wait_for_timeout(300)
    print("буква в пропуске:", pg.evaluate("document.querySelector('button.blank').textContent"))
    print("подсказка:", pg.evaluate("(document.querySelector('#gapHint')||{}).textContent"))
    print("текст кнопок:", pg.evaluate("Array.from(document.querySelectorAll('.content .btn')).map(b=>b.textContent.trim())"))

    # Заполняем правильно ряд 4 (сол..ной, наде..ться = Я/Я) и ряд 5 (А/А).
    pg.evaluate("""
      (function(){
        const t = TASKS.find(x=>x.id===915);
        setGapLetter(t,3,0,'Я'); setGapLetter(t,3,1,'Я');
        setGapLetter(t,4,0,'А'); setGapLetter(t,4,1,'А');
        repaintRows(t); updateGapHint(t);
      })()
    """)
    pg.wait_for_timeout(200)
    pg.screenshot(path=str(SHOTS / "23_пропуски_заполнены.png"))
    pg.click(".btn[onclick='submitAnswer()']")
    pg.wait_for_timeout(500)
    print("результат (ожидаем correct):", pg.evaluate("App.state.params.state"))
    print("ответ:", pg.evaluate("App.state.params.user"))
    pg.screenshot(path=str(SHOTS / "24_разбор_с_буквами.png"), full_page=False)
    pg.screenshot(path=str(SHOTS / "24b_разбор_низ.png"), full_page=True)

    # Ручной ввод номеров.
    pg.evaluate("openTask(916);openSheet('gapnum')")
    pg.wait_for_timeout(300)
    pg.click("#sheet .task-key >> text=1")
    pg.click("#sheet .task-key >> text=4")
    pg.evaluate("submitNums()")
    pg.wait_for_timeout(400)
    print("ручной ввод номеров →", pg.evaluate("App.state.params.state"), pg.evaluate("App.state.params.user"))

    # Режим номеров.
    pg.evaluate("DB.data.settings.answerMode='rows';DB.save();openTask(917)")
    pg.wait_for_timeout(400)
    print("режим rows: пропуски кликабельны?", pg.evaluate("(document.querySelector('button.blank')||{}).tagName"))
    pg.evaluate("tapNum('1');tapNum('3')")
    pg.click(".btn[onclick='submitAnswer()']")
    pg.wait_for_timeout(400)
    print("rows →", pg.evaluate("App.state.params.state"))

    # «О приложении».
    pg.evaluate("goTab('profile');go('about')")
    pg.wait_for_timeout(400)
    pg.screenshot(path=str(SHOTS / "25_о_приложении.png"))

    # Темы: список и главная.
    pg.evaluate("go('themes')")
    pg.wait_for_timeout(300)
    pg.screenshot(path=str(SHOTS / "26_темы.png"))
    for t in ["lista", "sepia", "amoled", "discord"]:
        pg.evaluate("setTheme('%s');goTab('home')" % t)
        pg.wait_for_timeout(350)
        pg.screenshot(path=str(SHOTS / ("27_главная_%s.png" % t)))
    pg.evaluate("setTheme('lista');openTask(920)")
    pg.wait_for_timeout(400)
    pg.screenshot(path=str(SHOTS / "28_задание_листа.png"))
    pg.evaluate("setTheme('light')")

    # Онбординг не должен появляться после перезапуска.
    pg.reload()
    pg.wait_for_timeout(1200)
    print("после перезагрузки экран:", pg.evaluate("App.state.screen"))

    print("errors:", errs)
    print("console:", logs[:5])
    b.close()
