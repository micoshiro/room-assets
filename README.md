# Room & Assets

Веб-приложение **Room & Assets** для учёта аудиторий с оборудованием и управления бронированиями: поиск и фильтры каталога, CRUD броней, проверка пересечения интервалов, хранение времени в UTC и отображение в локальной таймзоне пользователя.

Курс: [labs.1n0name.ru/inf-systems](https://labs.1n0name.ru/inf-systems/)

| Вход | Каталог аудиторий | Бронирования |
| --- | --- | --- |
| ![Вход](docs/login.png) | ![Каталог аудиторий](docs/catalog.png) | ![Бронирования](docs/bookings.png) |

## Возможности

- Каталог аудиторий: поиск по номеру/названию/примечанию, фильтры по статусу, вместимости и оборудованию, пагинация.
- Создание, редактирование, просмотр и удаление аудиторий.
- Бронирования: создание, перенос, отмена/восстановление и удаление.
- Проверка пересечения интервалов на сервере в транзакции. Соседние интервалы `10:00–11:00` и `11:00–12:00` конфликтом не считаются.
- Подбор свободных аудиторий по интервалу, вместимости и оборудованию.
- Время хранится в PostgreSQL в `TIMESTAMPTZ` (UTC), API отдаёт ISO-8601, UI переводит в локальную зону.
- Полноэкранная форма входа и регистрация аккаунтов: до авторизации основной интерфейс недоступен, после входа открывается каталог. Пароли хранятся в PostgreSQL в виде scrypt-хэша, сессия — в `localStorage` без JWT.
- Ошибки API в формате RFC 9457 Problem Details.
- Интерактивная документация OpenAPI через Scalar: `/docs`.
- Docker Compose, NGINX, GitHub Actions, GitHub Pages и Render.

## Вход в приложение

При первом открытии показывается только форма входа. На ней можно войти в демо-аккаунт или зарегистрировать новый аккаунт. После входа открывается основной интерфейс с каталогом, бронированиями и настройками. Сессия сохраняется в `localStorage` и переживает перезагрузку страницы; пункт «Выйти» в меню пользователя возвращает на форму входа.

Регистрация и вход проверяются backend: email и имя сохраняются в PostgreSQL, пароль — только в виде scrypt-хэша. После успешной регистрации пользователь автоматически входит в приложение.

Демо-аккаунт: `maria@example.com`, пароль `room-assets`. Карточка демо-доступа на форме входа подставляет эти данные в поля.

## Деплой

- Сайт: https://micoshiro.github.io/room-assets/
- API: https://room-assets-api-izwn.onrender.com/api
- Документация API: https://room-assets-api-izwn.onrender.com/docs
- Репозиторий: https://github.com/micoshiro/room-assets

Render работает на бесплатном тарифе: после простоя первый запрос может занимать до 50 секунд.

## Стек

| Слой | Технологии |
| --- | --- |
| Фронтенд | React 19, TypeScript 7, Vite 8, MUI 9, axios, MSW 3 |
| Бэкенд | Node.js, Fastify 5, TypeBox, Prisma 6.19, PostgreSQL |
| Тесты | Vitest, React Testing Library, Playwright |
| Инфраструктура | Docker Compose, NGINX |
| CI/CD | GitHub Actions, GitHub Pages, Render |
| Документация API | OpenAPI 3.1, Scalar |

## Архитектура

```text
                         dev: http://localhost:8080
┌─────────┐   NGINX    ┌──────────────────────┐
│ Браузер │───────────▶│  frontend (Vite 5173) │
└─────────┘            └──────────────────────┘
     │                          │ /api
     │                          ▼
     │                ┌──────────────────────┐      ┌────────────────┐
     └───────────────▶│ backend (Fastify 3000)│─────▶│ PostgreSQL     │
                      └──────────────────────┘      └────────────────┘
                                │
                                └── /docs, /openapi.json
```

В production-схеме NGINX раздаёт собранную статику фронтенда и проксирует API. При деплое на GitHub Pages фронтенд обращается к абсолютному URL backend на Render; CORS настроен на `*.github.io` и локальные адреса.

## Структура репозитория

```text
.
├── backend/                 Fastify + Prisma + PostgreSQL
│   ├── prisma/              schema.prisma и миграции
│   ├── src/
│   │   ├── lib/             ошибки, даты, мапперы, env
│   │   ├── plugins/         Prisma-плагин Fastify
│   │   ├── routes/          rooms, bookings, availability, system
│   │   ├── app.ts           сборка Fastify-приложения
│   │   ├── server.ts        точка входа с graceful shutdown
│   │   └── seed.ts          идемпотентные демо-данные
│   ├── test/                Vitest + app.inject + in-memory Prisma
│   └── Dockerfile
├── frontend/                React + Vite + MUI
│   ├── src/
│   │   ├── api/             HTTP-клиент и запросы
│   │   ├── components/      Header, таблицы, диалоги, фильтры
│   │   ├── context/         AuthContext и уведомления
│   │   ├── pages/           вход, каталог, брони, настройки
│   │   ├── mocks/           MSW-обработчики и данные
│   │   └── utils/           даты и пересечение интервалов
│   ├── e2e/                 Playwright: UI (MSW) и stack (compose)
│   ├── nginx/nginx.conf     SPA-конфиг для prod-образа
│   └── Dockerfile
├── nginx/                   NGINX перед всем compose-стендом
├── compose.base.yaml        общие сервисы
├── compose.dev.yaml         dev-override
├── compose.prod.yaml        prod-override
├── .github/workflows/       frontend.yml и backend-ci.yml
├── .env.example
└── README.md
```

## Запуск через Docker Compose

Требования: Docker Desktop с Compose v2, Git.

```powershell
Copy-Item .env.example .env
docker compose -f compose.base.yaml -f compose.dev.yaml up --build
```

После старта:

- приложение через NGINX: <http://localhost:8080>;
- Scalar-документация: <http://localhost:8080/docs>;
- напрямую Vite: <http://localhost:5173>;
- напрямую backend: <http://localhost:3000/api/health>;
- PostgreSQL: `localhost:5432` (логин/пароль/БД из `.env`).

Backend при старте контейнера сам генерирует Prisma Client, применяет миграции и добавляет демо-данные, если база пустая. Если сеть до `binaries.prisma.sh` нестабильна, можно заранее положить Linux-движки Prisma в `backend/prisma-engines/` — подробности в [README папки](backend/prisma-engines/README.md); Dockerfile использует их вместо повторной загрузки. При изменении `prisma/schema.prisma` создайте миграцию локально:

```powershell
cd backend
npm run db:migrate
```

Production-вариант локально:

```powershell
docker compose -f compose.base.yaml -f compose.prod.yaml up -d --build
```

Приложение будет доступно на <http://localhost>.

Остановить стенд:

```powershell
docker compose -f compose.base.yaml -f compose.dev.yaml down
```

Удалить данные базы:

```powershell
docker compose -f compose.base.yaml -f compose.dev.yaml down -v
```

## Локальный запуск без Docker

### Backend

Нужен запущенный PostgreSQL (например, `docker compose -f compose.base.yaml -f compose.dev.yaml up -d db`).

```powershell
cd backend
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Backend запустится на <http://localhost:3000>. Переменные окружения берутся из корневого `.env`, а Prisma-скрипты читают его через `dotenv-cli`.

### Frontend

```powershell
cd frontend
npm ci
npm run dev
```

По умолчанию `.env.development` включает MSW (`VITE_USE_MOCKS=true`), поэтому фронтенд работает без backend. Чтобы проверить связку с Fastify, создайте `frontend/.env.local`:

```env
VITE_USE_MOCKS=false
```

Запросы `/api` уйдут через Vite-прокси на `http://localhost:3000`.

## Переменные окружения

Корневой `.env` (нужен для Docker Compose и локального backend):

```env
POSTGRES_USER=room
POSTGRES_PASSWORD=room
POSTGRES_DB=room_assets
DATABASE_URL=postgresql://room:room@localhost:5432/room_assets?schema=public
FRONTEND_ORIGINS=http://localhost:5173,http://localhost:8080
```

Фронтенд:

```env
VITE_APP_TITLE=Room & Assets
VITE_API_URL=/api
VITE_USE_MOCKS=true
```

Для production на GitHub Pages `VITE_API_URL` задаётся в `.github/workflows/frontend.yml` значением `https://room-assets-api-izwn.onrender.com/api`.

## API

Базовый префикс: `/api`. Полная спецификация: `/openapi.json`, интерактивная документация: `/docs`.

| Метод | Путь | Назначение |
| --- | --- | --- |
| GET | `/api/health` | Проверка процесса и PostgreSQL (`SELECT 1`) |
| POST | `/api/auth/register` | Регистрация: `name`, `email`, `password` |
| POST | `/api/auth/login` | Вход: `email`, `password` |
| GET | `/api/users` | Пользователи (для проверки итоговой сдачи) |
| GET | `/api/equipment` | Справочник оборудования |
| GET | `/api/rooms` | Каталог: `page`, `page_size`, `q`, `status`, `capacity_min`, `equipment` |
| POST | `/api/rooms` | Создать аудиторию |
| GET | `/api/rooms/:id` | Аудитория по ID |
| PATCH | `/api/rooms/:id` | Частичное обновление |
| DELETE | `/api/rooms/:id` | Удалить аудиторию без броней |
| GET | `/api/bookings` | Список: `page`, `page_size`, `q`, `room_id`, `status`, `date_from`, `date_to` |
| POST | `/api/bookings` | Создать бронь, проверить пересечение |
| GET | `/api/bookings/:id` | Бронь по ID |
| PATCH | `/api/bookings/:id` | Перенести, изменить, отменить/восстановить |
| DELETE | `/api/bookings/:id` | Удалить бронь |
| POST | `/api/availability/check` | Подобрать свободные аудитории |

Ошибки возвращаются как `application/problem+json`:

```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "Интервал пересекается с существующей бронью",
  "instance": "/api/bookings",
  "conflicts": [
    {
      "id": "...",
      "title": "Лекция по машинному обучению",
      "startsAt": "2030-01-10T10:00:00.000Z",
      "endsAt": "2030-01-10T12:00:00.000Z"
    }
  ]
}
```

## Тесты

Фронтенд:

```powershell
cd frontend
npm run test:run
npm run e2e
npm run e2e:stack
```

Перед `e2e:stack` поднимите dev-стенд:

```powershell
docker compose -f compose.base.yaml -f compose.dev.yaml up -d --build
```

Проверка production-стенда:

```powershell
docker compose -f compose.base.yaml -f compose.prod.yaml up -d --build
$env:STACK_BASE_URL='http://127.0.0.1'
npm run e2e:stack
```

Бэкенд:

```powershell
cd backend
npm run test:run
```

Unit-тесты backend используют `app.inject()` и in-memory реализацию Prisma, поэтому не требуют PostgreSQL.

## CI/CD

### Frontend (`.github/workflows/frontend.yml`)

- Триггеры: push и pull request в `main` с изменениями в `frontend/**`, плюс ручной `workflow_dispatch`.
- Шаги: `npm ci` → `oxlint` → Vitest → Playwright UI → сборка Vite с `--base=/<repo>/` → публикация артефакта.
- На push в `main` job `deploy` публикует сайт через GitHub Pages (`actions/deploy-pages`).
- Абсолютный URL backend для прод-сборки указан в `.github/workflows/frontend.yml`: `https://room-assets-api-izwn.onrender.com/api`.

### Backend (`.github/workflows/backend-ci.yml`)

- Триггеры: push и pull request в `main` с изменениями в `backend/**`, плюс ручной запуск.
- Шаги: `npm ci` → `oxlint` → `prisma generate` → `tsc --noEmit` → Vitest → `npm run build`.
- После успешных тестов на push в `main` job `deploy` вызывает Render Deploy Hook из secret `RENDER_DEPLOY_HOOK`. Если secret не настроен, деплой пропускается с сообщением в логе.
- В Render для Web Service рекомендуется выключить Auto-Deploy, чтобы деплой запускался только после зелёных тестов GitHub Actions.

## Настройка деплоя

### GitHub

1. Создайте репозиторий и запушьте проект в ветку `main`.
2. `Settings → Pages → Build and deployment → Source`: выберите **GitHub Actions**.
3. `Settings → Secrets and variables → Actions → Secrets`: добавьте `RENDER_DEPLOY_HOOK` (URL deploy hook из Render).
4. URL API Render для production-сборки укажите в `.github/workflows/frontend.yml` (`VITE_API_URL`).

### Render

В репозитории есть `render.yaml` (Blueprint). В Render Dashboard выберите `New → Blueprint → Public Git Repository` и укажите `https://github.com/micoshiro/room-assets` — Render создаст PostgreSQL `room-assets-db` и Docker Web Service `room-assets-api` в Frankfurt. После создания добавьте Deploy Hook сервиса в GitHub secret `RENDER_DEPLOY_HOOK`; Auto-Deploy выключен, передеплой запускает workflow после успешных тестов. Render назначает публичный URL вида `https://room-assets-api-izwn.onrender.com`. Тариф `free` при необходимости замените в `render.yaml` под свой аккаунт.

Можно настроить и вручную:

1. Создайте PostgreSQL: `New → PostgreSQL`, запомните Internal Database URL.
2. Создайте Web Service: `New → Web Service → Build and deploy from a Git repository`.
3. Параметры:
   - Root Directory: `backend`;
   - Runtime: Docker;
   - Branch: `main`;
   - Health Check Path: `/api/health`.
4. Environment Variables:
   - `DATABASE_URL` — Internal Database URL из Render PostgreSQL;
   - `FRONTEND_ORIGINS=https://micoshiro.github.io`;
   - `NODE_ENV=production`.
5. Dockerfile backend при старте выполняет `npx prisma migrate deploy` и `node dist/seed.js`, затем запускает сервер. Поэтому миграции и демо-данные применяются автоматически.
6. В `Settings → Build & Deploy` выключите Auto-Deploy, если деплой должен запускаться только из GitHub Actions.

После деплоя проверьте:

- `https://room-assets-api-izwn.onrender.com/api/health` возвращает `{"ok":true}`;
- `https://room-assets-api-izwn.onrender.com/api/users` возвращает список пользователей;
- `https://room-assets-api-izwn.onrender.com/docs` открывает Scalar;
- GitHub Pages открывается без белого экрана, запросы к Render не дают CORS/502.

## Итоговая сдача — чек-лист

- [x] Фронтенд на GitHub Pages открывается и успешно обращается к API на Render.
- [x] На Render подключена PostgreSQL и применены миграции.
- [x] Workflow в `.github/workflows/` зелёные на последнем коммите `main`.
- [x] В репозитории нет `.env`, паролей и ключей.
- [x] README содержит описание фронтенда, backend, CI/CD и выводы по курсу.

## Что было интересным

Наиболее интересной темой оказалась проверка пересечения интервалов: нужно было не просто сравнить даты, а аккуратно реализовать полуинтервал `[start, end)`, обработать соседние брони и сделать проверку устойчивой к конкурентным запросам через транзакцию. Вторая интересная часть — работа со временем: хранение в UTC, сериализация ISO-8601 с таймзоной и единообразное отображение в локальной зоне браузера. Планирую развиваться в направлении backend-разработки и проектирования API.

## Пожелания по курсу

Хотелось бы чуть подробнее разобрать тестирование Playwright против compose-стенда и настройку Render: эти шаги требуют больше всего внешних сервисов и чаще всего ломаются при первом деплое. Остальные темы (MSW, Prisma, NGINX, Docker) раскрыты достаточно полно.

---

Prisma намеренно зафиксирована на `6.19.x`, как в инструкциях курса: в v7 изменился механизм загрузки `DATABASE_URL`. Не обновляйте `prisma` и `@prisma/client` на 7.x без адаптации инструкций.
