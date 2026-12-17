# Колесо жизненной фортуны

Мини-приложение для Telegram: оценка сфер жизни («сейчас» и «как хочу»), аура или колесо-диаграмма, карта желаний с картинками по сферам и печатная карта A4.

Это обычные статические файлы (HTML, CSS, JS), сборка не нужна. Данные хранятся на устройстве пользователя, сервера нет.

## Файлы
- `index.html`, `css/style.css`, `js/aura.js` (аура и колесо), `js/app.js` (экраны)
- `assets/dragon.jpg` — иллюстрация знакомства
- `assets/fonts/Sexsmith.woff` — шрифт заголовков (из материалов Design University)

## Запуск локально
`python3 -m http.server 8000`, затем открыть http://localhost:8000

## Публикация
GitHub Pages: Settings → Pages → Source: «Deploy from a branch», ветка `main`, папка `/ (root)`. Адрес вида `https://<логин>.github.io/life-fortune-wheel/` вставляется в @BotFather (`/newapp` или кнопка меню бота).

<!-- build trigger -->
