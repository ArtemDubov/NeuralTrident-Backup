"""
Миграция: добавляем колонку position в таблицу cards
для поддержки drag & drop и вставки между карточками
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "dev.db")


def migrate():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Проверяем, существует ли колонка
    cursor.execute("PRAGMA table_info(cards)")
    columns = cursor.fetchall()
    has_position = any(c[1] == "position" for c in columns)

    if has_position:
        print("Колонка position уже существует")
        conn.close()
        return

    print("Добавляем колонку position...")
    cursor.execute("ALTER TABLE cards ADD COLUMN position INTEGER DEFAULT 0")

    # Заполняем position на основе id (порядок создания = порядок отображения)
    cursor.execute("""
        UPDATE cards SET position = (
            SELECT COUNT(*) FROM cards c2 WHERE c2.card_set_id = cards.card_set_id AND c2.id <= cards.id
        )
    """)

    conn.commit()

    # Проверяем
    cursor.execute("PRAGMA table_info(cards)")
    columns = cursor.fetchall()
    pos_col = [c for c in columns if c[1] == "position"]
    print(f"Колонка position добавлена: {pos_col}")

    cursor.execute("SELECT id, card_set_id, position FROM cards LIMIT 10")
    for r in cursor.fetchall():
        print(f"  card id={r[0]}, set={r[1]}, position={r[2]}")

    conn.close()
    print("Миграция завершена!")


if __name__ == "__main__":
    migrate()
