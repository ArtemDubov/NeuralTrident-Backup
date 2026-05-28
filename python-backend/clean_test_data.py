"""
Скрипт для очистки базы данных от тестовых пользователей и связанных данных
"""
import sqlite3
import os

DB_PATH = "dev.db"

def clean_test_data():
    """Очистка тестовых данных из БД"""
    if not os.path.exists(DB_PATH):
        print(f"База данных {DB_PATH} не найдена!")
        return
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        # Получаем список всех таблиц
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [row[0] for row in cursor.fetchall()]
        
        print("=== Очистка тестовых данных ===\n")
        
        # Очищаем таблицы в правильном порядке (сначала зависимые)
        cleanup_order = [
            'friend_requests',      # Заявки в друзья
            'blocked_users',        # Заблокированные пользователи
            'messages',             # Сообщения чатов
            'conversations',        # Диалоги
            'user_stats',           # Статистика пользователей
            'card_set_collaborators', # Соавторы наборов карточек
            'favorites',            # Избранное
            'practice_sessions',    # Сессии практики
            'cards',                # Карточки
            'card_sets',            # Наборы карточек
            'users',                # Пользователи
        ]
        
        for table in cleanup_order:
            if table in tables:
                cursor.execute(f"SELECT COUNT(*) FROM {table}")
                count_before = cursor.fetchone()[0]
                
                if count_before > 0:
                    cursor.execute(f"DELETE FROM {table}")
                    print(f"✓ Таблица '{table}': удалено {count_before} записей")
                else:
                    print(f"- Таблица '{table}' пуста")
            else:
                print(f"! Таблица '{table}' не найдена")
        
        conn.commit()
        
        # Проверяем результат
        print("\n=== Итоговая статистика ===")
        for table in cleanup_order:
            if table in tables:
                cursor.execute(f"SELECT COUNT(*) FROM {table}")
                count = cursor.fetchone()[0]
                print(f"{table}: {count} записей")
        
        print("\n✅ Очистка завершена успешно!")
        
    except Exception as e:
        print(f"\n❌ Ошибка при очистке: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    clean_test_data()
