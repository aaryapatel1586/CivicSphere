import os
import django
import sys

sys.path.append(os.path.abspath(os.path.dirname(os.path.dirname(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'civicsphere_backend.settings')
django.setup()

from api.models import Worker, WorkerLeave
from api.serializers import WorkerLeaveSerializer

# Fetch a pending leave
leave = WorkerLeave.objects.filter(status='pending').first()
if not leave:
    plumber = Worker.objects.filter(category='plumber').first()
    leave = WorkerLeave.objects.create(
        worker=plumber,
        leave_date="2026-08-10",
        reason="Emergency plumbers leave"
    )

print(f"Testing with leave ID {leave.id}, status: {leave.status}")
print("Worker class:", leave.worker.__class__.__name__)

# Check if hasattr works
print("hasattr worker:", hasattr(leave.worker, 'worker'))

# Let's try the views.py code exactly:
try:
    # If the database returns CustomUser, accessing .worker returns child Worker
    # If it returns Worker, accessing .worker raises AttributeError
    worker_user = leave.worker
    if hasattr(worker_user, 'worker'):
        worker_profile = worker_user.worker
    else:
        worker_profile = worker_user
    
    print("Profile class resolved:", worker_profile.__class__.__name__)
    worker_profile.leaves_taken += 1
    worker_profile.save()
    print("Successfully updated!")
except Exception as e:
    print("Failed to update profile leaves:", e)
