#!/usr/bin/env python3
"""Находит ID всех заданий линии 11 (фильтр line в API не работает — листаем весь каталог
и отбираем client-side) → /tmp/repet_ids.json
"""
import re, json, time, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36"}
BASE = "https://repet.ai/api/tasks?examType=ege&subject=russian&pageSize=200&page=%d"


def get(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30))


found, page, pages = [], 1, 1
while page <= pages:
    try:
        d = get(BASE % page)
    except Exception as e:
        print("retry", page, e, flush=True)
        time.sleep(2)
        continue
    pages = d.get("totalPages") or 1
    for t in d.get("tasks", []):
        if t.get("line") == 11:
            found.append(t)
    print("page %d/%d → линия 11: %d" % (page, pages, len(found)), flush=True)
    page += 1
    time.sleep(0.3)

json.dump(found, open("/tmp/repet_ids.json", "w", encoding="utf-8"), ensure_ascii=False)
print("ИТОГО заданий линии 11:", len(found))
