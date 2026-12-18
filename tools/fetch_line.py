#!/usr/bin/env python3
"""Скачивает тела заданий линии N с repet.ai (ID берутся из tools/ids_by_line.py).
Выход: tasks_raw/lineN/<id>.json
"""
import sys, os, json, re, time, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36"}
LINE = int(sys.argv[1])
OUT = f"/home/user/tasks_raw/line{LINE}"
os.makedirs(OUT, exist_ok=True)
ids = json.load(open(f"/home/user/tasks_raw/ids_line{LINE}.json", encoding="utf-8"))


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40).read().decode("utf-8")


ok = 0
for i, tid in enumerate(ids, 1):
    f = f"{OUT}/{tid}.json"
    if os.path.exists(f) and os.path.getsize(f) > 500:
        ok += 1
        continue
    for attempt in range(3):
        try:
            html = get(f"https://repet.ai/tests/ege/russian/{tid}")
            m = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html, re.S)
            if not m:
                raise ValueError("нет __NEXT_DATA__")
            task = json.loads(m.group(1))["props"]["pageProps"].get("task")
            if not task:
                raise ValueError("нет task")
            if task.get("line") != LINE:
                raise ValueError(f"линия {task.get('line')} != {LINE}")
            json.dump(task, open(f, "w", encoding="utf-8"), ensure_ascii=False)
            ok += 1
            break
        except Exception as e:
            print(f"{i}/{len(ids)} id={tid}: {e}", flush=True)
            time.sleep(2)
    time.sleep(0.2)
print(f"линия {LINE}: скачано {ok} из {len(ids)}")
