"""
Миграция: добавление полей настроек воспроизведения в таблицу cards.
Запуск: python migrate_add_card_play_settings.py
"""
import sqlite3
import os

# Путь к БД — ищем dev.db или neuraltrident.db
BASE_DIR = os.path.dirname(__file__)
DB_PATH = os.path.join(BASE_DIR, "dev.db")
if not os.path.exists(DB_PATH):
    DB_PATH = os.path.join(BASE_DIR, "neuraltrident.db")

def migrate():
    if not os.path.exists(DB_PATH):
        print(f"БД не найдена по пути {DB_PATH}. Сначала запустите сервер.")
        return

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Проверяем, есть ли уже колонка
    cursor.execute("PRAGMA table_info(cards)")
    columns = [row[1] for row in cursor.fetchall()]

    columns_to_add = {
        "auto_play_enabled": "BOOLEAN DEFAULT 0",
        "play_front": "BOOLEAN DEFAULT 1",
        "play_back": "BOOLEAN DEFAULT 1",
    }

    added = False
    for col_name, col_type in columns_to_add.items():
        if col_name not in columns:
            sql = f"ALTER TABLE cards ADD COLUMN {col_name} {col_type}"
            cursor.execute(sql)
            print(f"✅ Добавлена колонка: {col_name}")
            added = True
        else:
            print(f"⏭️ Колонка {col_name} уже существует")

    if added:
        conn.commit()
        print("✅ Миграция применена!")
    else:
        print("Нечего мигрировать.")

    conn.close()

if __name__ == "__main__":
    migrate()
