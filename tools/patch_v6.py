import io, re

p = '/home/user/app/assets/www/app.js'
s = io.open(p, encoding='utf-8').read()

# 1) хелпер для итога проверки
old = '''function previewInput(v) {'''
new = '''/* короткий итог проверки в режиме пропусков */
function gapCheckSummary(t, good) {
  const ans = (typeof answersOf === "function" ? answersOf(t) : [t.answer]).join(" или ");
  return `<div class="tiny muted mt-s">${good ? "Верно! Запись ответа: " : "Верный ответ: "}<b>${esc(ans)}</b>${
    good ? "" : " · буквы для каждого ряда показаны подчёркнутым выше"}</div>`;
}

function previewInput(v) {'''
assert old in s
s = s.replace(old, new, 1)

# 2) подсказка в блоке результата
old2 = '''      <div class="tiny muted">Ваш ответ: <b>${esc((stObj.user || "—").toUpperCase())}</b> · Правильный: <b style="color:${ok ? "var(--green)" : "var(--red)"}">${esc(t.answer)}</b></div></div>'''
new2 = '''      <div class="tiny muted">Ваш ответ: <b>${esc((stObj.user || "—").toUpperCase())}</b> · Правильный: <b style="color:${ok ? "var(--green)" : "var(--red)"}">${esc(t.answer)}</b></div>
      ${!ok && (t.expl || []).some(e => e.let) ? '<div class="tiny muted mt-s">Нужные буквы показаны подчёркнутым в задании выше.</div>' : ""}</div>'''
assert old2 in s
s = s.replace(old2, new2)

# 3) тексты под актуальное число заданий
s = s.replace('"14 заданий формата ФИПИ с разбором"', '"${TASKS.length} заданий ФИПИ с разбором"')
s = s.replace('Задание №11 · 15 правил и неизменяемые суффиксы',
              'Задание №${window.META.taskNo} · 15 правил и неизменяемые суффиксы')
s = s.replace('p: "14 заданий формата ФИПИ по правописанию суффиксов с мгновенной проверкой и разбором каждого ряда."',
              'p: "Все задания ФИПИ по правописанию суффиксов — с интерактивными пропусками, мгновенной проверкой и разбором каждого ряда."')
s = s.replace('p: "15 правил и таблица неизменяемых суффиксов: сигнал в слове → что писать. Всё открывается по кнопке «правило»."',
              'p: "15 правил и таблица неизменяемых суффиксов: сигнал в слове → что писать. Плюс 7 тем оформления и разбор ошибок."')

# 4) пункт «О приложении» в профиле — перед блоком «Данные»
anchor = '''    <div class="sect"><div class="t">Данные</div></div>'''
assert anchor in s
about = '''    <div class="sect"><div class="t">Приложение</div></div>
    <div class="list">
      <button class="list-row" onclick="go('about')"><div class="icon-tile indigo">${I.info()}</div><div class="grow"><div class="lr-t">О приложении</div><div class="lr-s">Линии заданий, режим ответа, версия ${esc(window.APP_VERSION || "")}</div></div><span class="chev">${I.chev()}</span></button>
    </div>

'''
s = s.replace(anchor, about + anchor, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print("app.js patched")
