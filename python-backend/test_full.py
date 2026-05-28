import sys
sys.path.insert(0, '.')

# Force import all models FIRST to avoid registry issues
from app.models import user, card, card_set, training_session, tag, favorite, card_set_usage_stats
from app.core.database import SessionLocal
from app.services import profile_service

db = SessionLocal()

print("=== Testing get_user_stats (user_id=2) ===")
try:
    stats = profile_service.get_user_stats(db, 2)
    print(f"Result: {stats}")
except Exception as e:
    print(f"ERROR: {e}")

print()
print("=== Testing get_progress_by_days (user_id=2, days=7) ===")
try:
    progress = profile_service.get_progress_by_days(db, 2, 7)
    print(f"Result length: {len(progress)}")
    for p in progress:
        if p['sessions'] > 0:
            print(f"  {p}")
        else:
            print(f"  {p['day']}: 0 sessions")
except Exception as e:
    print(f"ERROR: {e}")

print()
print("=== Testing get_detailed_analytics (user_id=2) ===")
try:
    analytics = profile_service.get_detailed_analytics(db, 2)
    print(f"Summary: {analytics['summary']}")
    print(f"Day of week:")
    for d in analytics['day_of_week']:
        if d['sessions'] > 0:
            print(f"  {d}")
    print(f"Mode distribution: {analytics['mode_distribution']}")
    print(f"Activity calendar (non-zero days):")
    count = 0
    for entry in analytics['activity_calendar']:
        if entry['cards'] > 0:
            print(f"  {entry}")
            count += 1
    if count == 0:
        print("  (none)")
    print(f"Monthly progress:")
    for m in analytics['monthly_progress']:
        print(f"  {m}")
except Exception as e:
    import traceback
    print(f"ERROR: {e}")
    traceback.print_exc()

db.close()
print("\nDone")
