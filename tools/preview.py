"""Прогон интерфейса в Chromium: скриншоты экранов + проверка JS-ошибок.
Использование: python3 tools/preview.py [all]
"""
import sys, json, pathlib, os
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
WWW = ROOT / "app/assets/www"
OUT = ROOT / "build" / "screenshots"
OUT.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/opt/playwright/browsers")

SEED = {
    "answers": {
        "915": {"correct": True, "user": "45", "tries": 1, "solvedOnce": True, "dt": 42, "last": 0},
        "843": {"correct": False, "user": "23", "tries": 2, "solvedOnce": False, "dt": 51, "last": 0},
        "860": {"correct": True, "user": "34", "tries": 1, "solvedOnce": True, "dt": 30, "last": 0},
        "877": {"correct": False, "user": "12", "tries": 1, "solvedOnce": False, "dt": 60, "last": 0},
        "894": {"correct": True, "user": "45", "tries": 1, "solvedOnce": True, "dt": 38, "last": 0},
    },
    "favorites": ["915", "890"],
    "settings": {"vibe": True, "shuffle": True},
    "streak": {"days": [], "last": None},
    "sessions": [
        {"ts": 1764900000000, "correct": 3, "total": 7, "mode": "mix"},
        {"ts": 1765000000000, "correct": 5, "total": 7, "mode": "exam"},
    ],
    "done": [],
}

def seed_days():
    import datetime
    today = datetime.date.today()
    days = []
    for i in [0, 1, 2, 4, 5]:
        d = today - datetime.timedelta(days=i)
        days.append(f"{d.year}-{d.month}-{d.day}")
    SEED["streak"] = {"days": sorted(days), "last": days[0]}

def run(which="all"):
    seed_days()
    errors, logs = [], []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(
            viewport={"width": 412, "height": 915},
            device_scale_factor=2,
            is_mobile=True, has_touch=True,
            user_agent="Mozilla/5.0 (Linux; Android 10; FDR-L41) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36",
        )
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.on("console", lambda m: logs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        pg.goto(WWW.as_uri() + "/index.html")
        pg.wait_for_timeout(400)
        SEED["onboarded"] = True
        pg.evaluate("d => { localStorage.setItem('repet11.db.v1', JSON.stringify(d)); }", SEED)
        pg.reload()
        pg.wait_for_timeout(500)

        def shot(name, full=False):
            pg.wait_for_timeout(260)
            pg.screenshot(path=str(OUT / f"{name}.png"), full_page=full)
            print("shot", name)

        shot("01_home")
        # tasks list
        pg.click(".nav-item:nth-child(2)")
        pg.wait_for_timeout(300)
        shot("02_tasks", full=True)
        # open a task
        pg.click(".task-card:nth-child(2) button")
        pg.wait_for_timeout(350)
        pg.evaluate("DB.data.settings.answerMode='rows';DB.save();render(true)")
        pg.wait_for_timeout(200)
        shot("03_task_input")
        # select rows 2,3,5 then submit wrong
        pg.fill("#ansInput", "")
        for n in ["2", "3", "4"]:
            pg.click(f".row-line:nth-child({n})")
        pg.wait_for_timeout(200)
        shot("04_task_selected")
        pg.click(".btn[onclick='submitAnswer()']")
        pg.wait_for_timeout(400)
        shot("05_task_wrong", full=True)
        # correct answer flow: task 915 single
        pg.evaluate("openTask(915)")
        pg.wait_for_timeout(300)
        pg.evaluate("DB.data.settings.answerMode='rows';DB.save();render(true)")
        pg.wait_for_timeout(250)
        pg.fill("#ansInput", "54")
        pg.evaluate("previewInput('54')")
        pg.click(".btn[onclick='submitAnswer()']")
        pg.wait_for_timeout(400)
        shot("06_task_correct", full=True)
        # theory
        pg.evaluate("goTab('theory')")
        pg.wait_for_timeout(300)
        pg.evaluate("toggleAcc('ova-eva')")
        pg.wait_for_timeout(250)
        shot("07_theory", full=False)
        # stats
        pg.evaluate("goTab('stats')")
        pg.wait_for_timeout(350)
        shot("08_stats", full=True)
        # profile
        pg.evaluate("goTab('profile')")
        pg.wait_for_timeout(300)
        shot("09_profile", full=True)
        # exam session + sheet
        pg.evaluate("startTrain('exam')")
        pg.wait_for_timeout(300)
        pg.evaluate("openSheet('sheet')")
        pg.wait_for_timeout(350)
        shot("10_exam_sheet")
        pg.evaluate("closeSheet()")
        # result screen
        pg.evaluate("Session.results[Session.ids[0]]=true;Session.results[Session.ids[1]]=true;Session.results[Session.ids[2]]=false;finishSession()")
        pg.wait_for_timeout(400)
        shot("11_result")
        # empty state: fresh storage on tasks
        pg.evaluate("localStorage.removeItem('repet11.db.v1');DB.load();goTab('tasks');setFilter('fav')")
        pg.wait_for_timeout(300)
        shot("12_empty")

        # ---- v3 screens ----
        pg.evaluate("localStorage.removeItem('repet11.db.v1');DB.load();boot()")
        pg.wait_for_timeout(400)
        shot("13_onboard")
        pg.evaluate("onboardNext(1)"); pg.wait_for_timeout(300); shot("14_onboard2")
        pg.evaluate("finishOnboard()"); pg.wait_for_timeout(300)
        shot("15_home_v3")
        pg.evaluate("startCards()"); pg.wait_for_timeout(350); shot("16_cards_front")
        pg.evaluate("flipCard()"); pg.wait_for_timeout(500); shot("17_cards_back")
        pg.evaluate("startVariant()"); pg.wait_for_timeout(300)
        shot("18_variant_task")
        pg.evaluate("Session.results[Session.ids[0]]=true;Session.results[Session.ids[1]]=true;Session.results[Session.ids[2]]=true;Session.results[Session.ids[3]]=true;Session.results[Session.ids[4]]=true;Session.results[Session.ids[5]]=true;Session.results[Session.ids[6]]=true;Session.results[Session.ids[7]]=true;Session.results[Session.ids[8]]=true;Session.results[Session.ids[9]]=true;Session.results[Session.ids[10]]=true;finishSession()")
        pg.wait_for_timeout(400); shot("19_variant_result")
        pg.evaluate("go('achievements')"); pg.wait_for_timeout(350); shot("20_achievements")

        # ---- v4: dark theme, dict, bookmarks, splash, font ----
        pg.evaluate("DB.data.onboarded=true;DB.data.settings.theme='dark';DB.save();applyTheme();goTab('home')")
        pg.wait_for_timeout(400); shot("21_home_dark")
        pg.evaluate("openTask(915)"); pg.wait_for_timeout(350); shot("22_task_dark")
        pg.evaluate("goTab('tasks')"); pg.wait_for_timeout(300); shot("23_tasks_dark")
        pg.evaluate("go('dict')"); pg.wait_for_timeout(350); shot("24_dict")
        pg.evaluate("App.state.params={q:'ив'};render(true)"); pg.wait_for_timeout(300); shot("25_dict_search")
        pg.evaluate("DB.data.settings.theme='light';DB.save();applyTheme();goTab('theory');toggleBookmark('ova-eva')")
        pg.wait_for_timeout(400); shot("26_theory_bm")
        pg.evaluate("DB.data.settings.font='l';DB.save();applyFont();openTask(936)"), pg.wait_for_timeout(200)
        pg.evaluate("openTask(915)"); pg.wait_for_timeout(350); shot("27_font_large")
        pg.evaluate("DB.data.settings.font='s';DB.save();applyFont()")
        pg.reload(); pg.wait_for_timeout(300); shot("28_splash")
        pg.wait_for_timeout(900)
        pg.evaluate("goTab('profile')"); pg.wait_for_timeout(300); shot("29_profile_settings", full=True)

        # ---- v5: темы + новые задания ----
        pg.evaluate("DB.data.onboarded=true;DB.save();goTab('home');applyTheme()")
        pg.wait_for_timeout(200)
        print("tasks total:", pg.evaluate("TASKS.length"))
        pg.evaluate("go('themes')"); pg.wait_for_timeout(350); shot("40_themes", full=True)
        for t in ["amoled","discord","lista","paper","sepia"]:
            pg.evaluate(f"setTheme('{t}');goTab('home')"); pg.wait_for_timeout(350)
            shot(f"41_home_{t}")
        pg.evaluate("setTheme('sepia');openTask(1002)"); pg.wait_for_timeout(350); shot("42_task_sepia")
        pg.evaluate("setTheme('discord');openTask(1030)"); pg.wait_for_timeout(350); shot("43_task_discord")
        pg.evaluate("setTheme('amoled');goTab('tasks')"); pg.wait_for_timeout(350); shot("44_tasks_amoled")
        pg.evaluate("setTheme('lista');goTab('stats')"); pg.wait_for_timeout(350); shot("45_stats_lista")
        pg.evaluate("setTheme('light')")

        pg.evaluate("setTheme('sepia');openTask(1002)"); pg.wait_for_timeout(300); shot("42_task_sepia")
        pg.evaluate("setTheme('sepia');goTab('theory')"); pg.wait_for_timeout(300); shot("46_theory_sepia")
        pg.evaluate("setTheme('paper');goTab('tasks')"); pg.wait_for_timeout(300); shot("47_tasks_paper")
        pg.evaluate("setTheme('light')")
        # layout checks
        metrics = pg.evaluate("""() => ({
            w: document.documentElement.scrollWidth,
            vw: window.innerWidth,
            overflow: document.documentElement.scrollWidth > window.innerWidth
        })""")
        b.close()
    print(json.dumps({"errors": errors, "console": logs[:20], "metrics": metrics}, ensure_ascii=False, indent=1))
    return errors, metrics

if __name__ == "__main__":
    run(sys.argv[1] if len(sys.argv) > 1 else "all")
