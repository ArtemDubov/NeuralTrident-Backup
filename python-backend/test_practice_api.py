"""
Full integration test: login -> get token -> hit practice endpoint
"""
import requests
import json

BASE = "http://localhost:8081"

# Step 1: Login
print("=== Step 1: Login ===")
login_resp = requests.post(f"{BASE}/api/auth/login", json={
    "email": "test@example.com",
    "password": "Test1234!"
})
print(f"Status: {login_resp.status_code}")

if login_resp.status_code != 200:
    # Try to find existing users
    import sqlite3
    conn = sqlite3.connect('dev.db')
    c = conn.cursor()
    c.execute('SELECT id, email, name FROM users')
    users = c.fetchall()
    print(f"\nExisting users in DB:")
    for u in users:
        print(f"  id={u[0]}, email={u[1]}, name={u[2]}")
    
    # Try common emails
    for email in ["test@test.com", "admin@test.com", "user@test.com"]:
        r = requests.post(f"{BASE}/api/auth/login", json={
            "email": email,
            "password": "Test1234!"
        })
        if r.status_code == 200:
            print(f"\nLogin success with email={email}")
            token = r.json().get("access_token")
            break
    else:
        print("\nNo login credentials found. Please provide email/password:")
        email = input("Email: ")
        password = input("Password: ")
        r = requests.post(f"{BASE}/api/auth/login", json={
            "email": email,
            "password": password
        })
        if r.status_code == 200:
            token = r.json().get("access_token")
            print("Login success!")
        else:
            print(f"Login failed: {r.text}")
            exit(1)
else:
    token = login_resp.json().get("access_token")
    print(f"Token: {token[:20]}...")

# Step 2: Find a card set with cards
print("\n=== Step 2: Find card sets ===")
headers = {"Authorization": f"Bearer {token}"}
sets_resp = requests.get(f"{BASE}/api/card-sets?include_public=false", headers=headers)
print(f"Status: {sets_resp.status_code}")
sets = sets_resp.json()
for s in sets:
    cards = s.get("cards", [])
    print(f"  Set id={s['id']}, title={s['title']}, cards={len(cards)}")

if not sets:
    print("No card sets found!")
    exit(1)

# Pick first set with cards
target_set = None
for s in sets:
    if s.get("cards") and len(s["cards"]) > 0:
        target_set = s
        break

if not target_set:
    print("No sets with cards found!")
    exit(1)

set_id = target_set["id"]
print(f"\nUsing set id={set_id}, title={target_set['title']}")

# Step 3: Hit practice endpoint
print(f"\n=== Step 3: POST /api/training/practice/sessions?card_set_id={set_id} ===")
practice_resp = requests.post(
    f"{BASE}/api/training/practice/sessions?card_set_id={set_id}",
    headers=headers
)
print(f"Status: {practice_resp.status_code}")
print(f"Headers: {dict(practice_resp.headers)}")
print(f"Body: {practice_resp.text[:500]}")

if practice_resp.status_code == 200:
    data = practice_resp.json()
    print(f"  session_id: {data.get('session_id')}")
    print(f"  total cards: {data.get('total')}")
    print(f"  First card: {data.get('cards', [{}])[0] if data.get('cards') else 'none'}")
elif practice_resp.status_code == 404:
    # Check openapi for registered routes
    print("\n=== Checking registered routes ===")
    openapi = requests.get(f"{BASE}/openapi.json").json()
    practice_routes = [p for p in openapi.get("paths", {}) if "practice" in p]
    print(f"Practice routes: {practice_routes}")
