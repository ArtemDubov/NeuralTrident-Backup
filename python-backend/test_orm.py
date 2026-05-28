import sys
sys.path.insert(0, '.')

from datetime import datetime, timedelta
from app.core.database import SessionLocal
from app.models.training_session import TrainingSession
from app.models.user_profile import UserProfile

db = SessionLocal()

today = datetime.utcnow().date()
print(f'Today: {today}', flush=True)

# Get all sessions
all_sessions = db.query(TrainingSession).filter(
    TrainingSession.completed == True
).order_by(TrainingSession.completed_at).all()

print(f'Completed sessions: {len(all_sessions)}', flush=True)
for s in all_sessions:
    print(f'  id={s.id}, user={s.user_id}, set={s.card_set_id}, mode={s.mode}, '
          f'answers={s.total_answers}, completed_at={s.completed_at}', flush=True)
    if s.completed_at:
        print(f'    -> .date() = {s.completed_at.date()}, weekday = {s.completed_at.weekday()}', flush=True)

print('', flush=True)

# Test progress
from app.services.profile_service import get_progress_by_days
progress = get_progress_by_days(db, 2, 7)
print(f'Progress (7 days): {json}', flush=True)
for p in progress:
    if p['sessions'] > 0:
        print(f'  {p}', flush=True)

print('', flush=True)

# Test analytics
from app.services.profile_service import get_detailed_analytics
analytics = get_detailed_analytics(db, 2)
print(f'Activity calendar (today):', flush=True)
today_str = today.strftime('%Y-%m-%d')
for entry in analytics['activity_calendar']:
    if entry['cards'] > 0:
        print(f'  {entry}', flush=True)

print(f'Day of week:', flush=True)
for d in analytics['day_of_week']:
    if d['sessions'] > 0:
        print(f'  {d}', flush=True)

print(f'Monthly progress:', flush=True)
for m in analytics['monthly_progress']:
    if m['cards'] > 0:
        print(f'  {m}', flush=True)

print(f'Mode distribution:', flush=True)
print(f'  {analytics["mode_distribution"]}', flush=True)

print(f'Summary:', flush=True)
print(f'  {analytics["summary"]}', flush=True)

db.close()
print('\nDone', flush=True)
