"""
Миграция: Добавление полей медиа в таблицу cards

Новые поля:
- front_image, front_audio, front_video - медиа для лицевой стороны
- back_image, back_audio, back_video - медиа для обратной стороны
- auto_play_enabled - автовоспроизведение
- play_front - проигрывать лицевую сторону
- play_back - проигрывать обратную сторону
"""

import sqlite3
from pathlib import Path

# Путь к базе данных (может быть в app/ или в корне проекта)
POSSIBLE_DB_PATHS = [
    Path(__file__).parent / "dev.db",
    Path(__file__).parent / "neuraltrident.db",
    Path(__file__).parent.parent / "dev.db",
    Path(__file__).parent.parent / "neuraltrident.db",
]


def find_db():
    """Поиск файла БД."""
    for path in POSSIBLE_DB_PATHS:
        if path.exists():
            return path
    return None


def migrate():
    """Выполнение миграции."""
    db_path = find_db()

    if not db_path:
        print("База данных не найдена! Запустите сервер для её создания.")
        return

    print(f"Подключение к базе данных: {db_path}")
    print(f"Полный путь: {db_path.absolute()}")

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    try:
        # Проверяем, существует ли таблица cards
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='cards'")
        if not cursor.fetchone():
            print("Таблица cards не найдена!")
            return

        # Проверяем, есть ли уже новые колонки
        cursor.execute("PRAGMA table_info(cards)")
        columns = [col[1] for col in cursor.fetchall()]

        # Список новых колонок для добавления
        new_columns = {
            'front_image': 'TEXT',
            'front_audio': 'TEXT',
            'front_video': 'TEXT',
            'back_image': 'TEXT',
            'back_audio': 'TEXT',
            'back_video': 'TEXT',
            'auto_play_enabled': 'BOOLEAN DEFAULT 0',
            'play_front': 'BOOLEAN DEFAULT 1',
            'play_back': 'BOOLEAN DEFAULT 1',
        }

        # Добавляем недостающие колонки
        for column_name, column_type in new_columns.items():
            if column_name not in columns:
                print(f"Добавление колонки: {column_name}")
                cursor.execute(f"ALTER TABLE cards ADD COLUMN {column_name} {column_type}")
            else:
                print(f"Колонка уже существует: {column_name}")

        conn.commit()
        print("✅ Миграция успешно завершена!")

    except Exception as e:
        conn.rollback()
        print(f"❌ Ошибка при выполнении миграции: {e}")
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    migrate()
