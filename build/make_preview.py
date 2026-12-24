#!/usr/bin/env python3
"""Собирает автономный preview.html из текущих веб-исходников приложения."""
import os
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
WWW = ROOT / "app" / "assets" / "www"
OUT = pathlib.Path(os.environ.get("REPET_PREVIEW_OUT", ROOT / "build" / "preview.html"))

html = (WWW / "index.html").read_text(encoding="utf-8")
files = re.findall(r'<script\s+src=["\']([^"\']+\.js)["\']\s*></script>', html)
styles = re.findall(r'<link\s+rel=["\']stylesheet["\']\s+href=["\']([^"\']+\.css)["\']\s*>', html)

for name in styles:
    css_path = WWW / name
    if not css_path.is_file():
        raise FileNotFoundError(f"Stylesheet указан в index.html, но не найден: {css_path}")
    css = css_path.read_text(encoding="utf-8")
    html = html.replace(f'<link rel="stylesheet" href="{name}">', "<style>\n" + css + "\n</style>")
for name in files:
    source = WWW / name
    if not source.is_file():
        raise FileNotFoundError(f"Скрипт указан в index.html, но не найден: {source}")
    html = html.replace(f'<script src="{name}"></script>', "<script>\n" + source.read_text(encoding="utf-8") + "\n</script>")

DEMO = """
<script>
window.__demoBadge = function () {
  if (!/android/i.test(navigator.userAgent)) {
    var b = document.createElement('div');
    b.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom,0px));z-index:150;background:rgba(27,37,89,.92);color:#fff;font:600 11px/1.35 system-ui;padding:8px 11px;border-radius:10px;text-align:center;pointer-events:none";
    b.textContent = "Предпросмотр: линии заданий ЕГЭ · клавиатура ответа работает внутри заданий";
    document.body.appendChild(b);
    setTimeout(function () { b.style.transition = 'opacity .5s'; b.style.opacity = 0; setTimeout(function () { b.remove(); }, 520); }, 6000);
  }
};
window.addEventListener('load', function () { setTimeout(window.__demoBadge, 1200); });
</script>
"""
html = html.replace("</body>", DEMO + "</body>")
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
print(f"preview.html: {OUT.stat().st_size} байт | подключено: {', '.join(files)}")
