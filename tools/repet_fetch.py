#!/usr/bin/env python3
"""Скачивает данные всех заданий линии 11 (ответ + разбор) по списку /tmp/repet_ids.json.
Кэш: /tmp/repet_raw/<id>.json
"""
import json, os, re, time, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36"}
OUT = "/tmp/repet_raw"
os.makedirs(OUT, exist_ok=True)
ids = [t["id"] for t in json.load(open("/tmp/repet_ids.json", encoding="utf-8"))]
todo = [i for i in ids if not os.path.exists(os.path.join(OUT, "%d.json" % i))]
print("уже есть:", len(ids) - len(todo), "| скачать:", len(todo), flush=True)

ok = 0
for tid in todo:
    path = os.path.join(OUT, "%d.json" % tid)
    for attempt in range(3):
        try:
            h = urllib.request.urlopen(
                urllib.request.Request("https://repet.ai/tests/ege/russian/%d" % tid, headers=UA), timeout=30
            ).read().decode("utf-8")
            d = json.loads(re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', h, re.S).group(1))
            t = d["props"]["pageProps"]["task"]
            json.dump(t, open(path, "w", encoding="utf-8"), ensure_ascii=False)
            ok += 1
            break
        except Exception as e:
            print("retry", tid, e, flush=True)
            time.sleep(2)
    if ok % 10 == 0:
        print("…", ok, flush=True)
    time.sleep(0.15)
print("готово:", ok, "| файлов:", len([f for f in os.listdir(OUT) if f.endswith(".json")]))
