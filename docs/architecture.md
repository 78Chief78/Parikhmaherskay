# Архитектура веб-приложения «Парикмахерская» — Онлайн-запись

## Обзор проекта

Веб-приложение для онлайн-записи клиентов в парикмахерскую с тремя ролями: клиент, парикмахер (сотрудник), администратор.

**Стек технологий:**
- Бэкенд: Python 3.12+ / FastAPI
- База данных: PostgreSQL 16 (MVP — SQLite)
- Фронтенд: React 18 + Tailwind CSS + Vite
- Аутентификация: JWT (access + refresh tokens)
- Уведомления: Telegram Bot API + email (SMTP)
- PWA: Service Worker + манифест

**Принципы:**
- RBAC — строгое разграничение прав по ролям
- Mobile-first адаптивный дизайн
- Данные на территории РФ (Яндекс.Облако / Timeweb Cloud)

---

## 1. ER-диаграмма базы данных

```mermaid
erDiagram
    users ||--o{ appointments : "создаёт"
    users ||--o{ barber_notes : "пишет/о_ком"
    users ||--o{ working_hours : "имеет"
    users ||--o{ staff_services : "выполняет"
    roles ||--o{ users : "назначена"
    services ||--o{ service_categories : "принадлежит"
    services ||--o{ appointments : "записана"
    services ||--o{ staff_services : "выполняется"
    staff_services }o--|| users : "сотрудник"
    staff_services }o--|| services : "услуга"
    appointments }o--|| users : "клиент"
    appointments }o--|| users : "мастер"
    appointments }o--|| services : "услуга"
    working_hours }o--|| users : "сотрудник"
    buffer_settings ||--o{ working_hours : "на_сотрудника"
    buffer_settings ||--o{ users : "глобальные"

    users {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar first_name
        varchar last_name
        varchar phone
        varchar role FK
        varchar telegram_id
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    roles {
        varchar name PK "client / barber / admin"
        varchar description
    }

    service_categories {
        uuid id PK
        varchar name "Стрижки, Окрашивание..."
        int sort_order
        boolean is_active
    }

    services {
        uuid id PK
        uuid category_id FK
        varchar name
        text description
        int duration_minutes
        decimal price
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    staff_services {
        uuid id PK
        uuid user_id FK
        uuid service_id FK
    }

    working_hours {
        uuid id PK
        uuid user_id FK
        int day_of_week "0=Пн..6=Вс"
        time start_time
        time end_time
        boolean is_active
    }

    buffer_settings {
        uuid id PK
        uuid user_id FK NULL "NULL=глобальная"
        int buffer_minutes
        timestamp created_at
    }

    appointments {
        uuid id PK
        uuid client_id FK
        uuid barber_id FK
        uuid service_id FK
        date appointment_date
        time start_time
        time end_time
        varchar status "pending/confirmed/cancelled/completed"
        text cancellation_reason
        timestamp created_at
        timestamp updated_at
    }

    barber_notes {
        uuid id PK
        uuid client_id FK
        uuid barber_id FK
        text content
        timestamp created_at
    }
```

### Описание таблиц

**users** — все пользователи системы (клиенты, сотрудники, администраторы)
- `role` — ссылка на таблицу `roles`
- `telegram_id` — ID пользователя в Telegram для отправки уведомлений
- Пароль хранится в виде bcrypt-хэша

**roles** — справочник ролей: `client`, `barber`, `admin`

**service_categories** — категории услуг (Стрижки, Окрашивание, Укладки, Уход)

**services** — каталог услуг с привязкой к категории, длительностью и ценой

**staff_services** — связь «сотрудник ↔ услуга» (многие-ко-многим). Определяет, какие услуги может выполнять каждый сотрудник

**working_hours** — рабочие часы сотрудника по дням недели

**buffer_settings** — буферное время между записями. Глобальное (user_id = NULL) или на конкретного сотрудника

**appointments** — записи клиентов. Содержит дату, время начала и конца, статус

**barber_notes** — внутренние заметки сотрудника о клиенте (видны только сотрудникам)

---

## 2. API-эндпоинты

### 2.1 Аутентификация

| Метод | Путь | Описание | Роль |
|-------|------|----------|------|
| POST | `/api/v1/auth/register` | Регистрация клиента | Гость |
| POST | `/api/v1/auth/login` | Вход (email + пароль) → JWT | Гость |
| POST | `/api/v1/auth/refresh` | Обновление access-токена | Авторизованный |
| POST | `/api/v1/auth/logout` | Выход (инвалидация refresh) | Авторизованный |
| GET | `/api/v1/auth/me` | Текущий пользователь | Авторизованный |
| PUT | `/api/v1/auth/me` | Обновление профиля | Авторизованный |
| PUT | `/api/v1/auth/password` | Смена пароля | Авторизованный |
| POST | `/api/v1/auth/link-telegram` | Привязка Telegram-аккаунта | Авторизованный |

### 2.2 Услуги

| Метод | Путь | Описание | Роль |
|-------|------|----------|------|
| GET | `/api/v1/categories` | Список категорий | Клиент |
| GET | `/api/v1/services` | Список услуг (фильтр по категории) | Клиент |
| GET | `/api/v1/services/{id}` | Детали услуги | Клиент |
| POST | `/api/v1/admin/services` | Создание услуги | Админ |
| PUT | `/api/v1/admin/services/{id}` | Редактирование услуги | Админ |
| DELETE | `/api/v1/admin/services/{id}` | Удаление услуги | Админ |
| GET | `/api/v1/admin/categories` | Список категорий (все) | Админ |
| POST | `/api/v1/admin/categories` | Создание категории | Админ |
| PUT | `/api/v1/admin/categories/{id}` | Редактирование категории | Админ |
| DELETE | `/api/v1/admin/categories/{id}` | Удаление категории | Админ |

### 2.3 Сотрудники

| Метод | Путь | Описание | Роль |
|-------|------|----------|------|
| GET | `/api/v1/barbers` | Список сотрудников (для выбора при записи) | Клиент |
| GET | `/api/v1/barbers/{id}` | Профиль сотрудника + его услуги | Клиент |
| GET | `/api/v1/barbers/{id}/schedule` | Расписание на период | Клиент |
| GET | `/api/v1/admin/staff` | Список всех сотрудников | Админ |
| POST | `/api/v1/admin/staff` | Добавление сотрудника | Админ |
| PUT | `/api/v1/admin/staff/{id}` | Редактирование сотрудника | Админ |
| DELETE | `/api/v1/admin/staff/{id}` | Удаление сотрудника | Админ |
| PUT | `/api/v1/admin/staff/{id}/services` | Назначение услуг сотруднику | Админ |

### 2.4 Рабочее время и буфер

| Метод | Путь | Описание | Роль |
|-------|------|----------|------|
| GET | `/api/v1/barbers/{id}/working-hours` | Рабочие часы сотрудника | Клиент |
| GET | `/api/v1/barbers/{id}/available-slots?date=&service_id=` | Свободные слоты | Клиент |
| PUT | `/api/v1/barber/working-hours` | Своё рабочее время | Сотрудник |
| GET | `/api/v1/admin/buffer-settings` | Текущие настройки буфера | Админ |
| PUT | `/api/v1/admin/buffer-settings` | Изменение глобального буфера | Админ |
| PUT | `/api/v1/admin/buffer-settings/{barber_id}` | Буфер для конкретного сотрудника | Админ |

### 2.5 Записи

| Метод | Путь | Описание | Роль |
|-------|------|----------|------|
| POST | `/api/v1/appointments` | Создание записи | Клиент |
| GET | `/api/v1/appointments/my` | Мои записи (предстоящие + прошедшие) | Клиент |
| GET | `/api/v1/appointments/my?status=upcoming` | Только предстоящие | Клиент |
| GET | `/api/v1/appointments/my?status=past` | Только прошедшие | Клиент |
| DELETE | `/api/v1/appointments/{id}` | Отмена записи (за 1ч+) | Клиент |
| GET | `/api/v1/barber/appointments` | Моё расписание (день/неделя) | Сотрудник |
| PUT | `/api/v1/barber/appointments/{id}/confirm` | Подтверждение записи | Сотрудник |
| PUT | `/api/v1/barber/appointments/{id}/reject` | Отклонение записи | Сотрудник |
| PUT | `/api/v1/barber/appointments/{id}/complete` | Завершение записи | Сотрудник |
| GET | `/api/v1/admin/appointments` | Все записи за период (фильтры) | Админ |
| GET | `/api/v1/admin/appointments/{id}` | Детали записи | Админ |

### 2.6 Заметки сотрудника

| Метод | Путь | Описание | Роль |
|-------|------|----------|------|
| GET | `/api/v1/barber/notes?client_id=` | Заметки о клиенте | Сотрудник |
| POST | `/api/v1/barber/notes` | Создание заметки | Сотрудник |
| PUT | `/api/v1/barber/notes/{id}` | Редактирование заметки | Сотрудник |
| DELETE | `/api/v1/barber/notes/{id}` | Удаление заметки | Сотрудник |

### 2.7 Клиенты (для админа и сотрудника)

| Метод | Путь | Описание | Роль |
|-------|------|----------|------|
| GET | `/api/v1/admin/clients` | Список клиентов | Админ |
| GET | `/api/v1/admin/clients/{id}` | Профиль клиента + история | Админ |
| GET | `/api/v1/barber/clients/{id}/history` | История клиента | Сотрудник |

### 2.8 Уведомления

| Метод | Путь | Описание | Роль |
|-------|------|----------|------|
| GET | `/api/v1/notifications` | Список уведомлений пользователя | Авторизованный |
| PUT | `/api/v1/notifications/{id}/read` | Пометить как прочитанное | Авторизованный |
| GET | `/api/v1/admin/notifications/log` | Лог отправленных уведомлений | Админ |

### 2.9 Настройки системы

| Метод | Путь | Описание | Роль |
|-------|------|----------|------|
| GET | `/api/v1/admin/settings` | Текущие настройки | Админ |
| PUT | `/api/v1/admin/settings` | Обновление настроек | Админ |

**Настройки включают:**
- Рабочие часы салона по умолчанию
- Политика отмены (минуты до начала)
- Текст напоминания
- Включение/выключение подтверждения записи сотрудником
- SMTP-настройки (не пароль — только конфигурация)

---

## 3. Структура фронтенда

### 3.1 Общая архитектура

```
frontend/
  src/
    api/              # API-клиент (axios/fetch wrapper)
    auth/             # Контекст аутентификации, хуки
    components/       # Переиспользуемые компоненты
    features/         # Фичи по модулям
      auth/           # Логин, регистрация
      services/       # Каталог услуг
      appointments/   # Записи клиента
      barber/         # Панель сотрудника
      admin/          # Админ-панель
    layouts/          # Layout-компоненты (ClientLayout, BarberLayout, AdminLayout)
    pages/            # Страницы (роутинг)
    styles/           # Глобальные стили, тема
    utils/            # Утилиты (форматирование дат, валидация)
```

### 3.2 Страницы и компоненты

#### Клиентские страницы

| Страница | Маршрут | Компоненты | API |
|----------|---------|------------|-----|
| Главная | `/` | HeroBanner, ServiceCategoriesPreview, CTAButton | `GET /categories`, `GET /services` |
| Услуги | `/services` | ServiceCategoryList, ServiceCard | `GET /categories`, `GET /services` |
| Детали услуги | `/services/:id` | ServiceDetail, BarbersList | `GET /services/:id`, `GET /barbers` |
| Выбор мастера | `/booking/step1` | BarberCard (опциональный выбор) | `GET /barbers` |
| Выбор даты/времени | `/booking/step2` | CalendarWidget, TimeSlotGrid | `GET /barbers/:id/available-slots` |
| Подтверждение | `/booking/step3` | BookingSummary, ConfirmButton | `POST /appointments` |
| Мои записи | `/appointments` | AppointmentList, AppointmentCard | `GET /appointments/my` |
| История | `/appointments/history` | HistoryList, HistoryCard | `GET /appointments/my?status=past` |
| Регистрация | `/register` | RegisterForm | `POST /auth/register` |
| Вход | `/login` | LoginForm | `POST /auth/login` |
| Профиль | `/profile` | ProfileForm | `GET /auth/me`, `PUT /auth/me` |

#### Панель сотрудника (барбера)

| Страница | Маршрут | Компоненты | API |
|----------|---------|------------|-----|
| Расписание (день) | `/barber/schedule` | DayView, AppointmentSlot | `GET /barber/appointments` |
| Расписание (неделя) | `/barber/schedule/week` | WeekView, DayColumn | `GET /barber/appointments` |
| Детали записи | `/barber/appointments/:id` | AppointmentDetail, Actions | `GET /barber/appointments/:id` |
| Заметки о клиенте | `/barber/notes` | NotesList, NoteForm | `GET /barber/notes`, `POST /barber/notes` |
| Мои часы | `/barber/hours` | WorkingHoursForm | `GET /barber/working-hours`, `PUT /barber/working-hours` |

#### Админ-панель

| Страница | Маршрут | Компоненты | API |
|----------|---------|------------|-----|
| Дашборд | `/admin` | StatsCards, RecentAppointments | `GET /admin/appointments` |
| Услуги | `/admin/services` | ServiceTable, ServiceFormModal | `GET/POST/PUT/DELETE /admin/services` |
| Категории | `/admin/categories` | CategoryTable, CategoryFormModal | `GET/POST/PUT/DELETE /admin/categories` |
| Сотрудники | `/admin/staff` | StaffTable, StaffFormModal | `GET/POST/PUT/DELETE /admin/staff` |
| Записи | `/admin/appointments` | AppointmentsTable, Filters | `GET /admin/appointments` |
| Клиенты | `/admin/clients` | ClientsTable, ClientProfile | `GET /admin/clients`, `GET /admin/clients/:id` |
| Настройки | `/admin/settings` | BufferSettings, GeneralSettings | `GET/PUT /admin/settings` |
| Настройка буфера | `/admin/settings/buffer` | BufferForm, PerBarberBuffer | `GET/PUT /admin/buffer-settings` |

### 3.3 Переиспользуемые компоненты

| Компонент | Описание |
|-----------|----------|
| `Button` | Кнопка с вариантами (primary, secondary, danger) |
| `Modal` | Модальное окно |
| `Toast` | Всплывающие уведомления |
| `Calendar` | Выбор даты (кастомный или библиотека) |
| `TimeSlotGrid` | Сетка временных слотов |
| `AppointmentCard` | Карточка записи |
| `ServiceCard` | Карточка услуги |
| `BarberCard` | Карточка сотрудника |
| `DataTable` | Таблица с сортировкой/фильтрацией (админ) |
| `Skeleton` | Скелетон загрузки |
| `EmptyState` | Состояние пустого списка |
| `StatusBadge` | Бейдж статуса записи |
| `ThemeToggle` | Переключатель светлой/тёмной темы |
| `ProtectedRoute` | Защита маршрута по роли |

---

## 4. Потоки данных — ключевые сценарии

### 4.1 Запись клиента

```mermaid
sequenceDiagram
    actor Client
    participant FE as Frontend
    participant API as FastAPI
    participant DB as PostgreSQL
    participant TG as Telegram Bot

    Client->>FE: Выбирает услугу
    FE->>API: GET /services
    API->>DB: SELECT services
    DB-->>API: services list
    API-->>FE: services JSON

    Client->>FE: Опционально выбирает мастера
    FE->>API: GET /barbers
    API->>DB: SELECT users JOIN staff_services
    API-->>FE: barbers JSON

    Client->>FE: Выбирает дату
    FE->>API: GET /barbers/:id/available-slots?date=&service_id=
    API->>DB: SELECT working_hours WHERE user_id=:id AND day_of_week=:dow
    API->>DB: SELECT appointments WHERE barber_id=:id AND date=:date
    API->>DB: SELECT buffer_settings WHERE user_id=:id OR user_id IS NULL
    API->>API: Рассчитать свободные слоты (учесть буфер)
    API-->>FE: available_slots JSON

    Client->>FE: Выбирает слот и подтверждает
    FE->>API: POST /appointments {service_id, barber_id, date, start_time}
    API->>API: Валидация: слот свободен, буфер соблюдён
    API->>DB: INSERT INTO appointments
    API->>TG: Уведомление мастеру: "Новая запись от ..."
    API->>TG: Уведомление клиенту: "Вы записаны на ..."
    API-->>FE: appointment JSON (status: pending)
    FE-->>Client: Экран подтверждения
```

### 4.2 Отмена записи клиентом

```mermaid
sequenceDiagram
    actor Client
    participant FE as Frontend
    participant API as FastAPI
    participant DB as PostgreSQL
    participant TG as Telegram Bot

    Client->>FE: Нажимает «Отменить запись»
    FE->>FE: Проверка: до начала > 1 часа?
    alt До начала > 1 часа
        FE->>API: DELETE /appointments/:id
        API->>DB: SELECT appointments WHERE id=:id AND client_id=:user_id
        API->>API: Проверка: статус != cancelled, время > now + 1h
        API->>DB: UPDATE appointments SET status='cancelled'
        API->>TG: Уведомление мастеру: "Запись отменена клиентом ..."
        API->>TG: Уведомление клиенту: "Запись отменена"
        API-->>FE: success
        FE-->>Client: Запись отменена
    else До начала < 1 часа
        FE-->>Client: Ошибка: нельзя отменить позже чем за 1 час
    end
```

### 4.3 Подтверждение записи сотрудником

```mermaid
sequenceDiagram
    actor Barber
    participant FE as Frontend
    participant API as FastAPI
    participant DB as PostgreSQL
    participant TG as Telegram Bot

    Barber->>FE: Открывает расписание, видит запись со статусом pending
    FE->>API: GET /barber/appointments?date=today
    API->>DB: SELECT appointments JOIN users JOIN services
    API-->>FE: appointments JSON

    Barber->>FE: Нажимает «Подтвердить»
    FE->>API: PUT /barber/appointments/:id/confirm
    API->>DB: UPDATE appointments SET status='confirmed'
    API->>TG: Уведомление клиенту: "Ваша запись подтверждена"
    API-->>FE: success
    FE-->>Barber: Статус обновлён
```

### 4.4 Управление услугами администратором

```mermaid
sequenceDiagram
    actor Admin
    participant FE as Frontend
    participant API as FastAPI
    participant DB as PostgreSQL

    Admin->>FE: Открывает раздел «Услуги»
    FE->>API: GET /admin/services
    API-->>FE: services JSON

    Admin->>FE: Добавляет новую услугу
    FE->>API: POST /admin/services {name, category_id, duration, price}
    API->>API: Валидация данных
    API->>DB: INSERT INTO services
    API-->>FE: service JSON
    FE-->>Admin: Услуга добавлена

    Admin->>FE: Редактирует длительность
    FE->>API: PUT /admin/services/:id {duration_minutes: 45}
    API->>DB: UPDATE services SET duration_minutes=45
    API-->>FE: success

    Admin->>FE: Удаляет услугу
    FE->>FE: Подтверждение удаления
    FE->>API: DELETE /admin/services/:id
    API->>DB: UPDATE services SET is_active=false (мягкое удаление)
    API-->>FE: success
```

---

## 5. План безопасности

### 5.1 Аутентификация и авторизация

- **Пароли**: хэширование bcrypt (cost factor 12), никогда не хранить в открытом виде
- **JWT**: две пары токенов
  - Access token: 30 минут, хранится в памяти (не localStorage для защиты от XSS)
  - Refresh token: 7 дней, httpOnly cookie
- **RBAC**: декоратор `@require_role("admin")` на каждом эндпоинте
- **Инвалидация**: таблица `revoked_tokens` для принудительного отзыва токенов

### 5.2 Защита API

- **CORS**: whitelist доменов фронтенда, credentials: true
- **Rate limiting**: slowapi (100 req/min для обычных, 10 req/min для auth endpoints)
- **Валидация входных данных**: Pydantic модели на всех входах
- **SQL-инъекции**: SQLAlchemy ORM (parameterized queries)
- **XSS**: React автоматически экранирует, + Content-Security-Policy header

### 5.3 Хранение данных

- **Персональные данные**: на территории РФ (Яндекс.Облако или Timeweb Cloud)
- **Шифрование**: TLS 1.3 для транспорта, опционально pgcrypto для чувствительных полей
- **Бэкапы**: ежедневные автоматические бэкапы PostgreSQL, хранение 30 дней
- **Логи**: без персональных данных, IP анонимизированы

### 5.4 Безопасность фронтенда

- **JWT в памяти**: access token в React state, не в localStorage
- **Refresh через httpOnly cookie**: защита от XSS-кражи токена
- **CSP-заголовки**:限制 script-src, style-src
- **HTTPS**: обязательный на продакшене

### 5.5 Telegram Bot

- **Токен бота**: переменная окружения, не в коде
- **Webhook**: HTTPS, валидация подписи запросов
- **Данные**: bot отправляет только ID записи, имя мастера/клиента, дату/время. Нет ПДн сверх необходимого

### 5.6 PWA-безопасность

- **Service Worker**: только кэширование статики, не API-запросов
- **HTTPS**: обязателен для PWA
- **Манифест**: валидный, с иконками и настройками

---

## 6. План поэтапной реализации

### Этап 1 — MVP (Минимально жизнеспособный продукт)

**Бэкенд:**
- [ ] Инициализация проекта FastAPI, настройка SQLite → PostgreSQL
- [ ] Миграции Alembic: создание всех таблиц
- [ ] Модели SQLAlchemy: все сущности
- [ ] Авторизация: register, login, refresh, JWT
- [ ] CRUD услуг и категорий (админ)
- [ ] CRUD сотрудников + назначение услуг (админ)
- [ ] Рабочее время сотрудника
- [ ] Расчёт доступных слотов (с учётом буфера)
- [ ] CRUD записей (клиент создаёт/отменяет, сотрудник подтверждает/завершает)
- [ ] RBAC middleware

**Фронтенд:**
- [ ] Инициализация React + Vite + Tailwind
- [ ] Роутинг (React Router v6)
- [ ] Auth context + JWT-хранилище
- [ ] Страница логина/регистрации
- [ ] Каталог услуг
- [ ] Мастера → выбор слота → подтверждение записи
- [ ] Мои записи (клиент)
- [ ] Расписание сотрудника (день)
- [ ] Базовая админ-панель: услуги, сотрудники, записи

**Результат:** полностью рабочая запись с 3 ролями, без уведомлений и PWA.

### Этап 2 — Уведомления и UX

**Бэкенд:**
- [ ] Telegram Bot: уведомления о создании/отмене/подтверждении
- [ ] Напоминание за 1 час до записи (APScheduler / cron job)
- [ ] Email-уведомления как fallback
- [ ] Внутренние заметки сотрудника

**Фронтенд:**
- [ ] Тёмная/светлая тема (для сотрудников и админа)
- [ ] Mobile-first: оптимизация всех страниц под мобильные
- [ ] История посещений с суммами
- [ ] Профиль клиента (редактирование)

### Этап 3 — PWA и продакшен

**Фронтенд:**
- [ ] Service Worker + манифест PWA
- [ ] Установка на домашний экран
- [ ] Push-уведомления (через Service Worker)

**Инфраструктура:**
- [ ] Docker-compose для development и production
- [ ] nginx reverse proxy + SSL
- [ ] Деплой на Яндекс.Облако / Timeweb Cloud
- [ ] PostgreSQL с бэкапами
- [ ] CI/CD (GitHub Actions)

### Этап 4 — Расширенный функционал

- [ ] Онлайн-оплата (ЮKassa / Тинькофф)
- [ ] Программа лояльности (скидки, абонементы)
- [ ] Мульти-салон (несколько филиалов)
- [ ] Аналитика для админа (выручка, загрузка мастеров, популярные услуги)
- [ ] Интеграция с 2ГИС / Яндекс.Карты
- [ ] Клиентский чат с сотрудником

---

## 7. Структура репозитория

```
Parikhmaherskay/
  backend/
    app/
      __init__.py
      main.py               # FastAPI app factory
      config.py             # Settings (pydantic-settings)
      database.py           # SQLAlchemy engine, session
      dependencies.py       # Auth, role checks
      models/               # SQLAlchemy models
        user.py
        service.py
        appointment.py
        working_hours.py
        buffer.py
        note.py
      schemas/              # Pydantic schemas
        auth.py
        user.py
        service.py
        appointment.py
      routers/              # API routers
        auth.py
        services.py
        barbers.py
        appointments.py
        admin.py
        notes.py
      services/             # Business logic
        auth.py
        appointment.py
        slot_calculator.py
        notification.py
      utils/
        jwt.py
        password.py
        telegram.py
    alembic/                # Миграции
    alembic.ini
    requirements.txt
    Dockerfile
  frontend/
    src/
      api/
      auth/
      components/
      features/
      layouts/
      pages/
      styles/
      utils/
    public/
    index.html
    vite.config.ts
    tailwind.config.js
    tsconfig.json
    package.json
    Dockerfile
  docs/
    architecture.md         # Этот файл
    api-spec.yaml           # OpenAPI спецификация (авто)
  docker-compose.yml
  .env.example
  README.md
```

---

## 8. Ключевые решения архитектуры

| Решение | Альтернатива | Обоснование |
|---------|-------------|-------------|
| SQLite для MVP → PostgreSQL | Сразу PostgreSQL | Ускорение разработки MVP, простая миграция |
| JWT access+refresh в памяти | localStorage | Защита от XSS |
| Буферная таблица отдельная | Колонка в appointments | Гибкость: глобальный + персональный буфер |
| Мягкое удаление услуг | Hard delete | Сохранение истории записей |
| Telegram Bot + email | Только email | Telegram быстрее и удобнее для российской аудитории |
| FastAPI + SQLAlchemy | Django REST | Производительность, async, автодокументация |
| React + Vite | Next.js | SPA достаточно, SSR не нужен для записи |
| Миграции Alembic | Ручные SQL | Версионирование схемы, воспроизводимость |
