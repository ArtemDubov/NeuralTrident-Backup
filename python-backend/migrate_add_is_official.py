"""Миграция: добавление поля is_official в card_sets."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import inspect, text
from app.core.database import engine


def run_migration():
    inspector = inspect(engine)
    columns = [col["name"] for col in inspector.get_columns("card_sets")]

    if "is_official" not in columns:
        print("Добавление колонки: is_official")
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE card_sets ADD COLUMN is_official BOOLEAN DEFAULT 0"))
            conn.execute(text("UPDATE card_sets SET is_official = 1 WHERE author_id IS NULL"))
            conn.commit()
        print("Колонка is_official добавлена")
    else:
        print("Колонка is_official уже существует")

    print("Миграция завершена успешно")


if __name__ == "__main__":
    run_migration()
