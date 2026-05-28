"""Миграция: добавление полей last_avatar_emoji и last_avatar_color в user_profiles"""
from sqlalchemy import text
from app.core.database import engine


def run_migration():
    """Добавляет поля для сохранения последних настроек аватара."""
    
    with engine.connect() as conn:
        # Проверяем, существуют ли уже колонки
        columns = conn.execute(text(
            "PRAGMA table_info(user_profiles)"
        )).fetchall()
        
        column_names = [col[1] for col in columns]
        
        if 'last_avatar_emoji' not in column_names:
            print("Добавляем колонку last_avatar_emoji...")
            conn.execute(text(
                "ALTER TABLE user_profiles ADD COLUMN last_avatar_emoji VARCHAR(50) DEFAULT '👤'"
            ))
            print("✅ Колонка last_avatar_emoji добавлена")
        
        if 'last_avatar_color' not in column_names:
            print("Добавляем колонку last_avatar_color...")
            conn.execute(text(
                "ALTER TABLE user_profiles ADD COLUMN last_avatar_color VARCHAR(20) DEFAULT '#667eea'"
            ))
            print("✅ Колонка last_avatar_color добавлена")
        
        conn.commit()
        print("\n✅ Миграция успешно завершена!")


if __name__ == "__main__":
    run_migration()
