# Speech & Translation Module

Модуль для работы с речью и переводом текста, интегрированный в проект NeuralTrident.

## Функционал

### 1. Запись аудио с микрофона (AudioRecorder)
- Использует браузерный MediaRecorder API
- Запись в формате WAV
- Таймер записи
- Возможность перезаписи

### 2. Загрузка аудиофайлов (AudioUploader)
- Загрузка готовых аудиофайлов (MP3, WAV, OGG)
- Максимальный размер: 50 MB
- Предпросмотр с аудиоплеером

### 3. Распознавание речи (SpeechToText / STT)
- Модель: Whisper large-v3 (faster-whisper)
- Режим: CPU int8 (квантование)
- Автоопределение языка
- Поддержка множества языков

### 4. Синтез речи (TextToSpeech / TTS)
- Библиотека: gTTS (Google Text-to-Speech)
- Поддерживаемые языки:
  - Русский (ru)
  - English (en)
  - Deutsch (de)
  - Français (fr)
  - Español (es)
  - Italiano (it)
  - 中文 (zh-CN)
  - 日本語 (ja)

### 5. Перевод текста (TextTranslator)
- Библиотека: deep-translator (Google Translate)
- Автоопределение исходного языка
- Те же языки, что и для TTS

## Backend API

### Эндпоинты

| Метод | Путь | Описание |
|-------|------|----------|
| POST | `/api/speech/transcribe` | Распознавание речи (STT) |
| POST | `/api/speech/translate` | Перевод текста |
| POST | `/api/speech/speak` | Синтез речи (TTS) |
| POST | `/api/speech/speak-and-play` | TTS с воспроизведением на сервере |

### Требования

Все эндпоинты требуют JWT-аутентификации.

## Frontend Components

### SpeechPanel
Главный компонент, объединяющий все функции:
- 5 вкладок: Запись, Загрузка, STT, TTS, Перевод
- Сворачиваемый интерфейс
- Автоматическое переключение после записи на STT

### Отдельные компоненты
- `AudioRecorder` - запись с микрофона
- `AudioUploader` - загрузка файлов
- `SpeechToText` - распознавание
- `TextToSpeech` - синтез
- `TextTranslator` - перевод

## Интеграция

### В MediaUploader
Добавлены две кнопки для аудио:
- **Микрофон** (faMicrophone) - запись с устройства
- **Динамик** (faVolumeHigh) - загрузка файла

### В EditCardModal
Добавлен SpeechPanel внизу модалки для:
- Записи/загрузки аудио для карточек
- Распознавания речи в текст карточки
- Озвучки текста карточки
- Перевода текста

## Установка зависимостей

```bash
cd python-backend
pip install -r requirements.txt
```

Новые зависимости:
- `faster-whisper==1.2.1`
- `gTTS==2.5.4`
- `deep-translator==1.11.4`
- `pygame==2.6.1`

## Примеры использования

### Распознавание аудио

```javascript
import { transcribeAudio } from '../features/speech/api/speechApi';

const result = await transcribeAudio(audioFile);
console.log(result.text); // Распознанный текст
console.log(result.language); // Определённый язык
```

### Перевод текста

```javascript
import { translateText } from '../features/speech/api/speechApi';

const result = await translateText("Hello world", "ru");
console.log(result.translated_text); // "Привет мир"
console.log(result.source_lang); // "en"
```

### Синтез речи

```javascript
import { textToSpeech, getTtsAudioUrl } from '../features/speech/api/speechApi';

const result = await textToSpeech("Привет мир", "ru");
const audioUrl = getTtsAudioUrl(result.audio_url);
// Воспроизвести audioUrl через <audio> элемент
```

## Архитектура

```
features/speech/
├── api/
│   └── speechApi.js          # API вызовы к backend
├── components/
│   ├── AudioRecorder.jsx     # Запись с микрофона
│   ├── AudioUploader.jsx     # Загрузка аудиофайлов
│   ├── SpeechToText.jsx      # STT компонент
│   ├── TextToSpeech.jsx      # TTS компонент
│   ├── TextTranslator.jsx    # Перевод текста
│   └── SpeechPanel.jsx       # Главная панель (все вкладки)
└── index.js                  # Экспорты

python-backend/app/api/
└── speech.py                 # Backend API (STT, TTS, Translation)
```

## Отличия от SpeechConverter

В отличие от отдельного проекта SpeechConverter, здесь функционал интегрирован в основное приложение:
- Нет отдельного веб-интерфейса - всё встроено в карточки
- Используются те же стили и тема оформления
- JWT-аутентификация вместо открытого доступа
- Модель Whisper загружается один раз при первом запросе
- TTS файлы сохраняются в `/media/tts/` и доступны через статический сервер
