"""
Скрипт миграции базы данных для добавления полей custom_fonts и density в user_profiles.
Запускать при активной виртуальной среде и находясь в папке python-backend.
"""

import sqlite3
from pathlib import Path

def migrate():
    # Путь к базе данных (в корне python-backend)
    db_path = Path(__file__).parent / "dev.db"
    
    if not db_path.exists():
        print(f"❌ База данных не найдена по пути: {db_path}")
        print("Сначала запустите сервер хотя бы раз, чтобы создать БД.")
        print("Или запустите: python -m uvicorn app.main:app --reload")
        return
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Проверяем, существуют ли уже колонки
        cursor.execute("PRAGMA table_info(user_profiles)")
        columns = [col[1] for col in cursor.fetchall()]
        
        # Добавляем custom_fonts
        if "custom_fonts" in columns:
            print("✅ Колонка custom_fonts уже существует")
        else:
            cursor.execute(
                "ALTER TABLE user_profiles ADD COLUMN custom_fonts TEXT"
            )
            print("✅ Колонка custom_fonts успешно добавлена")
        
        # Добавляем density
        if "density" in columns:
            print("✅ Колонка density уже существует")
        else:
            cursor.execute(
                "ALTER TABLE user_profiles ADD COLUMN density VARCHAR(20) DEFAULT 'normal'"
            )
            print("✅ Колонка density успешно добавлена")
        
        # Показываем текущую структуру таблицы
        print("\n📋 Текущая структура user_profiles:")
        cursor.execute("PRAGMA table_info(user_profiles)")
        for col in cursor.fetchall():
            print(f"  - {col[1]} ({col[2]})")
        
        conn.commit()
        
    except Exception as e:
        print(f"❌ Ошибка миграции: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    print("🚀 Запуск миграции базы данных...")
    migrate()
    print("\n✨ Миграция завершена!")
