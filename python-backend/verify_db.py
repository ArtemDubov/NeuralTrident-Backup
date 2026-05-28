import sqlite3
conn = sqlite3.connect('dev.db')
c = conn.cursor()
c.execute('SELECT COUNT(*) FROM card_sets')
total = c.fetchone()[0]
print(f'Total card sets: {total}')
c.execute('SELECT id, title, author_id FROM card_sets ORDER BY id')
for r in c.fetchall():
    c2 = conn.cursor()
    c2.execute('SELECT COUNT(*) FROM cards WHERE card_set_id=?', (r[0],))
    print(f'  id={r[0]}, title={r[1]}, author={r[2]}, cards={c2.fetchone()[0]}')
c.execute('SELECT COUNT(*) FROM users')
print(f'Users: {c.fetchone()[0]}')
conn.close()
