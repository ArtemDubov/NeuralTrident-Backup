import sqlite3
import sys

sys.stdout = open('check_sets_output.txt', 'w')

conn = sqlite3.connect('dev.db')
c = conn.cursor()

c.execute('SELECT id, title, author_id, is_public FROM card_sets ORDER BY id DESC LIMIT 10')
rows = c.fetchall()
print(f'Last 10 card sets:')
for r in rows:
    print(f'  id={r[0]}, title={r[1]}, author={r[2]}, public={r[3]}')
    c.execute('SELECT COUNT(*) FROM cards WHERE card_set_id=?', (r[0],))
    print(f'    cards: {c.fetchone()[0]}')

# Check specifically sets 23 and 25
print('\nChecking sets 23 and 25:')
for sid in [23, 25]:
    c.execute('SELECT id, title, author_id, is_public FROM card_sets WHERE id=?', (sid,))
    r = c.fetchone()
    if r:
        print(f'  Set {sid}: id={r[0]}, title={r[1]}, author={r[2]}, public={r[3]}')
        c.execute('SELECT COUNT(*) FROM cards WHERE card_set_id=?', (sid,))
        print(f'    cards: {c.fetchone()[0]}')
    else:
        print(f'  Set {sid}: DOES NOT EXIST')

# Check max id
c.execute('SELECT MAX(id) FROM card_sets')
print(f'\nMax set id: {c.fetchone()[0]}')

# Check which user is logged in (user id 2)
c.execute('SELECT id, email, name FROM users')
users = c.fetchall()
print(f'\nUsers:')
for u in users:
    print(f'  id={u[0]}, email={u[1]}, name={u[2]}')

conn.close()
sys.stdout.close()
