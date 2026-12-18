#!/usr/bin/env python3
"""Выкачивает все задания №11 с repet.ai (текст, ответ, разбор) — с возобновлением.
Запуск: python3 tools/crawl_repet.py [лимит]
Сохраняет по одному JSON на задание в /tmp/repet_raw/ (вне рабочего пространства).
"""
import re, json, os, sys, time, urllib.request

OUT = "/tmp/repet_raw"
UA = {"User-Agent": "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36"}
LIMIT = int(sys.argv[1]) if len(sys.argv) > 1 else 200
os.makedirs(OUT, exist_ok=True)


def get(url):
    req = urllib.request.Request(url, headers=UA)
    return urllib.request.urlopen(req, timeout=25).read().decode("utf-8")


def next_data(html):
    m = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html, re.S)
    return json.loads(m.group(1))


def main():
    tid = 915
    n = 0
    seen = set()
    while tid and tid not in seen and n < LIMIT:
        seen.add(tid)
        path = os.path.join(OUT, "%d.json" % tid)
        if os.path.exists(path):
            data = json.load(open(path, encoding="utf-8"))
            tid = data.get("_next")
            n += 1
            continue
        try:
            pp = next_data(get("https://repet.ai/tests/ege/russian/%d" % tid))["props"]["pageProps"]
        except Exception as e:
            print("FAIL", tid, e, flush=True)
            time.sleep(2)
            if str(e).startswith("HTTP Error 404"):
                tid = None
            continue
        t = pp["task"]
        rec = {
            "id": t["id"], "question": t.get("question"), "answer": t.get("answer"),
            "solution": t.get("solution"), "difficulty": t.get("difficulty"),
            "source": t.get("source"), "theme": t.get("theme"),
            "labels": t.get("labels"), "_next": pp.get("nextTaskId"),
        }
        json.dump(rec, open(path, "w", encoding="utf-8"), ensure_ascii=False)
        print(n, t["id"], t.get("difficulty"), flush=True)
        tid = pp.get("nextTaskId")
        n += 1
        time.sleep(0.2)
    files = [f for f in os.listdir(OUT) if f.endswith(".json")]
    print("DONE, saved:", len(files), flush=True)


if __name__ == "__main__":
    main()
