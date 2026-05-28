"""
Миграция: создаём таблицу card_set_usage_stats для отслеживания использования наборов
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "dev.db")


def migrate():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Проверяем, существует ли таблица
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='card_set_usage_stats'")
    if cursor.fetchone():
        print("Таблица card_set_usage_stats уже существует")
        conn.close()
        return

    # Создаём таблицу
    cursor.execute("""
        CREATE TABLE card_set_usage_stats (
            id INTEGER PRIMARY KEY,
            user_id INTEGER NOT NULL,
            card_set_id INTEGER NOT NULL,
            total_sessions INTEGER DEFAULT 0,
            total_cards_reviewed INTEGER DEFAULT 0,
            total_correct INTEGER DEFAULT 0,
            total_time INTEGER DEFAULT 0,
            first_used_at DATETIME DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
            last_used_at DATETIME DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (card_set_id) REFERENCES card_sets(id) ON DELETE CASCADE,
            UNIQUE(user_id, card_set_id)
        )
    """)

    # Индексы
    cursor.execute("CREATE INDEX idx_set_stats_user ON card_set_usage_stats(user_id)")
    cursor.execute("CREATE INDEX idx_set_stats_set ON card_set_usage_stats(card_set_id)")

    # Заполняем из существующих training_sessions
    cursor.execute("""
        INSERT OR IGNORE INTO card_set_usage_stats (user_id, card_set_id, total_sessions, total_cards_reviewed, total_correct, total_time, first_used_at, last_used_at)
        SELECT 
            user_id,
            card_set_id,
            COUNT(*) as total_sessions,
            SUM(total_answers) as total_cards_reviewed,
            SUM(correct_answers) as total_correct,
            CAST(SUM(CASE 
                WHEN completed_at IS NOT NULL AND created_at IS NOT NULL 
                THEN (julianday(completed_at) - julianday(created_at)) * 24 * 60 
                ELSE 0 
            END) AS INTEGER) as total_time,
            MIN(created_at) as first_used_at,
            MAX(completed_at) as last_used_at
        FROM training_sessions
        WHERE card_set_id IS NOT NULL AND completed = 1
        GROUP BY user_id, card_set_id
    """)

    conn.commit()

    cursor.execute("SELECT COUNT(*) FROM card_set_usage_stats")
    count = cursor.fetchone()[0]
    print(f"Создана таблица card_set_usage_stats, заполнено {count} записей из training_sessions")

    conn.close()
    print("Миграция завершена успешно!")


if __name__ == "__main__":
    migrate()
