import sqlite3
from datetime import datetime, timedelta
import sys

conn = sqlite3.connect('dev.db')
c = conn.cursor()

today = datetime.utcnow().date()
print(f'Today: {today}', flush=True)

# Check all sessions
c.execute('SELECT id, user_id, card_set_id, mode, total_answers, correct_answers, completed, completed_at FROM training_sessions')
rows = c.fetchall()
print(f'Total sessions: {len(rows)}', flush=True)
for r in rows:
    print(f'  id={r[0]}, user={r[1]}, set={r[2]}, mode={r[3]}, answers={r[4]}, correct={r[5]}, completed={r[6]}, completed_at={r[7]}', flush=True)

print('', flush=True)

# Check progress query - last 7 days
start_date = today - timedelta(days=6)
c.execute('SELECT id, user_id, card_set_id, mode, total_answers, completed_at FROM training_sessions WHERE completed = 1 AND completed_at >= ? ORDER BY completed_at', (start_date.strftime('%Y-%m-%d 00:00:00'),))
rows = c.fetchall()
print(f'Progress sessions (last 7 days from {start_date}): {len(rows)}', flush=True)
for r in rows:
    print(f'  id={r[0]}, date={r[5]}', flush=True)

print('', flush=True)

# Check by day of week
c.execute('SELECT id, user_id, card_set_id, mode, total_answers, completed_at FROM training_sessions WHERE completed = 1')
rows = c.fetchall()
print(f'All completed for day_of_week: {len(rows)}', flush=True)
for r in rows:
    if r[5]:
        dt = datetime.strptime(r[5], '%Y-%m-%d %H:%M:%S.%f')
        dow = dt.weekday()
        day_names = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
        print(f'  id={r[0]}, completed_at={r[5]}, weekday={day_names[dow]}, answers={r[4]}', flush=True)

print('', flush=True)

# Check monthly
for i in range(5, -1, -1):
    target_month = today.month - i
    target_year = today.year
    while target_month <= 0:
        target_month += 12
        target_year -= 1
    
    month_start = today.replace(year=target_year, month=target_month, day=1)
    if target_month == 12:
        month_end = today.replace(year=target_year + 1, month=1, day=1)
    else:
        month_end = today.replace(year=target_year, month=target_month + 1, day=1)
    month_end = month_end - timedelta(days=1)
    
    c.execute('SELECT COUNT(*), SUM(total_answers) FROM training_sessions WHERE completed = 1 AND completed_at >= ? AND completed_at <= ?',
              (month_start.strftime('%Y-%m-%d 00:00:00'), month_end.strftime('%Y-%m-%d 23:59:59')))
    row = c.fetchone()
    month_names_ru = {1: 'Янв', 2: 'Фев', 3: 'Мар', 4: 'Апр', 5: 'Май', 6: 'Июн',
                      7: 'Июл', 8: 'Авг', 9: 'Сен', 10: 'Окт', 11: 'Ноя', 12: 'Дек'}
    print(f'Month {month_names_ru.get(target_month, "?")} ({month_start.date()} to {month_end.date()}): sessions={row[0]}, cards={row[1]}', flush=True)

conn.close()
print('\nDone', flush=True)
