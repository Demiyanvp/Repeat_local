#!/usr/bin/env python3
"""Собирает ID всех заданий для линий из аргументов, листая API repet.ai.
Кэш: tasks_raw/ids_all.json (все страницы). Выход: tasks_raw/ids_lineN.json
"""
import sys, os, json, time, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (Linux; Android 10) Chrome/120 Mobile Safari/537.36"}
BASE = "https://repet.ai/api/tasks?examType=ege&subject=russian&pageSize=50&page=%d"
CACHE = "/home/user/tasks_raw/ids_all.json"
os.makedirs("/home/user/tasks_raw", exist_ok=True)

if os.path.exists(CACHE):
    all_tasks = json.load(open(CACHE, encoding="utf-8"))
else:
    all_tasks, page, pages = [], 1, 1
    while page <= pages:
        for attempt in range(3):
            try:
                d = json.load(urllib.request.urlopen(urllib.request.Request(BASE % page, headers=UA), timeout=40))
                break
            except Exception as e:
                print("retry", page, e, flush=True); time.sleep(2)
        else:
            print("пропущена страница", page, flush=True); page += 1; continue
        pages = d.get("totalPages") or 1
        all_tasks += d.get("tasks", [])
        print(f"стр. {page}/{pages}: всего {len(all_tasks)}", flush=True)
        page += 1
        time.sleep(0.25)
    json.dump(all_tasks, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False)

for ln in [int(x) for x in sys.argv[1:]] or [11, 12]:
    ids = [t["id"] for t in all_tasks if t.get("line") == ln]
    json.dump(ids, open(f"/home/user/tasks_raw/ids_line{ln}.json", "w"), ensure_ascii=False)
    print(f"линия {ln}: {len(ids)} заданий")
