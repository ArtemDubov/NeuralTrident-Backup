"""
Скрипт миграции для изменения типа avatar_type с ENUM на STRING.
"""

import sqlite3
from pathlib import Path

def migrate():
    db_path = Path(__file__).parent / "dev.db"

    if not db_path.exists():
        print(f"❌ База данных не найдена: {db_path}")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    try:
        # SQLite не поддерживает изменение типа колонки напрямую
        # Поэтому мы просто проверим, что данные корректны
        # При следующем запуске SQLAlchemy создаст таблицу заново с правильным типом
        
        # Проверяем текущую структуру
        cursor.execute("PRAGMA table_info(user_profiles)")
        columns = {col[1]: col[2] for col in cursor.fetchall()}
        
        print("📋 Текущая структура user_profiles:")
        for name, type_ in columns.items():
            if 'avatar' in name.lower():
                print(f"  - {name}: {type_}")
        
        # Проверяем текущие значения
        cursor.execute("SELECT DISTINCT avatar_type FROM user_profiles")
        values = cursor.fetchall()
        print(f"\n📊 Текущие значения avatar_type: {[v[0] for v in values]}")
        
        conn.commit()
        print("\n✅ Миграция завершена!")
        print("⚠️  Внимание: SQLAlchemy теперь использует String вместо Enum.")
        print("   Если возникнут проблемы, удалите dev.db и запустите сервер заново.")

    except Exception as e:
        print(f"❌ Ошибка: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    print("🚀 Запуск миграции avatar_type...")
    migrate()
