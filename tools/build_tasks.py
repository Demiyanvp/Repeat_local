#!/usr/bin/env python3
"""Конвертирует задания repet.ai (87 шт., линия 11) в формат приложения.
Вход: /tmp/repet_ids.json + /tmp/repet_raw/*.json
Выход: /home/user/app/assets/www/tasks_ege11.js (window.TASKS_REPET)
     + /tmp/tasks_report.txt (статистика и подозрительные строки)
"""
import json, os, re, collections

RAW = "/tmp/repet_raw"
OUTJS = "/home/user/app/assets/www/tasks_ege11.js"
REPORT = "/tmp/tasks_report.txt"

SKILL_TO_THEORY = {
    "ORF.61": "ev-iv", "ORF.62": "sk-k", "ORF.63": "sk-k", "ORF.64": "ova-eva",
    "ORF.67": "l-vsh", "ORF.133": "shhip", "ORF.138": "narechiya",
    "ORF.317": "ec-ic", "ORF.320": "an-yan", "ORF.76": "okonch",
    "ORF.65": "pricast", "ORF.66": "pricast", "ORF.68": "pricast",
}
DIFF = {"easy": 1, "medium": 2, "hard": 3}

ids = [t["id"] for t in json.load(open("/tmp/repet_ids.json", encoding="utf-8"))]
report = []
problems = []


def clean_md(s):
    """markdown → текст: [подпись](url) → подпись, убрать экранирование."""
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
            out.append(cur)
            cur = ""
        else:
            cur += ch
    out.append(cur)
    return [x.strip() for x in out if x.strip()]


GAP = re.compile(r"(\.{2,}|…+|(?<=[а-яёА-ЯЁ])\.(?=[а-яёА-ЯЁ]))", re.I)


def parse_word(w):
    """'магни..вый' → ('магни','вый'); 'бедняц..кий' → ('бедняц','кий')"""
    m = GAP.search(w)
    if not m:
        return None
    return (w[: m.start()].strip(), w[m.end():].strip())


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


def parse_solution(sol, rows):
    """Возвращает для каждого ряда: список букв ('' = буквы нет) и текст разбора."""
    sol = (sol or "").replace("\r", "")
    blocks, cur = {}, None
    for line in sol.split("\n"):
        m = re.match(r"\s*(\d)\)\s*(.+)$", line.strip())
        if m:
            cur = int(m.group(1))
            blocks[cur] = m.group(2)
        elif cur and line.strip():
            low = line.strip()
            if re.match(r"^(Ответ|Источник|Решение|Пояснение|Найдите|Правильный ответ)", low):
                continue
            blocks[cur] += " " + low
    out = {}
    for n, text in blocks.items():
        letters = []
        for m in LETTER_RE.finditer(text):
            letters.append("" if m.group(1) in ("нет буквы", "буквы нет") else m.group(2))
        out[n] = {"letters": letters, "text": clean_md(text)}
    return out


tasks = []
for tid in ids:
    p = os.path.join(RAW, "%d.json" % tid)
    if not os.path.exists(p):
        problems.append("нет файла %d" % tid)
        continue
    t = json.load(open(p, encoding="utf-8"))
    head, rows = parse_question(t.get("question"))
    if not rows:
        problems.append("#%d: не разобраны ряды" % tid)
        continue
    sol = parse_solution(t.get("solution"), rows)
    ans = t.get("answer") or []
    variants = []
    for a in ans:
        if isinstance(a, list):
            a = "".join(str(x) for x in a)
        a = re.sub(r"[^0-9]", "", str(a))
        if a and a not in variants:
            variants.append("".join(sorted(set(a))))
    answer = variants[0] if variants else ""
    if not answer:
        problems.append("#%d: нет ответа" % tid)
        continue

    expl, ok_rows = [], []
    for r in rows:
        blk = sol.get(r["n"])
        words = r["words"]
        letters = blk["letters"] if blk else []
        if len(letters) != len(words):
            problems.append("#%d ряд %d: букв %s, слов %s" % (tid, r["n"], letters, words))
            letters = (letters + [""] * len(words))[: len(words)]
        is_ok = any(str(r["n"]) in v for v in variants)
        if is_ok:
            if len(set(x for x in letters if x != "-")) > 1:
                problems.append("#%d ряд %d в ответе, но буквы разные: %s" % (tid, r["n"], letters))
            ok_rows.append(str(r["n"]))
        expl.append({"n": r["n"], "ok": is_ok, "e": (blk or {}).get("text", ""), "let": letters})

    if not all(v == "".join(sorted(ok_rows)) for v in variants):
        problems.append("#%d: ответ %s, подходящие ряды %s" % (tid, variants, "".join(ok_rows)))

    skills = [s for s in (t.get("skill_codes") or []) if s in SKILL_TO_THEORY]
    theory = []
    for s in skills:
        th = SKILL_TO_THEORY[s]
        if th not in theory:
            theory.append(th)
    if not theory:
        theory = ["ova-eva"]

    tasks.append({
        "id": t["id"],
        "level": DIFF.get(t.get("difficulty"), 2),
        "source": t.get("source") or "ФИПИ",
        "answer": answer,
        "answers": variants,
        "q": head,
        "rows": [{"n": r["n"], "parts": [list(p) for p in r["parts"]]} for r in rows],
        "expl": expl,
        "theory": theory[:2],
    })

# доп. микротемы (названия навыков) — для отображения в карточке задания
names = {}
for tid in ids:
    p = os.path.join(RAW, "%d.json" % tid)
    if not os.path.exists(p):
        continue
    t = json.load(open(p, encoding="utf-8"))
    for sk in (((t.get("labels") or {}).get("taxonomy") or {}).get("skills") or []):
        names.setdefault(t["id"], []).append(sk.get("label") or sk.get("name"))
for tk in tasks:
    tk["skills"] = names.get(tk["id"], [])[:3]

js = (
    "/* ============================================================\n"
    "   Все задания №11 ЕГЭ с repet.ai — импорт %d шт.\n"
    "   Формат: ряды разбиты на части [до пропуска, после],\n"
    "   expl[i].let — буквы пропусков (\"\" = буквы нет).\n"
    "   ============================================================ */\n"
    "window.TASKS_REPET = " % len(tasks)
)
js += json.dumps(tasks, ensure_ascii=False, indent=1)
js += ";\n\n/* заменяем встроенный банк импортированным */\nif (window.TASKS_REPET && window.TASKS_REPET.length) window.TASKS = window.TASKS_REPET.slice();\n"
os.makedirs(os.path.dirname(OUTJS), exist_ok=True)
open(OUTJS, "w", encoding="utf-8").write(js)

lines = ["заданий: %d" % len(tasks)]
lines.append("сложность: %s" % dict(collections.Counter(t["level"] for t in tasks)))
lines.append("теория: %s" % dict(collections.Counter(tuple(t["theory"]) for t in tasks).most_common(8)))
lines.append("проблем: %d" % len(problems))
lines += problems
open(REPORT, "w", encoding="utf-8").write("\n".join(lines))
print("\n".join(lines[:4]))
print("проблемы:", len(problems))
for p in problems[:15]:
    print("  ", p)
print("файл:", OUTJS, os.path.getsize(OUTJS), "байт")
