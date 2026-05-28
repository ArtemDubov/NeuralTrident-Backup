"""
Check current state of cards - positions and IDs
"""
import sqlite3

conn = sqlite3.connect('dev.db')
c = conn.cursor()

# Check if position column exists
c.execute("PRAGMA table_info(cards)")
columns = [col[1] for col in c.fetchall()]
print(f"Columns in cards: {columns}")
has_position = 'position' in columns
print(f"Has position column: {has_position}")

# Check ALL cards in all sets
c.execute('SELECT cs.id, cs.title, COUNT(*) FROM card_sets cs JOIN cards ca ON cs.id = ca.card_set_id GROUP BY cs.id')
sets = c.fetchall()
print(f"\nCard sets with cards:")
for s in sets:
    print(f"  set id={s[0]}, title={s[1]}, cards={s[2]}")

# Check specific set (id=1 - English)
set_id = 1
c.execute('SELECT id, position, front FROM cards WHERE card_set_id=? ORDER BY position', (set_id,))
cards = c.fetchall()
print(f"\nSet {set_id} - cards by position:")
positions = [card[1] for card in cards]
print(f"  Total: {len(cards)}")
print(f"  Positions: {positions[:10]}...")
print(f"  Min pos: {min(positions)}, Max pos: {max(positions)}")
print(f"  Duplicates: {len(positions) - len(set(positions))}")
print(f"  Zeros: {positions.count(0)}")

# Check if positions are sequential
if len(positions) > 0:
    expected = list(range(1, len(positions) + 1))
    actual = sorted(positions)
    if actual != expected:
        print(f"  WARNING: Positions NOT sequential! Expected {expected[:10]}..., got {actual[:10]}...")
    else:
        print(f"  Positions are sequential 1..{len(positions)}")

conn.close()
print("\nDone")
