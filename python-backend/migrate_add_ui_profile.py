"""
Скрипт миграции базы данных для добавления поля ui_profile в user_profiles.
Запускать при активной виртуальной среде и находясь в папке python-backend.
"""

import sqlite3
from pathlib import Path

def migrate():
    # Путь к базе данных (в корне python-backend)
    db_path = Path(__file__).parent / "neuraltrident.db"
    
    if not db_path.exists():
        print(f"❌ База данных не найдена по пути: {db_path}")
        print("Сначала запустите сервер хотя бы раз, чтобы создать БД.")
        print("Или запустите: python -m uvicorn app.main:app --reload")
        return
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Проверяем, существует ли уже колонка ui_profile
        cursor.execute("PRAGMA table_info(user_profiles)")
        columns = [col[1] for col in cursor.fetchall()]
        
        if "ui_profile" in columns:
            print("✅ Колонка ui_profile уже существует")
        else:
            # Добавляем новую колонку
            cursor.execute(
                "ALTER TABLE user_profiles ADD COLUMN ui_profile VARCHAR(50) DEFAULT 'standard'"
            )
            conn.commit()
            print("✅ Колонка ui_profile успешно добавлена")
        
        # Показываем текущую структуру таблицы
        print("\n📋 Текущая структура user_profiles:")
        cursor.execute("PRAGMA table_info(user_profiles)")
        for col in cursor.fetchall():
            print(f"  - {col[1]} ({col[2]})")
        
    except Exception as e:
        print(f"❌ Ошибка миграции: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    print("🚀 Запуск миграции базы данных...")
    migrate()
    print("\n✨ Миграция заверждена!")
