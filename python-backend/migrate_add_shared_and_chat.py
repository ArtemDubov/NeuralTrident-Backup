"""Миграция: добавление таблиц shared_set_access и messages."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import inspect
from app.core.database import engine, Base
from app.models.shared_set import SharedSetAccess
from app.models.message import Message


def run_migration():
    inspector = inspect(engine)
    existing_tables = inspector.get_table_names()

    if "shared_set_access" not in existing_tables:
        print("Создание таблицы: shared_set_access")
        SharedSetAccess.__table__.create(engine)
    else:
        print("Таблица shared_set_access уже существует")

    if "messages" not in existing_tables:
        print("Создание таблицы: messages")
        Message.__table__.create(engine)
    else:
        print("Таблица messages уже существует")

    print("Миграция завершена успешно")


if __name__ == "__main__":
    run_migration()
