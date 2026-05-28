"""
Fix: restore positions for set 1 (English words) to be sequential 1..N
"""
import sqlite3

conn = sqlite3.connect('dev.db')
c = conn.cursor()

# Fix set 1 (English) - positions currently 1,3,4,...,51 (missing 2 from test)
c.execute('SELECT id FROM cards WHERE card_set_id=1 ORDER BY position')
cards = c.fetchall()
for new_pos, (card_id,) in enumerate(cards, start=1):
    c.execute('UPDATE cards SET position=? WHERE id=?', (new_pos, card_id))

conn.commit()

# Verify
c.execute('SELECT position FROM cards WHERE card_set_id=1 ORDER BY position')
positions = [r[0] for r in c.fetchall()]
expected = list(range(1, len(positions) + 1))
if positions == expected:
    print(f"Set 1: positions restored to sequential {positions[:5]}...{positions[-5:]}")
else:
    print(f"Set 1: STILL not sequential! Got {positions[:10]}")

# Also fix any sets that have duplicate or zero positions
c.execute('SELECT DISTINCT card_set_id FROM cards')
all_set_ids = [r[0] for r in c.fetchall()]

for sid in all_set_ids:
    c.execute('SELECT id FROM cards WHERE card_set_id=? ORDER BY position, id', (sid,))
    cards = c.fetchall()
    for new_pos, (card_id,) in enumerate(cards, start=1):
        c.execute('UPDATE cards SET position=? WHERE id=?', (new_pos, card_id))
    conn.commit()
    print(f"Set {sid}: positions set to 1..{len(cards)}")

conn.close()
print("\nAll positions fixed")
