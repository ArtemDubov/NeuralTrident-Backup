"""
Миграция: добавляет колонки front_lang и back_lang в таблицу cards,
если их ещё нет. Заполняет существующие записи значением 'ru'.
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "dev.db")


def migrate():
    if not os.path.exists(DB_PATH):
        print(f"[MIGRATE] Database not found at {DB_PATH}, skipping.")
        return

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Проверяем какие колонки уже есть
    cursor.execute("PRAGMA table_info(cards)")
    columns = {row[1] for row in cursor.fetchall()}

    if "front_lang" not in columns:
        cursor.execute("ALTER TABLE cards ADD COLUMN front_lang VARCHAR(10) DEFAULT 'ru'")
        print("[MIGRATE] Added column: front_lang")
    else:
        print("[MIGRATE] Column front_lang already exists.")

    if "back_lang" not in columns:
        cursor.execute("ALTER TABLE cards ADD COLUMN back_lang VARCHAR(10) DEFAULT 'ru'")
        print("[MIGRATE] Added column: back_lang")
    else:
        print("[MIGRATE] Column back_lang already exists.")

    # Обновляем NULL значения на 'ru'
    cursor.execute("UPDATE cards SET front_lang = 'ru' WHERE front_lang IS NULL")
    cursor.execute("UPDATE cards SET back_lang = 'ru' WHERE back_lang IS NULL")
    conn.commit()

    updated = cursor.execute("SELECT COUNT(*) FROM cards WHERE front_lang = 'ru'").fetchone()[0]
    print(f"[MIGRATE] {updated} cards have lang set to 'ru'.")

    conn.close()
    print("[MIGRATE] Language columns migration complete.")


if __name__ == "__main__":
    migrate()
