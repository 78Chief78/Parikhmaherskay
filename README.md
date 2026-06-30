# 💈 Парикмахерская — Онлайн-запись

Веб-приложение для онлайн-записи в парикмахерскую с тремя ролями: клиент, сотрудник и администратор.

## 🚀 Технологический стек

### Бэкенд
- **Python 3.12+** / **FastAPI** — асинхронный REST API
- **SQLAlchemy 2.0** (async) — ORM
- **Alembic** — миграции БД
- **PostgreSQL** (продакшен) / **SQLite** (разработка)
- **JWT** — аутентификация (access + refresh токены)
- **python-telegram-bot** — уведомления в Telegram

### Фронтенд
- **React 18** + **TypeScript**
- **Vite** — сборщик
- **Tailwind CSS** — стилизация
- **React Router 6** — маршрутизация
- **Axios** — HTTP-клиент
- **Lucide React** — иконки
- **PWA** — Progressive Web App (Service Worker)

### Инфраструктура
- **Docker** / **Docker Compose** — контейнеризация
- **Nginx** — reverse proxy (продакшен)

## 📁 Структура проекта

```
Parikhmaherskay/
├── backend/
│   ├── app/
│   │   ├── models/          # SQLAlchemy модели
│   │   ├── schemas/         # Pydantic схемы
│   │   ├── routers/         # API роуты
│   │   ├── services/        # Бизнес-логика
│   │   ├── utils/           # Утилиты (JWT, хеширование)
│   │   ├── config.py        # Настройки приложения
│   │   ├── database.py      # Подключение к БД
│   │   ├── dependencies.py  # Зависимости (авторизация, RBAC)
│   │   ├── main.py          # Точка входа FastAPI
│   │   └── seed.py          # Начальное заполнение БД
│   ├── alembic/             # Миграции
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/             # API-клиент (Axios)
│   │   ├── auth/            # AuthContext, ProtectedRoute
│   │   ├── layouts/         # Макеты (Client, Barber, Admin)
│   │   ├── pages/           # Страницы приложения
│   │   ├── types/           # TypeScript интерфейсы
│   │   ├── App.tsx          # Маршрутизация
│   │   ├── main.tsx         # Точка входа React
│   │   └── index.css        # Глобальные стили
│   ├── public/
│   │   ├── manifest.json    # PWA манифест
│   │   └── sw.js            # Service Worker
│   ├── Dockerfile
│   └── package.json
├── nginx/
│   └── nginx.conf           # Конфиг Nginx
├── docs/
│   └── architecture.md      # Архитектурная документация
├── docker-compose.yml
├── .env.example
└── .gitignore
```

## ⚡ Быстрый старт

### 1. Клонирование и настройка

```bash
git clone <repo-url>
cd Parikhmaherskay
cp .env.example .env
```

Отредактируйте `.env` — укажите:
- `SECRET_KEY` — случайная строка (минимум 32 символа)
- `TELEGRAM_BOT_TOKEN` — токен бота от @BotFather (опционально)
- `DB_PASSWORD` — пароль PostgreSQL

### 2. Запуск через Docker Compose

```bash
docker-compose up --build
```

- **Фронтенд**: http://localhost:3000
- **Бэкенд API**: http://localhost:8000
- **Swagger UI**: http://localhost:8000/docs

### 3. Локальный запуск (без Docker)

#### Бэкенд

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate    # Linux/Mac
pip install -r requirements.txt
python -m app.seed             # Создать роли и админа
uvicorn app.main:app --reload --port 8000
```

#### Фронтенд

```bash
cd frontend
npm install
npm run dev
```

## 👤 Учётные данные по умолчанию

| Роль    | Email                  | Пароль    |
|---------|------------------------|-----------|
| Админ   | admin@parikhmaherskay.ru | admin123  |

> ⚠️ **Обязательно смените пароль после первого входа!**

## 🎭 Роли и функции

### 👤 Клиент
- Просмотр каталога услуг с фильтрацией по категориям
- Выбор сотрудника и просмотр доступных слотов
- Онлайн-запись на услугу
- Просмотр и отмена своих записей
- Редактирование профиля
- Привязка Telegram для уведомлений

### ✂️ Сотрудник (Барбер)
- Просмотр расписания (день/неделя)
- Подтверждение / отклонение записей
- Отметка записей как выполненные
- Управление рабочими часами
- Заметки о клиентах

### 👑 Администратор
- Дашборд со статистикой
- Управление услугами и категориями
- Управление сотрудниками (создание, назначение услуг)
- Просмотр всех записей с фильтрами
- Управление клиентами и история записей
- Настройка буферного времени между записями

## 🔐 Безопасность

- JWT-аутентификация (access + refresh токены)
- Ролевой доступ (RBAC) на уровне API
- Хеширование паролей (bcrypt)
- CORS-настройки
- Валидация входных данных (Pydantic)

## 📱 Telegram-уведомления

При настроенном `TELEGRAM_BOT_TOKEN`:
- Клиент получает уведомления при создании, подтверждении и отмене записей
- Напоминание о записи за 1 час
- Сотрудник получает уведомления о новых записях

Для привязки Telegram: клиент нажимает `/start` в боте, получает `telegram_id` и вводит его в профиле.

## 📄 Лицензия

MIT License
