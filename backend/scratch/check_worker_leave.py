import os
import django
import sys
import datetime

sys.path.append(os.path.abspath(os.path.dirname(os.path.dirname(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'civicsphere_backend.settings')
django.setup()

from api.models import Worker, WorkerLeave, CustomUser
from api.serializers import WorkerLeaveSerializer

# Let's check if we can query leaves
leaves = WorkerLeave.objects.all()
print(f"Total leaves: {leaves.count()}")

# Let's seed a temporary leave for a plumber worker to test approval
plumber = Worker.objects.filter(category='plumber').first()
if plumber:
    print(f"Testing with plumber: {plumber.username}")
    leave = WorkerLeave.objects.create(
        worker=plumber,
        leave_date=datetime.date.today(),
        reason="Plumbing test leave"
    )
    print(f"Created leave ID {leave.id}")
    
    # Serialize it
    serializer = WorkerLeaveSerializer(leave)
    print("Serialized data:", serializer.data)
    
    # Simulate approve
    leave.status = 'approved'
    leave.save()
    
    try:
        if hasattr(leave.worker, 'worker'):
            worker_profile = leave.worker.worker
        else:
            worker_profile = leave.worker
        print("Worker profile class:", worker_profile.__class__.__name__)
        worker_profile.leaves_taken += 1
        worker_profile.save()
        print("Successfully updated leave count!")
    except Exception as e:
        print("Error during update count:", e)
else:
    print("No plumber found!")
