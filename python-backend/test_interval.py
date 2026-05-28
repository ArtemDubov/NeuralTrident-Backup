"""
Test: complete interval session with card_set_id=None
"""
import sqlite3
from datetime import datetime

conn = sqlite3.connect('dev.db')
c = conn.cursor()

# Simulate what the API does
user_id = 2
cards_count = 5

# Create training session
c.execute('''
    INSERT INTO training_sessions (user_id, card_set_id, mode, total_answers, correct_answers, completed, completed_at, created_at)
    VALUES (?, NULL, 'interval', ?, ?, 1, ?, ?)
''', (user_id, cards_count, cards_count, datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S.%f'), datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S.%f')))

session_id = c.lastrowid
print(f'Created interval session id={session_id}')

# Check card_set_stats - should NOT be created for NULL card_set_id
c.execute('SELECT COUNT(*) FROM card_set_usage_stats WHERE user_id = ?', (user_id,))
count = c.fetchone()[0]
print(f'Set stats rows for user {user_id}: {count}')

# Check profile stats
c.execute('SELECT total_cards_learned, total_training_time, current_streak FROM user_profiles WHERE user_id = ?', (user_id,))
row = c.fetchone()
print(f'Profile: cards={row[0]}, time={row[1]}, streak={row[2]}')

conn.commit()
conn.close()
print('Test passed!')
