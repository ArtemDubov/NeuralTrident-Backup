"""
Миграция: делаем card_set_id nullable в training_sessions
Нужно для поддержки interval-repeat сессий без привязки к набору
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "dev.db")


def migrate():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Проверяем текущую схему
    cursor.execute("PRAGMA table_info(training_sessions)")
    columns = cursor.fetchall()
    print("Текущая схема training_sessions:")
    for col in columns:
        print(f"  {col}")

    # Проверяем, есть ли NOT NULL constraint на card_set_id
    card_set_col = [c for c in columns if c[1] == "card_set_id"]
    if not card_set_col:
        print("Колонка card_set_id не найдена!")
        return

    notnull = card_set_col[0][3]  # notnull column
    if notnull == 0:
        print("card_set_id уже nullable — миграция не нужна")
        conn.close()
        return

    # SQLite не поддерживает ALTER COLUMN, нужно пересоздать таблицу
    print("Меняем card_set_id на nullable...")

    # 1. Создаём новую таблицу
    cursor.execute("""
        CREATE TABLE training_sessions_new (
            id INTEGER PRIMARY KEY,
            user_id INTEGER NOT NULL,
            card_set_id INTEGER,
            mode VARCHAR(50) NOT NULL,
            score FLOAT DEFAULT 0.0,
            correct_answers INTEGER DEFAULT 0,
            total_answers INTEGER DEFAULT 0,
            completed BOOLEAN DEFAULT 0,
            created_at DATETIME DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
            completed_at DATETIME,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (card_set_id) REFERENCES card_sets(id) ON DELETE CASCADE
        )
    """)

    # 2. Копируем данные
    cursor.execute("""
        INSERT INTO training_sessions_new
        (id, user_id, card_set_id, mode, score, correct_answers, total_answers, completed, created_at, completed_at)
        SELECT id, user_id, card_set_id, mode, score, correct_answers, total_answers, completed, created_at, completed_at
        FROM training_sessions
    """)

    # 3. Удаляем старую таблицу
    cursor.execute("DROP TABLE training_sessions")

    # 4. Переименовываем новую
    cursor.execute("ALTER TABLE training_sessions_new RENAME TO training_sessions")

    # 5. Пересоздаём индексы
    cursor.execute("CREATE INDEX IF NOT EXISTS ix_training_sessions_id ON training_sessions(id)")
    cursor.execute("CREATE INDEX IF NOT EXISTS ix_training_sessions_user_id ON training_sessions(user_id)")

    conn.commit()

    # Проверяем результат
    cursor.execute("PRAGMA table_info(training_sessions)")
    columns = cursor.fetchall()
    print("Новая схема training_sessions:")
    for col in columns:
        print(f"  {col}")

    conn.close()
    print("Миграция завершена успешно!")


if __name__ == "__main__":
    migrate()
