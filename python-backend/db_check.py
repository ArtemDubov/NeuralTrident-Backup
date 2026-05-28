import sqlite3
conn = sqlite3.connect('dev.db')
c = conn.cursor()
c.execute('SELECT COUNT(*) FROM card_sets')
total = c.fetchone()[0]
c.execute('SELECT id, title, author_id FROM card_sets ORDER BY id')
sets = []
for r in c.fetchall():
    c2 = conn.cursor()
    c2.execute('SELECT COUNT(*) FROM cards WHERE card_set_id=?', (r[0],))
    cards = c2.fetchone()[0]
    sets.append(f"id={r[0]}, title={r[1]}, author={r[2]}, cards={cards}")
c.execute('SELECT MAX(id) FROM card_sets')
maxid = c.fetchone()[0]
conn.close()

with open('db_check_result.txt', 'w', encoding='utf-8') as f:
    f.write(f"Total card sets: {total}\n")
    f.write(f"Max id: {maxid}\n")
    f.write("Sets:\n")
    for s in sets:
        f.write(f"  {s}\n")
