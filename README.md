# 🎓 NeuralTrident

**Веб-приложение для тренировки памяти и обучения с использованием флеш-карточек**

---

## 📋 Описание

NeuralTrident — это современное веб-приложение для создания, хранения и изучения учебных материалов с помощью карточек (flashcards). Поддерживает различные режимы тренировок, включая интервальные повторения по алгоритму SM-2.

### Особенности

- ✅ **Аутентификация** — регистрация, вход, JWT токены (Access + Refresh)
- ✅ **CRUD наборов и карточек** — создание, редактирование, удаление
- ✅ **Режимы тренировок** — Practice, Quiz, Sprint, Интервальные повторения
- ✅ **Режим гостя** — тестирование без регистрации
- ✅ **Импорт/экспорт** — CSV, JSON, TXT (в разработке)
- ✅ **Стартовые наборы** — Английский (100 слов), Испанский (50 слов)

---

## 🚀 Быстрый старт

### Требования

- **Python 3.11+**
- **Node.js 18+**

### Первый запуск

#### 1. Бэкенд (Python)

```bash
cd python-backend
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
```

#### 2. Фронтенд (Node.js)

```bash
cd client
npm install
```

### Обычный запуск

Откройте **две консоли**:

**Консоль 1 — Бэкенд:**
```bash
cd python-backend
venv\Scripts\activate
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8081
```

**Консоль 2 — Фронтенд:**
```bash
cd client
npm start
```

### Доступ

| Сервис | URL |
|--------|-----|
| Фронтенд | http://localhost:3000 |
| Бэкенд API | http://localhost:8081 |
| Swagger UI | http://localhost:8081/docs |
| ReDoc | http://localhost:8081/redoc |

---

## 📁 Структура проекта

```
NeuralTridentPython/
│
├── 📁 python-backend/          # Бэкенд на FastAPI
│   ├── 📁 app/
│   │   ├── 📁 api/             # API роуты
│   │   ├── 📁 core/            # Ядро (config, security, database)
│   │   ├── 📁 models/          # SQLAlchemy модели
│   │   ├── 📁 schemas/         # Pydantic схемы
│   │   ├── 📁 services/        # Бизнес-логика
│   │   ├── 📁 data/            # Стартовые данные
│   │   └── main.py             # Точка входа
│   ├── requirements.txt
│   ├── .env
│   └── ЗАПУСК.bat
│
├── 📁 client/                  # Фронтенд на React
│   ├── 📁 public/
│   ├── 📁 src/
│   │   ├── 📁 components/      # Компоненты
│   │   ├── 📁 features/        # Функциональные модули
│   │   ├── 📁 pages/           # Страницы
│   │   ├── 📁 shared/          # Общие утилиты
│   │   ├── 📁 contexts/        # React контексты
│   │   └── App.js              # Главный компонент
│   └── package.json
│
├── запуск.txt                  # Инструкция по запуску
├── ОПРОСНИК_НОВЫЙ_ПРОЕКТ.md    # Требования проекта
└── ПЛАН_РАЗРАБОТКИ.md          # План разработки
```

---

## 🔧 Технологический стек

### Бэкенд

| Технология | Назначение |
|------------|------------|
| **FastAPI** | Веб-фреймворк |
| **SQLAlchemy** | ORM для работы с БД |
| **SQLite** | База данных |
| **Pydantic** | Валидация данных |
| **Passlib + bcrypt** | Хеширование паролей |
| **Python-JOSE** | JWT токены |
| **Uvicorn** | ASGI сервер |

### Фронтенд

| Технология | Назначение |
|------------|------------|
| **React 19** | UI библиотека |
| **React Router** | Роутинг |
| **Axios** | HTTP клиент |
| **TanStack Query** | Работа с серверными данными |
| **Zustand** | Управление состоянием |

---

## 📊 API Endpoints

### Аутентификация

| Метод | Endpoint | Описание |
|-------|----------|----------|
| POST | `/api/auth/register` | Регистрация |
| POST | `/api/auth/login` | Вход |
| POST | `/api/auth/refresh` | Обновление токена |
| POST | `/api/auth/logout` | Выход |
| GET | `/api/auth/me` | Данные пользователя |

### Наборы карточек

| Метод | Endpoint | Описание |
|-------|----------|----------|
| GET | `/api/card-sets` | Список наборов |
| POST | `/api/card-sets` | Создать набор |
| GET | `/api/card-sets/:id` | Получить набор |
| PUT | `/api/card-sets/:id` | Обновить набор |
| DELETE | `/api/card-sets/:id` | Удалить набор |
| GET | `/api/card-sets/:id/cards` | Карточки набора |
| POST | `/api/card-sets/:id/cards` | Добавить карточку |
| POST | `/api/card-sets/:id/cards/batch` | Массовое добавление |
| PUT | `/api/card-sets/cards/:id` | Обновить карточку |
| DELETE | `/api/card-sets/cards/:id` | Удалить карточку |

### Тренировки

| Метод | Endpoint | Описание |
|-------|----------|----------|
| POST | `/api/training/sessions` | Создать сессию |
| GET | `/api/training/sessions/:id` | Получить сессию |
| POST | `/api/training/sessions/:id/answer` | Отправить ответ |
| POST | `/api/training/sessions/:id/complete` | Завершить сессию |
| GET | `/api/training/interval-repeat/cards` | Карточки для повторения |
| POST | `/api/training/interval-repeat/answer` | Ответ для повторения |
| GET | `/api/training/interval-repeat/status` | Статус повторения |

### Гость

| Метод | Endpoint | Описание |
|-------|----------|----------|
| GET | `/api/guest/sets` | Публичные наборы |
| GET | `/api/guest/sets/:id` | Набор для гостя |
| POST | `/api/guest/sessions` | Создать сессию |
| POST | `/api/guest/sessions/:id/complete` | Завершить сессию |

---

## 📦 Стартовые данные

После первого запуска бэкенда автоматически создаются:

1. **Английский — Топ 100 слов** (99 карточек)
2. **Испанский — Топ 50 слов** (50 карточек)

Эти наборы доступны всем пользователям (публичные).

---

## 🧪 Тестирование

### Swagger UI

Откройте http://localhost:8081/docs для интерактивной документации API.

### Тестовый сценарий

1. Зарегистрируйтесь: `POST /api/auth/register`
2. Войдите: `POST /api/auth/login`
3. Получите наборы: `GET /api/card-sets`
4. Создайте сессию: `POST /api/training/sessions`

---

## 📝 План разработки

### MVP 1 (✅ Завершено)

- [x] Аутентификация (JWT Access + Refresh)
- [x] CRUD наборов и карточек
- [x] Режим гостя
- [x] Стартовые наборы
- [x] Тренировки (Practice, Quiz, Sprint)
- [x] Интервальные повторения (SM-2)

### MVP 2 (В планах)

- [ ] Профиль пользователя
- [ ] Статистика (5 метрик)
- [ ] Дашборды с графиками
- [ ] Прогнозы обучения

### MVP 3 (В планах)

- [ ] 2 темы дизайна (Минимализм + Игровая)
- [ ] Настройка цветов
- [ ] Друзья

### MVP 4 (В планах)

- [ ] Spanish Trainer (10 уроков, ~750 слов)

### MVP 5 (В планах)

- [ ] Геймификация
- [ ] Премиум функции
- [ ] Оптимизация

---

## 🔐 Безопасность

- **Пароли** — хешируются алгоритмом bcrypt
- **JWT токены** — Access (30 мин) + Refresh (7 дней)
- **CORS** — настроен для localhost:3000
- **Валидация** — Pydantic схемы для всех запросов

---

## 📄 Лицензия

Проект создан для учебных целей.

---

## 👥 Авторы

- **Артём Дубов** — Fullstack разработка

---

## 📞 Поддержка

Вопросы и предложения: создайте issue в репозитории.

---

**NeuralTrident v1.0.0 — MVP 1 ✅**
