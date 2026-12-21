#!/usr/bin/env python3
"""Convert the public RepetAI EGE JSONL export into the app's task-bank format.

Usage:
  python3 tools/import_repetai_ege.py /path/to/repetai_ege_4_9-15.jsonl.txt

Only lines 4, 9, 10, 13, 14 and 15 are appended. Line 16 is imported separately
by tools/import_repetai_ege_16.py. Lines 11 and 12 are already present in
tasks_ege11.js and tasks_line12.js; they are validated in the bank checker
instead of being duplicated here. Empty line-13 placeholders and repeated
question statements are omitted.
"""
from __future__ import annotations

import argparse
import html
from html.parser import HTMLParser
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "app" / "assets" / "www" / "tasks_imported_fipi.js"
IMPORT_LINES = (4, 9, 10, 13, 14, 15)
ALL_SOURCE_COUNTS = {4: 91, 9: 70, 10: 94, 11: 87, 12: 85, 13: 82, 14: 72, 15: 102}
SOURCE_COMMIT = "10885a0"
SOURCE_REPO_URL = "https://github.com/Demiyanvp/Repeat_local/blob/10885a0/repetai_ege_4_9-15.jsonl.txt"

DIV_TOKEN = re.compile(r"</?div\b[^>]*>", re.IGNORECASE | re.DOTALL)
DIV_CLASS = re.compile(r"\bclass\s*=\s*([\"'])(.*?)\1", re.IGNORECASE | re.DOTALL)
KNOWN_TAGS = {"a", "b", "br", "div", "em", "i", "li", "p", "span", "strong", "sub", "sup", "ul", "ru"}

# Source theory links are retained as readable labels in the explanation. Where
# the local theory has a matching topic, link its key so the app can show that
# rule too. Unknown source topics remain fully explained in the imported text.
THEORY_RULES: dict[int, dict[str, str]] = {
    4: {"*": "l4-stress"},
    9: {
        "gar-gor": "l9-gar-gor", "mak-mok": "l9-mak-mok", "tvar-tvor": "l9-tvar-tvor",
        "rast-ros": "l9-rast-ros", "ravn-rovn": "l9-ravn-rovn", "plav": "l9-plav",
        "klan-klon": "l9-klan-klon", "zar-zor": "l9-zar-zor", "skak-skoch": "l9-ska-sko",
    },
    10: {
        "pristavki-na-z-s": "l10-zs", "pristavki-pre-i-pri": "l10-pre-pri",
        "y-i-posle-pristavok": "l10-iy", "razdelitelnye-tverdyy-i-myagkiy-znaki#tverdyy": "l10-hard",
    },
    13: {
        "ne-s-imenami-i-narechiyami": "l13-ne-noun-adj",
        "ne-s-glagolami-i-deeprichastiyami": "l13-ne-verb",
        "ne-s-prichastiyami": "l13-ne-part",
        "ne-i-ni-v-mestoimeniyakh-i-narechiyakh": "l13-ne-pronoun",
        "proizvodnye-predlogi": "l13-ne-derivative", "chastitsy-ne-i-ni": "l13-ni",
    },
    14: {
        "narechiya-slitno-i-razdelno": "l14-adverbs",
        "defis-v-narechiyakh-i-mestoimeniyakh": "l14-hyphen",
        "proizvodnye-predlogi": "l14-prepositions", "pol-i-polu": "l14-pol",
        "soyuzy-tozhe-takzhe-chtoby-zato#pary": "l14-pronoun",
        "soyuzy-tozhe-takzhe-chtoby-zato#tak-zhe": "l14-pronoun",
        "soyuzy-tozhe-takzhe-chtoby-zato#to-zhe": "l14-pronoun",
        "soyuzy-tozhe-takzhe-chtoby-zato#pravilo": "l14-conjunctions",
        "soyuzy-tozhe-takzhe-chtoby-zato#chto-by": "l14-conjunctions",
        "soyuzy-tozhe-takzhe-chtoby-zato#chto-by-bez-ni": "l14-conjunctions",
    },
    15: {
        "n-i-nn-v-narechiyakh": "l15-adverb",
        "n-i-nn-v-otymennykh-prilagatelnykh#an-yan-in": "l15-adj-n",
        "n-i-nn-v-otymennykh-prilagatelnykh#steklyannyy": "l15-adj-n",
        "n-i-nn-v-otymennykh-prilagatelnykh": "l15-nn-adj",
        "n-i-nn-v-kratkikh-formakh": "l15-short",
        "n-i-nn-v-prichastiyakh-i-otglagolnykh-prilagatelnykh#net-priznakov": "l15-n-participle",
        "n-i-nn-v-prichastiyakh-i-otglagolnykh-prilagatelnykh": "l15-participle",
        "n-i-nn-v-sushchestvitelnykh": "l15-noun",
    },
    16: {
        "zapyataya-v-slozhnosochinennom-predlozhenii#obshchiy-chlen": "l16-ssp-common",
        "zapyataya-v-slozhnosochinennom-predlozhenii#bez-zapyatoy": "l16-ssp-common",
        "zapyataya-v-slozhnosochinennom-predlozhenii#obshchiy-chlen-i-povtor": "l16-ssp-common",
        "zapyataya-v-slozhnosochinennom-predlozhenii#chlen-odnoy-chasti": "l16-ssp-common",
        "zapyataya-v-slozhnosochinennom-predlozhenii#pravilo": "l16-ssp",
        "zapyataya-v-slozhnosochinennom-predlozhenii#protivitelnye": "l16-ssp",
        "zapyataya-v-slozhnosochinennom-predlozhenii#zapyataya-pered-soyuzom": "l16-ssp",
        "zapyataya-v-slozhnosochinennom-predlozhenii#povtoryayushchiysya-soyuz": "l16-ssp",
        "zapyataya-v-slozhnosochinennom-predlozhenii#neskolko-chastey": "l16-ssp",
        "zapyataya-v-slozhnosochinennom-predlozhenii": "l16-ssp",
        "odnorodnye-i-neodnorodnye-opredeleniya": "l16-definitions",
        "zapyataya-pri-odnorodnykh-chlenakh#da": "l16-da",
        "zapyataya-pri-odnorodnykh-chlenakh#da-proverka": "l16-da",
        "zapyataya-pri-odnorodnykh-chlenakh#neskolko-i": "l16-and",
        "zapyataya-pri-odnorodnykh-chlenakh": "l16-homogeneous",
        "povtoryayushchiesya-i-dvoynye-soyuzy#dvoynye": "l16-double",
        "povtoryayushchiesya-i-dvoynye-soyuzy#dvoynye-zapyataya": "l16-double",
        "povtoryayushchiesya-i-dvoynye-soyuzy": "l16-repeated",
        "zapyataya-pered-i": "l16-and",
        "vidy-slozhnykh-predlozheniy#tozhe-takzhe": "l16-ssp",
    },
}


def div_class_names(tag: str) -> set[str]:
    match = DIV_CLASS.search(tag)
    return set(match.group(2).split()) if match else set()


def div_blocks(fragment: str, class_name: str) -> list[str]:
    """Return balanced <div> subtrees whose class list contains class_name."""
    blocks: list[str] = []
    for opening in DIV_TOKEN.finditer(fragment):
        token = opening.group(0)
        if token.startswith("</") or class_name not in div_class_names(token):
            continue
        depth = 0
        end = None
        for part in DIV_TOKEN.finditer(fragment, opening.start()):
            if part.group(0).startswith("</"):
                depth -= 1
            else:
                depth += 1
            if depth == 0:
                end = part.end()
                break
        if end is None:
            raise ValueError(f"Unbalanced solution HTML while reading .{class_name}")
        blocks.append(fragment[opening.start():end])
    return blocks


class PlainText(HTMLParser):
    """Extract readable text, treating inline markup as word boundaries."""

    separators = {"a", "b", "br", "div", "em", "i", "li", "p", "span", "strong"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in self.separators:
            self.parts.append(" ")

    def handle_endtag(self, tag: str) -> None:
        if tag in self.separators:
            self.parts.append(" ")

    def handle_data(self, data: str) -> None:
        self.parts.append(data)


def clean_solution_text(text: str) -> str:
    text = html.unescape(text)
    # Markdown links in the HTML export contain a useful rule label and a URL;
    # retain the label, while each imported task keeps its original task URL.
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = re.sub(r"\*\*(.*?)\*\*", r"\1", text, flags=re.DOTALL)
    text = re.sub(r"\{([^{}]*)\}", r"\1", text)
    text = text.replace("¬", "")
    text = re.sub(r"[|^<>]", "", text)
    return re.sub(r"\s+", " ", text).strip()


def html_to_text(fragment: str) -> str:
    # The source uses angle-bracket annotations such as <г{о}р> inside <ru>.
    # They are not HTML elements: unwrap unknown tags but keep their contents.
    def unwrap_unknown_tag(match: re.Match[str]) -> str:
        tag = match.group(1)
        name = tag.lstrip("/").split(None, 1)[0].rstrip("/").lower()
        return match.group(0) if name in KNOWN_TAGS else tag

    fragment = re.sub(r"<(/?[^<>]+)>", unwrap_unknown_tag, fragment)
    parser = PlainText()
    parser.feed(fragment)
    return clean_solution_text("".join(parser.parts))


def html_paragraphs(fragment: str) -> list[str]:
    raw = re.findall(r"<p\b[^>]*>(.*?)</p\s*>", fragment, flags=re.IGNORECASE | re.DOTALL)
    return [value for value in (html_to_text(paragraph) for paragraph in raw) if value]


def source_rule_key(line: int, href: str) -> str | None:
    href = href.split(")", 1)[0].strip()
    path = href.split("#", 1)[0].rstrip("/").rsplit("/", 1)[-1]
    anchor = href.split("#", 1)[1] if "#" in href else ""
    mapping = THEORY_RULES.get(line, {})
    if line == 4:
        return mapping.get("*")
    return mapping.get(f"{path}#{anchor}") or mapping.get(path) or mapping.get(anchor)


def source_rule_keys(line: int, fragment: str) -> list[str]:
    hrefs = re.findall(r"\]\(([^)]+)\)", fragment)
    keys: list[str] = []
    for href in hrefs:
        key = source_rule_key(line, href)
        if key and key not in keys:
            keys.append(key)
    return keys


def normalized_question(question: str, line: int) -> str:
    text = unicodedata.normalize("NFC", question)
    if line != 4:
        text = text.casefold()
    # Keep combining accents and all letters/digits. For line 4, case is
    # significant because uppercase letters mark the stressed vowel.
    return "".join(
        char for char in text
        if char.isalnum() or unicodedata.category(char).startswith("M")
    )


def answer_signature(record: dict[str, Any]) -> set[str]:
    return {"".join(sorted(str(value))) for value in record.get("answer", []) if str(value)}


def reused_line_metadata(records: list[dict[str, Any]]) -> dict[str, dict[str, dict[str, str]]]:
    """Store compact answer and row-text fingerprints for existing lines 11/12."""
    result: dict[str, dict[str, dict[str, str]]] = {}
    for line, expected in ((11, 87), (12, 85)):
        line_records = [record for record in records if int(record["number"]) == line]
        if len(line_records) != expected:
            raise ValueError(f"Unexpected reused line-{line} record count: {len(line_records)}")
        entries: dict[str, dict[str, str]] = {}
        for record in line_records:
            signatures = answer_signature(record)
            if len(signatures) != 1:
                raise ValueError(f"Source answers disagree on reused task {record['id']}")
            _, body = split_question(str(record["question"]))
            rows = parse_option_rows(body, int(record["id"]))
            row_text = "||".join(normalized_question(row["label"], line) for row in rows)
            entries[str(record["id"])] = {
                "answer": next(iter(signatures)),
                "rowsSha256": hashlib.sha256(row_text.encode("utf-8")).hexdigest(),
            }
        result[str(line)] = entries
    return result


def split_question(question: str) -> tuple[str, str]:

    pieces = re.split(r"\n\s*\n", question.strip(), maxsplit=1)
    prompt = pieces[0].strip()
    body = pieces[1].strip() if len(pieces) > 1 else ""
    return prompt, body


def parse_option_rows(body: str, record_id: int) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for raw in body.splitlines():
        raw = raw.strip()
        if not raw:
            continue
        match = re.match(r"^([1-9]|[Зз])[.)]\s*(.*?)\s*$", raw)
        if not match:
            raise ValueError(f"Cannot parse option in source task {record_id}: {raw!r}")
        marker = match.group(1)
        number = 3 if marker in ("З", "з") else int(marker)
        label = match.group(2).strip()
        if not label:
            raise ValueError(f"Empty option in source task {record_id}, row {number}")
        rows.append({"n": number, "label": label})
    numbers = [row["n"] for row in rows]
    if numbers != list(range(1, len(rows) + 1)) or len(rows) != 5:
        raise ValueError(f"Unexpected option numbering in source task {record_id}: {numbers}")
    return rows


def slot_label(context: str, marker: re.Match[str]) -> str:
    number = marker.group(1)
    before = context[:marker.start()]
    after = context[marker.end():]
    left_match = re.search(r"[\wЁё-]+$", before)
    right_match = re.match(r"[\wЁё-]+", after)
    left = left_match.group(0) if left_match else ""
    right = right_match.group(0) if right_match else ""
    return f"{left}({number}){right}"


def parse_solution(record: dict[str, Any], expected_rows: int) -> tuple[str, list[dict[str, Any]]]:
    solution_html = record.get("solution_html", "")
    ideas = div_blocks(solution_html, "solution-idea")
    intro = ""
    if ideas:
        paragraphs = html_paragraphs(ideas[0])
        intro = paragraphs[0] if paragraphs else html_to_text(ideas[0])
        intro = re.sub(r"^Идея:\s*", "", intro, flags=re.IGNORECASE).strip()

    blocks = div_blocks(solution_html, "solution-row")
    if len(blocks) != expected_rows:
        raise ValueError(
            f"Solution row count mismatch for source task {record['id']}: "
            f"expected {expected_rows}, found {len(blocks)}"
        )

    answers = [str(value) for value in record.get("answer", [])]
    canonical = answers[0]
    correct_rows = set(canonical)
    explanations: list[dict[str, Any]] = []
    line = int(record["number"])

    for index, block in enumerate(blocks, start=1):
        headers = div_blocks(block, "solution-row-head")
        if not headers:
            raise ValueError(f"Missing solution-row header for source task {record['id']}, row {index}")
        header = html_to_text(headers[0])
        number_match = re.match(r"\s*\(?([0-9]+)\)?\s*", header)
        number = int(number_match.group(1)) if number_match else index
        if number != index:
            raise ValueError(f"Solution row number mismatch for source task {record['id']}: {number} != {index}")
        status = header[number_match.end():].strip() if number_match else header
        paragraphs = html_paragraphs(block)
        explanation = " ".join(paragraphs).strip()
        if not explanation:
            raise ValueError(f"Empty explanation for source task {record['id']}, row {index}")
        row: dict[str, Any] = {
            "n": index,
            "ok": str(index) in correct_rows,
            "status": status,
            "e": explanation,
        }
        # Attach only local rules that match source links. Unknown source rules
        # remain in the explanation text and are still available at sourceUrl.
        row_rules = source_rule_keys(line, block)
        if row_rules:
            row["ruleKeys"] = row_rules
        explanations.append(row)

    return intro, explanations


def build_task(record: dict[str, Any]) -> dict[str, Any]:
    line = int(record["number"])
    prompt, body = split_question(str(record["question"]))
    if line == 15:
        markers = list(re.finditer(r"\(([0-9]|[Зз])\)", body))
        numbers = [3 if marker.group(1) in ("З", "з") else int(marker.group(1)) for marker in markers]
        if not numbers or numbers != list(range(1, max(numbers) + 1)):
            raise ValueError(f"Unexpected numbered gaps in source task {record['id']}: {numbers}")
        rows = [
            {"n": number, "label": slot_label(body, marker).replace("(З)", "(3)").replace("(з)", "(3)")}
            for number, marker in enumerate(markers, start=1)
        ]
        display_body = body.replace("(З)", "(3)").replace("(з)", "(3)")
        question_for_app = f"{prompt}\n\n{display_body}"
    else:
        rows = parse_option_rows(body, int(record["id"]))
        question_for_app = prompt

    answers = [str(value) for value in record["answer"]]
    if not answers or any(not re.fullmatch(r"[1-8]+", answer) for answer in answers):
        raise ValueError(f"Unexpected answer values in source task {record['id']}: {answers}")
    for answer in answers:
        if len(set(answer)) != len(answer):
            raise ValueError(f"Repeated answer digit in source task {record['id']}: {answer}")
        if any(int(digit) > len(rows) for digit in answer):
            raise ValueError(f"Answer digit exceeds row count in source task {record['id']}: {answer}")

    intro, explanations = parse_solution(record, len(rows))
    answer_set = {"".join(sorted(answer)) for answer in answers}
    if len(answer_set) != 1:
        raise ValueError(f"Source answers disagree on selected rows in task {record['id']}: {answers}")
    canonical = min(answer_set)
    selected = set(canonical)
    for explanation in explanations:
        explanation["ok"] = str(explanation["n"]) in selected

    rules: list[str] = []
    for explanation in explanations:
        for key in explanation.get("ruleKeys", []):
            if key not in rules:
                rules.append(key)

    difficulty = {"easy": 1, "medium": 2, "hard": 3}.get(str(record.get("difficulty", "")).lower())
    if difficulty is None:
        raise ValueError(f"Unknown difficulty on source task {record['id']}: {record.get('difficulty')!r}")

    task = {
        "id": int(record["id"]),
        "line": line,
        "level": difficulty,
        "source": "ФИПИ · RepetAI",
        "sourceUrl": str(record["url"]),
        "sourceId": int(record.get("source_id", record["id"])),
        "sourceTopic": str(record.get("topic", "")),
        "answer": canonical,
        "answers": answers,
        "q": question_for_app,
        "rows": rows,
        "expl": explanations,
        "theory": rules,
        "skills": rules.copy(),
    }
    if intro:
        task["solutionIntro"] = intro
    if line == 15:
        target = re.search(r"пишется\s+(?:(?:только\s+)?одна\s+буква\s+)?(НН|Н)\b", prompt, flags=re.IGNORECASE)
        if target:
            task["targetLetter"] = target.group(1).upper()
    return task


def read_jsonl(path: Path) -> list[dict[str, Any]]:
    records = []
    with path.open(encoding="utf-8") as source:
        for line_number, line in enumerate(source, start=1):
            if not line.strip():
                continue
            try:
                records.append(json.loads(line))
            except json.JSONDecodeError as error:
                raise ValueError(f"Invalid JSON on {path}:{line_number}: {error}") from error
    return records


def choose_unique(records: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[list[int]]]:
    chosen: dict[str, dict[str, Any]] = {}
    duplicates: list[list[int]] = []
    for record in sorted(records, key=lambda item: int(item["id"])):
        line = int(record["number"])
        key = normalized_question(str(record["question"]), line)
        previous = chosen.get(key)
        if previous is None:
            chosen[key] = record
            continue
        if answer_signature(previous) != answer_signature(record):
            raise ValueError(
                f"Repeated question has different answers: IDs {previous['id']} and {record['id']}"
            )
        duplicates.append([int(previous["id"]), int(record["id"])])
    return list(chosen.values()), duplicates


def emit_js(
    tasks_by_line: dict[int, list[dict[str, Any]]],
    duplicates: dict[int, list[list[int]]],
    reused: dict[str, dict[str, dict[str, str]]],
) -> str:
    payload = json.dumps(tasks_by_line, ensure_ascii=False, indent=2)
    meta = {
        "source": SOURCE_REPO_URL,
        "sourceCommit": SOURCE_COMMIT,
        "sourceRecords": ALL_SOURCE_COUNTS,
        "reusedLines": {line: len(entries) for line, entries in reused.items()},
        "reusedLineAnswersAndRows": reused,
        "omittedPlaceholders": {"13": 10},
        "omittedDuplicateIds": {str(line): pairs for line, pairs in duplicates.items()},
        "importedCounts": {str(line): len(tasks) for line, tasks in tasks_by_line.items()},
    }
    meta_json = json.dumps(meta, ensure_ascii=False, indent=2)
    return (
        "/* Generated by tools/import_repetai_ege.py from public source commit "
        + SOURCE_COMMIT
        + ". Do not edit this generated file by hand. */\n"
        + "(function () {\n"
        + "  const imported = "
        + payload.replace("\n", "\n  ")
        + ";\n"
        + "  Object.keys(imported).forEach(line => {\n"
        + "    const bankName = `TASKS_LINE_${line}`;\n"
        + "    if (!Array.isArray(window[bankName])) throw new Error(`Missing base bank ${bankName}`);\n"
        + "    window[bankName] = window[bankName].concat(imported[line]);\n"
        + "  });\n"
        + "  window.REPETAI_EGE_IMPORT = "
        + meta_json.replace("\n", "\n  ")
        + ";\n"
        + "  window.TASKS_IMPORTED_FIPI = imported;\n"
        + "})();\n"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("jsonl", type=Path, help="Source repetai_ege_4_9-15.jsonl.txt")
    parser.add_argument("--output", type=Path, default=OUT, help=f"Output JS file (default: {OUT})")
    args = parser.parse_args()

    records = read_jsonl(args.jsonl)
    counts: dict[int, int] = {}
    for record in records:
        line = int(record["number"])
        counts[line] = counts.get(line, 0) + 1
    if counts != ALL_SOURCE_COUNTS:
        raise ValueError(f"Unexpected source line counts: {counts}")
    reused = reused_line_metadata(records)

    tasks_by_line: dict[int, list[dict[str, Any]]] = {}
    duplicates_by_line: dict[int, list[list[int]]] = {}
    omitted_placeholders = 0
    all_ids: set[int] = set()
    for line in IMPORT_LINES:
        line_records = [record for record in records if int(record["number"]) == line]
        available = []
        for record in line_records:
            if not record.get("answer") or not record.get("solution_text") or not record.get("solution_html"):
                omitted_placeholders += 1
                continue
            available.append(record)
        unique, duplicates = choose_unique(available)
        duplicates_by_line[line] = duplicates
        tasks = [build_task(record) for record in unique]
        tasks.sort(key=lambda task: task["id"])
        for task in tasks:
            if task["id"] in all_ids:
                raise ValueError(f"Duplicate imported task ID {task['id']}")
            all_ids.add(task["id"])
        tasks_by_line[line] = tasks

    if omitted_placeholders != 10:
        raise ValueError(f"Expected 10 empty placeholders, skipped {omitted_placeholders}")
    expected_imported = {4: 90, 9: 70, 10: 91, 13: 72, 14: 72, 15: 102}
    observed = {line: len(tasks) for line, tasks in tasks_by_line.items()}
    if observed != expected_imported:
        raise ValueError(f"Unexpected imported task counts: {observed}")
    expected_duplicates = {4: [[207, 244]], 9: [], 10: [[779, 790], [793, 806], [817, 819]], 13: [], 14: [], 15: []}
    if duplicates_by_line != expected_duplicates:
        raise ValueError(f"Unexpected repeated-question groups: {duplicates_by_line}")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(emit_js(tasks_by_line, duplicates_by_line, reused), encoding="utf-8")
    print(f"Wrote {args.output}: {sum(observed.values())} unique tasks {observed}; skipped {omitted_placeholders} placeholders and {sum(map(len, duplicates_by_line.values()))} duplicate questions.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        raise SystemExit(1)
