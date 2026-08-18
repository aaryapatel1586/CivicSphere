import os
import django
import datetime
import random

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'civicsphere_backend.settings')
django.setup()

from api.models import CustomUser, WorkerLeave, WorkerAttendance

def seed_worker_attendance():
    print("Starting worker attendance seeding...")
    
    # Clean old attendance/leaves in July for clean slate
    WorkerAttendance.objects.filter(date__year=2026, date__month=7).delete()
    WorkerLeave.objects.filter(leave_date__year=2026, leave_date__month=7).delete()

    # Fetch users
    try:
        cleaner1 = CustomUser.objects.get(username='cleaner1')
        cleaner2 = CustomUser.objects.get(username='cleaner2')
        cleaner3 = CustomUser.objects.get(username='cleaner3')
        cleaner4 = CustomUser.objects.get(username='cleaner4')
        
        gardener1 = CustomUser.objects.get(username='gardener1')
        gardener2 = CustomUser.objects.get(username='gardener2')
        gardener3 = CustomUser.objects.get(username='gardener3')
        gardener4 = CustomUser.objects.get(username='gardener4')
        
        plumber1 = CustomUser.objects.get(username='plumber1')
        sparky1 = CustomUser.objects.get(username='sparky1')
        carpenter1 = CustomUser.objects.get(username='carpenter1')
    except CustomUser.DoesNotExist:
        print("Required worker users must exist. Run seed.py first.")
        return

    # 1. Seed approved leaves in July 2026 for regular staff
    # cleaner1 leaves: July 10, July 20. cleaner2 covers
    WorkerLeave.objects.create(
        worker=cleaner1,
        leave_date=datetime.date(2026, 7, 10),
        return_date=datetime.date(2026, 7, 10),
        reason="Family emergency / urgent personal task",
        status='approved',
        substitute_worker=cleaner2
    )
    WorkerLeave.objects.create(
        worker=cleaner1,
        leave_date=datetime.date(2026, 7, 20),
        return_date=datetime.date(2026, 7, 20),
        reason="Medical consultation",
        status='approved',
        substitute_worker=cleaner2
    )

    # gardener1 leaves: July 15, July 25. gardener2 covers
    WorkerLeave.objects.create(
        worker=gardener1,
        leave_date=datetime.date(2026, 7, 15),
        return_date=datetime.date(2026, 7, 15),
        reason="Out of town visit",
        status='approved',
        substitute_worker=gardener2
    )
    WorkerLeave.objects.create(
        worker=gardener1,
        leave_date=datetime.date(2026, 7, 25),
        return_date=datetime.date(2026, 7, 25),
        reason="Domestic repair duty",
        status='approved',
        substitute_worker=gardener2
    )
    print("Worker leaves seeded.")

    # 2. Generate daily attendance for regular staff (July 1 to July 31)
    regular_workers = [
        (cleaner1, cleaner2, [datetime.date(2026, 7, 10), datetime.date(2026, 7, 20)]),
        (gardener1, gardener2, [datetime.date(2026, 7, 15), datetime.date(2026, 7, 25)]),
    ]
    
    # Seed all other regular staff normally
    other_regulars = [cleaner3, cleaner4, gardener3, gardener4]

    for day in range(1, 32):
        current_date = datetime.date(2026, 7, day)
        
        # Seed leaves and substitutes
        for primary, substitute, leave_dates in regular_workers:
            if current_date in leave_dates:
                # Primary is on leave
                WorkerAttendance.objects.create(
                    worker=primary,
                    date=current_date,
                    status='leave'
                )
                # Substitute is covering
                WorkerAttendance.objects.create(
                    worker=substitute,
                    date=current_date,
                    status='covered_duty',
                    check_in_time=datetime.time(7, 50 + random.randint(0, 9)),
                    check_out_time=datetime.time(20, random.randint(0, 10)),
                    is_substitute_duty=True,
                    covered_for=primary
                )
            else:
                # Primary is present
                # Seed some late days for cleaner1 on day 5 and gardener1 on day 12
                if primary == cleaner1 and day == 5:
                    WorkerAttendance.objects.create(
                        worker=primary,
                        date=current_date,
                        status='late',
                        check_in_time=datetime.time(8, 25),
                        check_out_time=datetime.time(20, 5),
                        check_in_reason="Heavy rain / local flooding delay"
                    )
                elif primary == gardener1 and day == 12:
                    WorkerAttendance.objects.create(
                        worker=primary,
                        date=current_date,
                        status='late',
                        check_in_time=datetime.time(8, 35),
                        check_out_time=datetime.time(20, 0),
                        check_in_reason="Delayed by train schedule mismatch"
                    )
                else:
                    WorkerAttendance.objects.create(
                        worker=primary,
                        date=current_date,
                        status='present',
                        check_in_time=datetime.time(7, 45 + random.randint(0, 14)),
                        check_out_time=datetime.time(20, random.randint(0, 8))
                    )
                
                # Substitute is present on their own shifts too
                if not WorkerAttendance.objects.filter(worker=substitute, date=current_date).exists():
                    WorkerAttendance.objects.create(
                        worker=substitute,
                        date=current_date,
                        status='present',
                        check_in_time=datetime.time(7, 45 + random.randint(0, 14)),
                        check_out_time=datetime.time(20, random.randint(0, 8))
                    )
                    
        # Other regular workers (cleaner3, cleaner4, gardener3, gardener4)
        for worker in other_regulars:
            if day == 5 and worker == cleaner3:
                WorkerAttendance.objects.create(
                    worker=worker,
                    date=current_date,
                    status='late',
                    check_in_time=datetime.time(8, 22),
                    check_out_time=datetime.time(20, 3),
                    check_in_reason="Traffic jam on highway bypass"
                )
            elif day == 12 and worker == gardener3:
                WorkerAttendance.objects.create(
                    worker=worker,
                    date=current_date,
                    status='late',
                    check_in_time=datetime.time(8, 41),
                    check_out_time=datetime.time(20, 1),
                    check_in_reason="Flat tire on scooter"
                )
            else:
                WorkerAttendance.objects.create(
                    worker=worker,
                    date=current_date,
                    status='present',
                    check_in_time=datetime.time(7, 45 + random.randint(0, 14)),
                    check_out_time=datetime.time(20, random.randint(0, 8))
                )

    # 3. Seed technical staff attendance (Only specific days worked)
    # plumber1: worked July 4, 12, 18
    plumber_days = [4, 12, 18]
    for d in plumber_days:
        WorkerAttendance.objects.create(
            worker=plumber1,
            date=datetime.date(2026, 7, d),
            status='present',
            check_in_time=datetime.time(9, random.randint(0, 5)),
            check_out_time=datetime.time(17, random.randint(0, 10))
        )
        
    # sparky1: worked July 6, 15, 22
    sparky_days = [6, 15, 22]
    for d in sparky_days:
        WorkerAttendance.objects.create(
            worker=sparky1,
            date=datetime.date(2026, 7, d),
            status='present',
            check_in_time=datetime.time(9, random.randint(0, 5)),
            check_out_time=datetime.time(17, random.randint(0, 10))
        )
        
    # carpenter1: worked July 10, 20
    carpenter_days = [10, 20]
    for d in carpenter_days:
        WorkerAttendance.objects.create(
            worker=carpenter1,
            date=datetime.date(2026, 7, d),
            status='present',
            check_in_time=datetime.time(9, random.randint(0, 5)),
            check_out_time=datetime.time(17, random.randint(0, 10))
        )

    print("Worker July month attendance records seeded successfully!")

if __name__ == '__main__':
    seed_worker_attendance()
