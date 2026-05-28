import sqlite3
conn = sqlite3.connect('dev.db')
c = conn.cursor()
c.execute('SELECT id, title, user_id FROM card_sets WHERE id=23')
r = c.fetchone()
if r:
    print(f'Set 23 exists: id={r[0]}, title={r[1]}, user={r[2]}')
    c.execute('SELECT COUNT(*) FROM cards WHERE card_set_id=23')
    print(f'Cards in set 23: {c.fetchone()[0]}')
else:
    print('Set 23 does NOT exist!')
    
c.execute('SELECT MAX(id) FROM card_sets')
print(f'Max set id: {c.fetchone()[0]}')

conn.close()
