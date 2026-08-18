import os
import django
import datetime
import random

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'civicsphere_backend.settings')
django.setup()

from api.models import CustomUser, SecurityGuard, GuardLeave, GuardAttendance

def seed_attendance():
    print("Starting attendance seeding...")
    
    # 1. Create substitute guards
    subguard_day, created = SecurityGuard.objects.get_or_create(
        username='subguard_day',
        defaults={
            'email': 'subguard_day@civicsphere.com',
            'role': 'security',
            'phone_number': '+919876543220',
            'shift_type': 'day',
            'day_shift_passcode': 'dayguard',
            'night_shift_passcode': 'nightguard',
            'is_approved': True
        }
    )
    if created:
        subguard_day.set_password('subpassword')
        subguard_day.save()
        print("Created Day substitute guard: subguard_day / subpassword")
    else:
        print("Day substitute guard already exists.")

    subguard_night, created = SecurityGuard.objects.get_or_create(
        username='subguard_night',
        defaults={
            'email': 'subguard_night@civicsphere.com',
            'role': 'security',
            'phone_number': '+919876543221',
            'shift_type': 'night',
            'day_shift_passcode': 'dayguard',
            'night_shift_passcode': 'nightguard',
            'is_approved': True
        }
    )
    if created:
        subguard_night.set_password('subpassword')
        subguard_night.save()
        print("Created Night substitute guard: subguard_night / subpassword")
    else:
        print("Night substitute guard already exists.")

    # Get primary guards
    try:
        guard1 = CustomUser.objects.get(username='guard1')
        guard2 = CustomUser.objects.get(username='guard2')
    except CustomUser.DoesNotExist:
        print("Primary guards guard1 and guard2 must exist. Please run seed.py first.")
        return

    # Delete existing attendance for July for clean slate
    GuardAttendance.objects.filter(date__year=2026, date__month=7).delete()
    GuardLeave.objects.filter(leave_date__year=2026, leave_date__month=7).delete()

    # 2. Seed approved leaves in July 2026
    # guard1 leaves: July 10, July 20
    leave1_10 = GuardLeave.objects.create(
        guard=guard1,
        leave_date=datetime.date(2026, 7, 10),
        return_date=datetime.date(2026, 7, 10),
        reason="Family function / personal duty",
        status='approved',
        substitute_guard=subguard_day
    )
    leave1_20 = GuardLeave.objects.create(
        guard=guard1,
        leave_date=datetime.date(2026, 7, 20),
        return_date=datetime.date(2026, 7, 20),
        reason="Medical checkup",
        status='approved',
        substitute_guard=subguard_day
    )

    # guard2 leaves: July 15, July 25
    leave2_15 = GuardLeave.objects.create(
        guard=guard2,
        leave_date=datetime.date(2026, 7, 15),
        return_date=datetime.date(2026, 7, 15),
        reason="Out of station visit",
        status='approved',
        substitute_guard=subguard_night
    )
    leave2_25 = GuardLeave.objects.create(
        guard=guard2,
        leave_date=datetime.date(2026, 7, 25),
        return_date=datetime.date(2026, 7, 25),
        reason="Urgent household work",
        status='approved',
        substitute_guard=subguard_night
    )
    print("Leaves for July seeded successfully.")

    # 3. Generate attendance records for July 1 to July 31, 2026
    for day in range(1, 32):
        current_date = datetime.date(2026, 7, day)
        
        # --- Guard 1 (Day) ---
        if current_date in [datetime.date(2026, 7, 10), datetime.date(2026, 7, 20)]:
            # Guard 1 is on leave
            GuardAttendance.objects.create(
                guard=guard1,
                date=current_date,
                shift_type='day',
                status='leave'
            )
            # Substitute guard covering
            GuardAttendance.objects.create(
                guard=subguard_day,
                date=current_date,
                shift_type='day',
                status='covered_duty',
                check_in_time=datetime.time(7, 50 + random.randint(0, 9)),
                check_out_time=datetime.time(20, random.randint(0, 10)),
                is_substitute_duty=True,
                covered_for=guard1
            )
        else:
            # Seed 1 late day for guard1 (e.g. July 5)
            if day == 5:
                GuardAttendance.objects.create(
                    guard=guard1,
                    date=current_date,
                    shift_type='day',
                    status='late',
                    check_in_time=datetime.time(8, 25),
                    check_out_time=datetime.time(20, 5),
                    check_in_reason="Heavy traffic congestion on main highway link road"
                )
            else:
                GuardAttendance.objects.create(
                    guard=guard1,
                    date=current_date,
                    shift_type='day',
                    status='present',
                    check_in_time=datetime.time(7, 45 + random.randint(0, 14)),
                    check_out_time=datetime.time(20, random.randint(0, 8))
                )

        # --- Guard 2 (Night) ---
        if current_date in [datetime.date(2026, 7, 15), datetime.date(2026, 7, 25)]:
            # Guard 2 is on leave
            GuardAttendance.objects.create(
                guard=guard2,
                date=current_date,
                shift_type='night',
                status='leave'
            )
            # Substitute guard covering
            GuardAttendance.objects.create(
                guard=subguard_night,
                date=current_date,
                shift_type='night',
                status='covered_duty',
                check_in_time=datetime.time(19, 50 + random.randint(0, 9)),
                check_out_time=datetime.time(8, random.randint(0, 10)),
                is_substitute_duty=True,
                covered_for=guard2
            )
        else:
            # Seed 1 late night for guard2 (e.g. July 18)
            if day == 18:
                GuardAttendance.objects.create(
                    guard=guard2,
                    date=current_date,
                    shift_type='night',
                    status='late',
                    check_in_time=datetime.time(20, 35),
                    check_out_time=datetime.time(8, 2),
                    check_in_reason="Delayed by local transit bus breakdown"
                )
            else:
                GuardAttendance.objects.create(
                    guard=guard2,
                    date=current_date,
                    shift_type='night',
                    status='present',
                    check_in_time=datetime.time(19, 45 + random.randint(0, 14)),
                    check_out_time=datetime.time(8, random.randint(0, 8))
                )

    print("July month attendance records seeded successfully for day/night guards and substitutes!")

if __name__ == '__main__':
    seed_attendance()
