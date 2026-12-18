#!/usr/bin/env python3
"""Конвертирует задания одной линии repet.ai в формат приложения.
Использование: python3 tools/build_line.py 12
Вход:  tasks_raw/lineN/<id>.json
Выход: app/assets/www/tasks_lineN.js  (window.TASKS_LINE_N)
"""
import json, os, sys, re, glob, collections

LINE = int(sys.argv[1])
SRC = f"/home/user/tasks_raw/line{LINE}"
OUTJS = f"/home/user/app/assets/www/tasks_line{LINE}.js"
REPORT = f"/home/user/tasks_raw/report_line{LINE}.txt"

# какие правила теории показывать для навыка (id блоков в THEORY)
SKILL_TO_THEORY_12 = {
    "ORF.76": "spr-2",       # личные окончания глаголов
    "ORF.65": "pritch-nast", # действительные причастия наст. времени
    "ORF.66": "pritch-strad",# страдательные причастия наст. времени
    "ORF.67": "pritch-prosh",# гласная перед -вш-/-л-
    "ORF.68": "gl-pered-nn", # гласная перед НН в причастиях
    "ORF.133": "spr-1",      # О/Ё/Е после шипящих
    "ORF.61": "suff-glag",
    "ORF.64": "suff-glag",
}
SKILL_TO_THEORY = {
    # линия 11 — суффиксы
    "ORF.61": "ev-iv", "ORF.62": "sk-k", "ORF.63": "sk-k", "ORF.64": "ova-eva",
    "ORF.67": "l-vsh", "ORF.133": "shhip", "ORF.138": "narechiya",
    "ORF.317": "ec-ic", "ORF.320": "an-yan", "ORF.76": "okonch",
    "ORF.65": "pricast", "ORF.66": "pricast", "ORF.68": "pricast",
}
DIFF = {"easy": 1, "medium": 2, "hard": 3}
MAP = SKILL_TO_THEORY_12 if LINE == 12 else SKILL_TO_THEORY
problems = []


def clean_md(s):
    s = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"\1", s)
    return s.replace("\\-", "-").replace("\\", "").strip()


def split_top(s, sep=","):
    out, depth, cur = [], 0, ""
    for ch in s:
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth = max(0, depth - 1)
        if ch == sep and depth == 0:
            out.append(cur); cur = ""
        else:
            cur += ch
    out.append(cur)
    return [x.strip() for x in out if x.strip()]


# пропуск: две+ точки, «…», либо одна точка между русскими буквами
GAP = re.compile(r"(\.{2,}|…+|(?<=[а-яёА-ЯЁ])\.(?=[а-яёА-ЯЁ]))", re.I)


def parse_word(w):
    m = GAP.search(w)
    if not m:
        return None
    return (w[:m.start()].strip(), w[m.end():].strip())


def parse_question(q):
    q = (q or "").replace("\r", "")
    head = q.split("\n")[0].strip()
    rows = []
    for line in q.split("\n")[1:]:
        m = re.match(r"\s*(\d)\)\s*(.+)$", line.strip())
        if not m:
            continue
        n, body = int(m.group(1)), m.group(2)
        words = split_top(body)
        parts = [parse_word(w) for w in words]
        if any(p is None for p in parts):
            return head, None
        rows.append({"n": n, "words": words, "parts": parts})
    return head, (rows or None)


LETTER_RE = re.compile(r"«([^»]+)»\s*(?:\([^)]*\))?\s*—\s*(нет буквы|буквы нет|([А-ЯЁ]))")


def parse_solution(sol):
    sol = (sol or "").replace("\r", "")
    blocks, cur = {}, None
    for line in sol.split("\n"):
        m = re.match(r"\s*(\d)\)\s*(.+)$", line.strip())
        if m:
            cur = int(m.group(1)); blocks[cur] = m.group(2)
        elif cur and line.strip():
            low = line.strip()
            if re.match(r"^(Ответ|Источник|Решение|Пояснение|Найдите|Правильный ответ)", low):
                continue
            blocks[cur] += " " + low
    out = {}
    for n, text in blocks.items():
        letters = [("" if m.group(1) in ("нет буквы", "буквы нет") else m.group(2))
                   for m in LETTER_RE.finditer(text)]
        out[n] = {"letters": letters, "text": clean_md(text)}
    return out


tasks, names = [], {}
for p in sorted(glob.glob(f"{SRC}/*.json")):
    t = json.load(open(p, encoding="utf-8"))
    tid = t["id"]
    head, rows = parse_question(t.get("question"))
    if not rows:
        problems.append(f"#{tid}: не разобраны ряды"); continue
    sol = parse_solution(t.get("solution"))
    variants = []
    for a in (t.get("answer") or []):
        if isinstance(a, list):
            a = "".join(str(x) for x in a)
        a = re.sub(r"[^0-9]", "", str(a))
        if a and "".join(sorted(set(a))) not in variants:
            variants.append("".join(sorted(set(a))))
    if not variants:
        problems.append(f"#{tid}: нет ответа"); continue
    answer = variants[0]

    expl, ok_rows = [], []
    for r in rows:
        blk = sol.get(r["n"])
        letters = blk["letters"] if blk else []
        if len(letters) != len(r["words"]):
            problems.append(f"#{tid} ряд {r['n']}: букв {letters}, слов {r['words']}")
            letters = (letters + [""] * len(r["words"]))[: len(r["words"])]
        is_ok = any(str(r["n"]) in v for v in variants)
        if is_ok:
            if len(set(x for x in letters if x)) > 1:
                problems.append(f"#{tid} ряд {r['n']} в ответе, но буквы разные: {letters}")
            ok_rows.append(str(r["n"]))
        expl.append({"n": r["n"], "ok": is_ok, "e": (blk or {}).get("text", ""), "let": letters})
    if not all(v == "".join(sorted(ok_rows)) for v in variants):
        problems.append(f"#{tid}: ответ {variants}, подходящие ряды {''.join(sorted(ok_rows))}")

    # главное правило — самое конкретное (не «окончания»), окончания — как второе
    codes = list(t.get("skill_codes") or [])
    specific = [c for c in codes if c != "ORF.76"]
    generic = [c for c in codes if c == "ORF.76"]
    theory = []
    for c in specific + generic:
        th = MAP.get(c)
        if th and th not in theory:
            theory.append(th)
    if not theory:
        theory = [MAP.get((t.get("skill_codes") or [""])[0], list(MAP.values())[0])]

    tasks.append({
        "id": tid,
        "line": LINE,
        "level": DIFF.get(t.get("difficulty"), 2),
        "source": t.get("source") or "ФИПИ",
        "answer": answer,
        "answers": variants,
        "q": head,
        "rows": [{"n": r["n"], "parts": [list(x) for x in r["parts"]]} for r in rows],
        "expl": expl,
        "theory": theory[:2],
    })
    for sk in (((t.get("labels") or {}).get("taxonomy") or {}).get("skills") or []):
        names.setdefault(tid, []).append(sk.get("label") or sk.get("name"))
for tk in tasks:
    tk["skills"] = names.get(tk["id"], [])[:3]

tasks.sort(key=lambda x: x["id"])
js = (f"/* Все задания линии №{LINE} ЕГЭ с repet.ai — импорт {len(tasks)} шт.\n"
      "   expl[i].let — буквы пропусков (\"\" = буквы нет). */\n"
      f"window.TASKS_LINE_{LINE} = " + json.dumps(tasks, ensure_ascii=False, indent=1) + ";\n")
open(OUTJS, "w", encoding="utf-8").write(js)

rep = [f"линия {LINE}: заданий {len(tasks)}",
       f"сложность: {dict(collections.Counter(t['level'] for t in tasks))}",
       f"проблем: {len(problems)}"] + problems
open(REPORT, "w", encoding="utf-8").write("\n".join(rep))
print("\n".join(rep[:3]))
for x in problems[:12]:
    print("  ", x)
print("файл:", OUTJS, os.path.getsize(OUTJS), "байт")
