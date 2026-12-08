# Политика безопасности

## Поддерживаемые версии

Поддерживаются текущая версия `1.8.x` и live-сайт. Более старые версии не поддерживаются.

## Как сообщить об уязвимости

Не открывай публичный issue. Используй GitHub Security Advisories: вкладка **Security →
Report a vulnerability** (private vulnerability reporting). Укажи версию или коммит, шаги
воспроизведения и влияние. Не прикладывай секреты, токены и персональные данные.

## Что входит в область

- статическое клиентское приложение: HTML, CSS, JS, `vendor/three.js`;
- GitHub Pages artifact и workflow `.github/workflows/pages.yml`;
- CI-workflow `.github/workflows/ci.yml`;
- локальный хаб/мост `tools/twin-mcp.mjs` (на Pages не публикуется).

Серверной части, аккаунтов и секретов в приложении нет.

## Ограничения GitHub Pages

GitHub Pages не позволяет задавать произвольные security-заголовки: CSP-заголовок,
`X-Frame-Options`, `Permissions-Policy`. Referrer задаётся meta-тегом; строгие заголовки
доступны только на основном nginx-домене. Это ограничение хостинга, а не приложения.

## Ответ

Best effort, без SLA. Публичное раскрытие — после исправления.
