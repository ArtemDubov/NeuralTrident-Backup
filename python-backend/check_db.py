import sqlite3
conn = sqlite3.connect('dev.db')
c = conn.cursor()

c.execute('SELECT COUNT(*) FROM training_sessions WHERE completed=1')
completed = c.fetchone()[0]
print(f'Completed sessions: {completed}')

c.execute('SELECT COUNT(*) FROM card_set_usage_stats')
set_stats = c.fetchone()[0]
print(f'Set stats rows: {set_stats}')

c.execute('SELECT total_cards_learned, total_training_time, current_streak FROM user_profiles WHERE user_id=2')
row = c.fetchone()
print(f'Profile(user=2): cards={row[0]}, time={row[1]}, streak={row[2]}')

c.execute('SELECT id, user_id, card_set_id, mode, total_answers, correct_answers, completed_at FROM training_sessions WHERE completed=1 AND user_id=2')
for r in c.fetchall():
    print(f'  Session: id={r[0]}, set={r[2]}, mode={r[3]}, answers={r[4]}, correct={r[5]}, at={r[6]}')

c.execute('SELECT * FROM card_set_usage_stats')
for r in c.fetchall():
    print(f'  SetStats: user={r[1]}, set={r[2]}, sessions={r[3]}, cards={r[4]}')

conn.close()
