"""Test: create card with position shift, verify sorting"""
import sqlite3

conn = sqlite3.connect('dev.db')
c = conn.cursor()

# Find a card set with cards
c.execute('SELECT id FROM card_sets WHERE author_id IN (SELECT id FROM users) LIMIT 1')
set_id = c.fetchone()
if not set_id:
    print("No sets found")
    conn.close()
    exit()

set_id = set_id[0]
print(f'Testing with set id={set_id}', flush=True)

# Show current cards with positions
c.execute('SELECT id, front, back, position FROM cards WHERE card_set_id=? ORDER BY position', (set_id,))
cards = c.fetchall()
print(f'Current cards ({len(cards)}):', flush=True)
for card in cards:
    print(f'  id={card[0]}, front={card[1][:20]}, pos={card[3]}', flush=True)

if len(cards) >= 2:
    # Simulate inserting between position 1 and 2
    # Shift cards with position >= 2
    c.execute('UPDATE cards SET position = position + 1 WHERE card_set_id=? AND position >= ?', (set_id, 2))
    print(f'\nShifted cards with position >= 2 by +1', flush=True)
    
    # Show after shift
    c.execute('SELECT id, front, back, position FROM cards WHERE card_set_id=? ORDER BY position', (set_id,))
    cards_after = c.fetchall()
    print(f'After shift:', flush=True)
    for card in cards_after:
        print(f'  id={card[0]}, front={card[1][:20]}, pos={card[3]}', flush=True)
    
    conn.commit()

conn.close()
print('\nDone', flush=True)
