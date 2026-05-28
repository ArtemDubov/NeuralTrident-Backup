"""Миграция: добавление reply_to_id, is_pinned, reactions для сообщений."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import inspect, text
from app.core.database import engine


def run_migration():
    inspector = inspect(engine)

    # Проверка колонки reply_to_id
    msg_columns = [col["name"] for col in inspector.get_columns("messages")]
    with engine.connect() as conn:
        if "reply_to_id" not in msg_columns:
            print("Добавление колонки: reply_to_id")
            conn.execute(text("ALTER TABLE messages ADD COLUMN reply_to_id INTEGER"))
        else:
            print("Колонка reply_to_id уже существует")

        if "is_pinned" not in msg_columns:
            print("Добавление колонки: is_pinned")
            conn.execute(text("ALTER TABLE messages ADD COLUMN is_pinned BOOLEAN DEFAULT 0"))
        else:
            print("Колонка is_pinned уже существует")

        # Ограничение длины content
        # SQLite не поддерживает ALTER TABLE для изменения типа, но можно игнорировать
        # так как SQLAlchemy String(256) работает на уровне ORM

        conn.commit()

    # Проверка таблицы message_reactions
    tables = inspector.get_table_names()
    if "message_reactions" not in tables:
        print("Создание таблицы: message_reactions")
        from app.models.message import MessageReaction
        MessageReaction.__table__.create(engine)
    else:
        print("Таблица message_reactions уже существует")

    print("Миграция завершена успешно")


if __name__ == "__main__":
    run_migration()
