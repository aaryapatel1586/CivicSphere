import os
import django
import datetime
from django.utils import timezone

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'civicsphere_backend.settings')
django.setup()

from api.models import CustomUser, MaintenanceRequest

def seed_tech_tasks():
    print("Starting tech workers tasks seeding...")
    
    # Get a resident
    try:
        resident = CustomUser.objects.filter(role='resident').first()
        if not resident:
            print("No resident found to create requests.")
            return
            
        plumber1 = CustomUser.objects.get(username='plumber1')
        sparky1 = CustomUser.objects.get(username='sparky1')
        carpenter1 = CustomUser.objects.get(username='carpenter1')
    except CustomUser.DoesNotExist as e:
        print("Required users do not exist:", e)
        return

    # Delete existing active tasks for tech workers to prevent overlap
    # We keep resolved tasks, but delete pending/accepted/in_progress tasks for plumbers, sparkies, carpenters
    tech_usernames = [
        'plumber1', 'plumber2', 'plumber3', 'plumber4',
        'sparky1', 'sparky2', 'sparky3', 'sparky4',
        'carpenter1', 'carpenter2', 'carpenter3', 'carpenter4'
    ]
    tech_users = CustomUser.objects.filter(username__in=tech_usernames)
    MaintenanceRequest.objects.filter(assigned_worker__in=tech_users, status__in=['pending', 'accepted', 'in_progress']).delete()
    print("Cleared prior active tech work orders.")

    # Create new active tasks for plumber1, sparky1, carpenter1
    # Plumber1
    MaintenanceRequest.objects.create(
        resident=resident,
        title="Kitchen Sink Pipe Leak",
        description="Water is dripping from the kitchen sink joint. Joint needs tape and sealant replacement.",
        category="plumbing",
        priority="high",
        status="pending",
        assigned_worker=plumber1,
        assigned_to="plumber1"
    )
    
    # Sparky1
    MaintenanceRequest.objects.create(
        resident=resident,
        title="Living Room Fan Sparks",
        description="Living room fan sparks when set to maximum speed. Capacitor replacement may be needed.",
        category="electrical",
        priority="urgent",
        status="accepted",
        assigned_worker=sparky1,
        assigned_to="sparky1"
    )
    
    # Carpenter1
    MaintenanceRequest.objects.create(
        resident=resident,
        title="Main Door Hinge Broken",
        description="Main door hinge is loose and scraping the floor tiles. Needs new hinges installed.",
        category="others",
        priority="medium",
        status="in_progress",
        assigned_worker=carpenter1,
        assigned_to="carpenter1"
    )

    print("Successfully seeded active tasks for plumber1, sparky1, and carpenter1!")

if __name__ == '__main__':
    seed_tech_tasks()
