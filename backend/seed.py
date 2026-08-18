import os
import django
import sys
import random
from datetime import date, timedelta, datetime, timezone as dt_timezone
from django.utils import timezone

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'civicsphere_backend.settings')
django.setup()

from api.models import CustomUser, Notice, MaintenanceRequest, VisitorLog, AmenityBooking, Resident, SecurityGuard, MaintenanceBill, Event, Worker, WorkerLeave
from django.contrib.auth.models import Group, Permission

def seed_db():
    print("Seeding database...")
    
    # 1. Create Users
    # Clear existing users, notices, bookings, and logs to prevent duplicates
    CustomUser.objects.all().delete()
    
    # Create Admin
    admin = CustomUser.objects.create_superuser(
        username='admin',
        email='admin@civicsphere.com',
        password='adminpassword',
        role='admin',
        is_approved=True
    )
    print("Admin user created: admin / adminpassword")
    
    # Create Security Guards
    guard1 = SecurityGuard.objects.create_user(
        username='guard1',
        email='guard1@civicsphere.com',
        password='guardpassword',
        role='security',
        phone_number='+919876543210',
        shift_type='day',
        day_shift_passcode='dayguard',
        night_shift_passcode='nightguard',
        is_approved=True
    )
    guard2 = SecurityGuard.objects.create_user(
        username='guard2',
        email='guard2@civicsphere.com',
        password='guardpassword',
        role='security',
        phone_number='+919876543211',
        shift_type='night',
        day_shift_passcode='dayguard',
        night_shift_passcode='nightguard',
        is_approved=True
    )
    guard3 = SecurityGuard.objects.create_user(
        username='guard3',
        email='guard3@civicsphere.com',
        password='guardpassword',
        role='security',
        phone_number='+919876543212',
        shift_type='day',
        day_shift_passcode='dayguard',
        night_shift_passcode='nightguard',
        is_approved=True
    )
    guard4 = SecurityGuard.objects.create_user(
        username='guard4',
        email='guard4@civicsphere.com',
        password='guardpassword',
        role='security',
        phone_number='+919876543213',
        shift_type='night',
        day_shift_passcode='dayguard',
        night_shift_passcode='nightguard',
        is_approved=True
    )
    print("Approved Guard users created: guard1, guard2, guard3, guard4")

    # 1.5 Create Workers
    worker_categories = {
        'cleaning': ['cleaner1', 'cleaner2', 'cleaner3', 'cleaner4'],
        'plumber': ['plumber1', 'plumber2', 'plumber3', 'plumber4'],
        'electrician': ['sparky1', 'sparky2', 'sparky3', 'sparky4'],
        'gardener': ['gardener1', 'gardener2', 'gardener3', 'gardener4'],
        'carpenter': ['carpenter1', 'carpenter2', 'carpenter3', 'carpenter4']
    }
    
    for category, names in worker_categories.items():
        for name in names:
            Worker.objects.create_user(
                username=name,
                email=f"{name}@civicsphere.com",
                password='workerpassword',
                role='worker',
                phone_number='555-888-000' + str(random.randint(1, 9)),
                category=category,
                is_approved=True
            )
            print(f"Worker created: {name} / workerpassword (Category: {category})")

    # Generate approved residents following the pattern (5 for each series A, B, C, D)
    flat_list = []
    for letter in ['A', 'B', 'C', 'D']:
        for i in range(1, 6):
            flat_list.append(f"{letter}-10{i}")
    
    resident_objects = {}
    interests_options = [
        "sports,wellness",
        "social,wellness",
        "sports,social",
        "wellness,kids",
        "social,tech",
        "sports,tech",
        "wellness,social,kids",
        "sports,wellness,social"
    ]
    for idx, flat_no in enumerate(flat_list):
        flat_clean = flat_no.lower().replace('-', '')
        uname = f"res_{flat_clean}"
        pwd = f"pass_{flat_clean}"
        fam_count = (idx % 4) + 1
        res_interests = interests_options[idx % len(interests_options)]
        
        res_user = Resident.objects.create_user(
            username=uname,
            email=f"{uname}@civicsphere.com",
            password=pwd,
            role='resident',
            flat_number=flat_no,
            phone_number=f"5550100{idx+1:02d}",
            family_members=fam_count,
            is_approved=True,
            interests=res_interests,
            date_joined=datetime(2026, 6, 1 + (idx % 15), 10, 0, tzinfo=dt_timezone.utc) if idx % 2 == 0 else datetime(2026, 7, 1 + (idx % 15), 10, 0, tzinfo=dt_timezone.utc)
        )
        resident_objects[uname] = res_user
        print(f"Resident created: {uname} / {pwd} (Flat {flat_no})")
        
    # Create the demo resident user for email and penalty tests
    res_real = Resident.objects.create_user(
        username='res_real',
        email='realemail@example.com',
        password='pass_real',
        role='resident',
        flat_number='A-106',
        phone_number='555010099',
        family_members=3,
        is_approved=True,
        interests='sports,wellness',
        date_joined=datetime(2026, 6, 12, 10, 0, tzinfo=dt_timezone.utc)
    )
    resident_objects['res_real'] = res_real
    print("Resident created: res_real / pass_real (Flat A-106) with custom email capabilities")
        
    res_a102 = resident_objects['res_a102']
    res_b105 = resident_objects['res_b105']
    res_a105 = resident_objects['res_a105']
    res_b102 = resident_objects['res_b102']
    res_c101 = resident_objects['res_c101']
    
    # Add pending residents for approval tab review
    res_pending1 = Resident.objects.create_user(
        username='res_a106',
        email='res_a106@civicsphere.com',
        password='pass_a106',
        role='resident',
        flat_number='A-106',
        phone_number='5550100999',
        family_members=4,
        is_approved=False
    )
    res_pending2 = Resident.objects.create_user(
        username='res_b106',
        email='res_b106@civicsphere.com',
        password='pass_b106',
        role='resident',
        flat_number='B-106',
        phone_number='5550100888',
        family_members=2,
        is_approved=False
    )
    print("Pending Resident users created: res_a106 / pass_a106, res_b106 / pass_b106")

    # 2. Create Notices
    Notice.objects.all().delete()
    Notice.objects.create(
        title="♻️ Mandatory Waste Segregation",
        content=(
            "Dear Residents,\n\n"
            "Starting Monday, waste segregation into Dry (Blue bin) and Wet (Green bin) is mandatory. "
            "Please ensure you segregate household waste before handing it over to the collection staff.\n\n"
            "Non-compliance will attract a penalty. Thank you for your support in keeping our community green!"
        ),
        author=admin,
        created_at=timezone.now() - timedelta(days=5),
        priority="normal"
    )
    
    Notice.objects.create(
        title="🏊 Swimming Pool Closure for Maintenance",
        content=(
            "Attention Swimmers,\n\n"
            "The swimming pool will be closed for quarterly deep-cleaning and tiling repairs on Monday and Tuesday next week. "
            "It will reopen on Wednesday morning. We apologize for any inconvenience."
        ),
        author=admin,
        created_at=timezone.now() - timedelta(days=3),
        priority="normal"
    )
    
    Notice.objects.create(
        title="🎉 Independence Day Celebrations!",
        content=(
            "Dear Neighbors,\n\n"
            "You are cordially invited to our annual Independence Day Flag Hoisting ceremony followed by cultural programs "
            "and high tea in the clubhouse garden. Timings: August 15th, 8:30 AM onwards. Let's celebrate together!"
        ),
        author=admin,
        created_at=timezone.now() - timedelta(days=1),
        priority="normal"
    )

    Notice.objects.create(
        title="⚡ Scheduled Power Outage Announcement",
        content=(
            "Dear Residents,\n\n"
            "Please note that there will be a scheduled power shutdown on Saturday from 10:00 AM to 1:00 PM for substation maintenance. "
            "Backups will be active for elevators and common area lighting only. Kindly plan accordingly."
        ),
        author=admin,
        created_at=timezone.now(),
        priority="normal"
    )

    Notice.objects.create(
        title="🚰 Emergency Water Outage Tomorrow",
        content=(
            "Dear Residents,\n\n"
            "An emergency main pipeline repair is scheduled for tomorrow between 09:00 AM and 12:00 PM. "
            "Water supply will be completely suspended during this period. Please store sufficient water in advance."
        ),
        author=admin,
        created_at=timezone.now() + timedelta(minutes=5),
        priority="high"
    )

    Notice.objects.create(
        title="🚨 Fire Alarm System Inspection & Testing",
        content=(
            "Attention Residents,\n\n"
            "Annual fire alarm and sprinkler testing will be conducted tomorrow afternoon from 02:00 PM to 04:00 PM. "
            "Alarms will sound intermittently. This is a routine drill, please do not be alarmed."
        ),
        author=admin,
        created_at=timezone.now() + timedelta(minutes=10),
        priority="high"
    )
    print("Sample notices (including High Priority pinned notices) seeded successfully.")

    # 3. Create Maintenance Requests
    MaintenanceRequest.objects.all().delete()
    
    cleaner1 = Worker.objects.get(username='cleaner1')
    cleaner2 = Worker.objects.get(username='cleaner2')
    plumber1 = Worker.objects.get(username='plumber1')
    plumber2 = Worker.objects.get(username='plumber2')
    sparky1 = Worker.objects.get(username='sparky1')
    gardener1 = Worker.objects.get(username='gardener1')
    carpenter1 = Worker.objects.get(username='carpenter1')

    # Cleaner 1 Tasks
    MaintenanceRequest.objects.create(
        resident=res_a102,
        title="Lobby elevator corridor cleanup",
        description="Spilled milk in front of elevator lobby A-102. Sticky floor hazard.",
        category="cleanup",
        priority="medium",
        status="resolved",
        assigned_to="cleaner1",
        assigned_worker=cleaner1,
        completion_note="Mopped lobby floor with sanitizer and kept warning sign."
    )
    MaintenanceRequest.objects.create(
        resident=res_b105,
        title="Staircase B deep cleaning",
        description="Staircase B steps are muddy and require a deep scrubbing.",
        category="cleanup",
        priority="low",
        status="resolved",
        assigned_to="cleaner1",
        assigned_worker=cleaner1,
        completion_note="Scrubbed and washed the entire Staircase B from top floor to basement."
    )
    MaintenanceRequest.objects.create(
        resident=res_a105,
        title="Trash bin overflowing in A Block",
        description="The common collection bin near flat A-105 elevator is overflowing.",
        category="cleanup",
        priority="low",
        status="accepted",
        assigned_to="cleaner1",
        assigned_worker=cleaner1
    )
    MaintenanceRequest.objects.create(
        resident=res_a102,
        title="Clubhouse washroom floor mop",
        description="Water spill on the clubhouse toilet floor needs immediate mopping.",
        category="cleanup",
        priority="medium",
        status="in_progress",
        assigned_to="cleaner1",
        assigned_worker=cleaner1
    )

    # Plumber 1 Tasks
    MaintenanceRequest.objects.create(
        resident=res_b105,
        title="Kitchen sink water pipe leak",
        description="Water is leaking slowly from joint beneath kitchen sink, pooling in cabinet.",
        category="plumbing",
        priority="high",
        status="resolved",
        assigned_to="plumber1",
        assigned_worker=plumber1,
        completion_note="Replaced washers and tightened the joint seal completely."
    )
    MaintenanceRequest.objects.create(
        resident=res_a105,
        title="Bathroom shower head replace",
        description="Shower head has accumulated mineral scaling. Replace it with a new one.",
        category="plumbing",
        priority="low",
        status="resolved",
        assigned_to="plumber1",
        assigned_worker=plumber1,
        completion_note="Replaced with a brand new steel shower head and verified water flow."
    )
    MaintenanceRequest.objects.create(
        resident=res_a102,
        title="Common washroom faucet broken",
        description="The handle of washroom faucet has come off.",
        category="plumbing",
        priority="medium",
        status="in_progress",
        assigned_to="plumber1",
        assigned_worker=plumber1
    )
    MaintenanceRequest.objects.create(
        resident=res_real,
        title="Toilet flush valve jamming",
        description="The flush tank valve occasionally jams, causing continuous water flow.",
        category="plumbing",
        priority="medium",
        status="pending",
        assigned_to="plumber1",
        assigned_worker=plumber1
    )

    # Sparky 1 Tasks
    MaintenanceRequest.objects.create(
        resident=res_a102,
        title="Corridor light bulb flickers",
        description="Balcony corridor ceiling light flickers continuously, annoying at night.",
        category="electrical",
        priority="low",
        status="resolved",
        assigned_to="sparky1",
        assigned_worker=sparky1,
        completion_note="Replaced flicker bulb with new Syska LED 9W bulb."
    )
    MaintenanceRequest.objects.create(
        resident=res_b102,
        title="Living room fan regulator repair",
        description="Fan regulator only runs at max speed. Needs regulator block replacement.",
        category="electrical",
        priority="medium",
        status="resolved",
        assigned_to="sparky1",
        assigned_worker=sparky1,
        completion_note="Replaced the step regulator in the modular board."
    )
    MaintenanceRequest.objects.create(
        resident=res_b102,
        title="Burnt AC switch socket box",
        description="The AC switch switchboard smells charred after use. Needs inspection.",
        category="electrical",
        priority="urgent",
        status="pending",
        assigned_to="sparky1",
        assigned_worker=sparky1
    )
    MaintenanceRequest.objects.create(
        resident=res_c101,
        title="Balcony socket no power",
        description="Power socket in balcony is not active. Wiring needs to be checked.",
        category="electrical",
        priority="low",
        status="accepted",
        assigned_to="sparky1",
        assigned_worker=sparky1
    )

    # Gardener 1 Tasks
    MaintenanceRequest.objects.create(
        resident=res_c101,
        title="Backyard hedges trim request",
        description="The hedges on backyard side are overgrowing into balcony grilles.",
        category="gardening",
        priority="low",
        status="resolved",
        assigned_to="gardener1",
        assigned_worker=gardener1,
        completion_note="Trimmed the hedges and removed dry twigs."
    )
    MaintenanceRequest.objects.create(
        resident=res_a102,
        title="Watering system pipe setup",
        description="Lay down the temporary garden hose pipe along the side perimeter.",
        category="gardening",
        priority="low",
        status="resolved",
        assigned_to="gardener1",
        assigned_worker=gardener1,
        completion_note="Laid 50m green hose along perimeter and secured nozzles."
    )
    MaintenanceRequest.objects.create(
        resident=res_b105,
        title="Pruning dry branches near balcony",
        description="Dry branches from nearby mango tree are rubbing against balcony window.",
        category="gardening",
        priority="medium",
        status="resolved",
        assigned_to="gardener1",
        assigned_worker=gardener1,
        completion_note="Cut down the dry rubbing branches using pruning shears."
    )
    MaintenanceRequest.objects.create(
        resident=res_c101,
        title="Fertilizer spraying in garden",
        description="Sprinkle organic feed/fertilizer onto common lawn and flowerbed areas.",
        category="gardening",
        priority="low",
        status="pending",
        assigned_to="gardener1",
        assigned_worker=gardener1
    )

    # Carpenter 1 Tasks
    MaintenanceRequest.objects.create(
        resident=res_b105,
        title="Master bed closet door loose hinges",
        description="Master wardrobe door hinge is loose and squeaks loudly.",
        category="carpentry",
        priority="medium",
        status="resolved",
        assigned_to="carpenter1",
        assigned_worker=carpenter1,
        completion_note="Aligned door hinges and lubricated with grease."
    )
    MaintenanceRequest.objects.create(
        resident=res_real,
        title="Main entrance wooden door alignment",
        description="Main entrance heavy teak door scrapes on floor tile when closing.",
        category="carpentry",
        priority="high",
        status="resolved",
        assigned_to="carpenter1",
        assigned_worker=carpenter1,
        completion_note="Shaved 2mm off the bottom edge of teak door to prevent scraping."
    )
    MaintenanceRequest.objects.create(
        resident=res_a105,
        title="Balcony wooden drawer stuck",
        description="The wooden drawer chest in balcony is jammed and won't slide open.",
        category="carpentry",
        priority="low",
        status="pending",
        assigned_to="carpenter1",
        assigned_worker=carpenter1
    )
    MaintenanceRequest.objects.create(
        resident=res_b102,
        title="Kitchen cabinet drawer handle replacement",
        description="The chrome pull handle of middle kitchen cabinet is broken.",
        category="carpentry",
        priority="low",
        status="in_progress",
        assigned_to="carpenter1",
        assigned_worker=carpenter1
    )

    # Cleaner 2 Tasks
    MaintenanceRequest.objects.create(
        resident=res_c101,
        title="Parking lot oil spill wash",
        description="Engine oil spill in slot C-101 is slippery and dangerous.",
        category="cleanup",
        priority="high",
        status="resolved",
        assigned_to="cleaner2",
        assigned_worker=cleaner2,
        completion_note="Sprinkled sawdust to absorb oil, then scrubbed with degreaser agent."
    )
    MaintenanceRequest.objects.create(
        resident=res_b105,
        title="Terrace garbage collection",
        description="Collect plastic bottles and bags left on common terrace after evening walk.",
        category="cleanup",
        priority="low",
        status="resolved",
        assigned_to="cleaner2",
        assigned_worker=cleaner2,
        completion_note="Cleared all litter from terrace and empty trash containers."
    )
    MaintenanceRequest.objects.create(
        resident=res_a102,
        title="Basement cleanup request",
        description="Basement parking pillar B12 has accumulated spiderwebs and dust.",
        category="cleanup",
        priority="low",
        status="pending",
        assigned_to="cleaner2",
        assigned_worker=cleaner2
    )

    # Plumber 2 Tasks
    MaintenanceRequest.objects.create(
        resident=res_b102,
        title="Main water line pressure check",
        description="Verify water pressure block flow rate on flat B-102 inlet valve.",
        category="plumbing",
        priority="medium",
        status="resolved",
        assigned_to="plumber2",
        assigned_worker=plumber2,
        completion_note="Checked pressure using gauge. It was within safe 3.2 bar range."
    )
    MaintenanceRequest.objects.create(
        resident=res_c101,
        title="Geyser inlet pipe connection",
        description="Geyser inlet flexi metal hose has pinhole leakage. Replace hose pipe.",
        category="plumbing",
        priority="medium",
        status="resolved",
        assigned_to="plumber2",
        assigned_worker=plumber2,
        completion_note="Replaced with heavy-duty braided steel flex inlet pipe."
    )
    MaintenanceRequest.objects.create(
        resident=res_real,
        title="Washbasin blockage in kitchen",
        description="Kitchen washbasin drains very slowly. Needs industrial chemical clearing or siphon clean.",
        category="plumbing",
        priority="high",
        status="in_progress",
        assigned_to="plumber2",
        assigned_worker=plumber2
    )

    # General / Unassigned Tasks
    MaintenanceRequest.objects.create(
        resident=res_c101,
        title="Main corridor wall painting touchup",
        description="A spot of wall paint scratched during sofa move. Touchup paint needed.",
        category="others",
        priority="low",
        status="pending",
        assigned_to=""
    )
    print("Expanded sample maintenance requests seeded.")

    # 4. Create Visitor Logs
    VisitorLog.objects.all().delete()
    # Past delivery checked out
    VisitorLog.objects.create(
        name="James Anderson",
        phone="5554443322",
        flat_number="A-102",
        vehicle_number="NY-990-221",
        purpose="Delivery (Amazon)",
        check_in_time=timezone.now() - timedelta(hours=3),
        check_out_time=timezone.now() - timedelta(hours=2.5),
        status="checked_out",
        is_pre_approved=False,
        created_by=guard1
    )
    # Guest inside now
    VisitorLog.objects.create(
        name="Robert Dowry",
        phone="5558887766",
        flat_number="B-105",
        vehicle_number="CA-552-334",
        purpose="Guest/Relative",
        check_in_time=timezone.now() - timedelta(hours=1),
        status="inside",
        is_pre_approved=False,
        created_by=guard1
    )
    # Pre-approved visitor (not checked in yet)
    VisitorLog.objects.create(
        name="Alice Carter",
        phone="5552221199",
        flat_number="A-102",
        purpose="Friend (Dinner)",
        pass_code="982341",
        is_pre_approved=True,
        status="pre_approved",
        created_by=res_a102
    )
    # Another guest inside
    VisitorLog.objects.create(
        name="Sarah Connor",
        phone="5557778881",
        flat_number="A-105",
        purpose="Personal Trainer",
        check_in_time=timezone.now() - timedelta(minutes=40),
        status="inside",
        is_pre_approved=False,
        created_by=guard2
    )
    # Checked out plumber
    VisitorLog.objects.create(
        name="John Watson",
        phone="5551112222",
        flat_number="B-102",
        purpose="Society Plumbing Maintenance",
        check_in_time=timezone.now() - timedelta(hours=5),
        check_out_time=timezone.now() - timedelta(hours=4),
        status="checked_out",
        is_pre_approved=False,
        created_by=guard1
    )
    print("Sample visitor logs seeded.")

    # 5. Create Amenity Bookings
    AmenityBooking.objects.all().delete()
    
    amenity_choices = ['gym', 'clubhouse', 'swimming_pool', 'tennis_court']
    status_choices = ['approved', 'approved', 'cancelled']
    slots = ["06:00 - 08:00", "08:00 - 10:00", "16:00 - 18:00", "18:00 - 20:00", "20:00 - 22:00"]
    
    for r_idx, (r_username, r_user) in enumerate(resident_objects.items()):
        # Seed 2 bookings for each resident to ensure rich activity data
        for i in range(2):
            amenity = amenity_choices[(r_idx + i) % len(amenity_choices)]
            booking_status = status_choices[(r_idx * (i + 1)) % len(status_choices)]
            booking_date = date.today() + timedelta(days=(r_idx * 2 + i + 1))
            slot = slots[(r_idx + i * 3) % len(slots)]
            
            AmenityBooking.objects.create(
                resident=r_user,
                amenity_name=amenity,
                booking_date=booking_date,
                time_slot=slot,
                status=booking_status
            )
            
        # Seed 1-2 past bookings in July 2026 for monthly review analytics
        july_booking_count = 1 if r_idx % 2 == 0 else 2
        for j in range(july_booking_count):
            july_amenity = amenity_choices[(r_idx + j + 2) % len(amenity_choices)]
            # Assign unique days of the month to each resident to guarantee zero overlaps
            day_of_month = (r_idx + 1) if j == 0 else (r_idx + 5)
            july_date = date(2026, 7, day_of_month)
            july_slot = slots[(r_idx + j * 2) % len(slots)]
            
            AmenityBooking.objects.create(
                resident=r_user,
                amenity_name=july_amenity,
                booking_date=july_date,
                time_slot=july_slot,
                status='approved'
            )
    print("Dynamic resident amenity bookings (including July review data) seeded.")
    
    # Seed 6 static bookings for specific conflict validation testing (August 20, 2026)
    conflict_date = date(2026, 8, 20)
    conflict_bookings_data = [
        ('res_a101', 'gym', "18:00 - 20:00"),
        ('res_a102', 'clubhouse', "16:00 - 18:00"),
        ('res_a103', 'swimming_pool', "08:00 - 10:00"),
        ('res_a104', 'tennis_court', "18:00 - 20:00"),
        ('res_a105', 'gym', "06:00 - 08:00"),
        ('res_b101', 'clubhouse', "18:00 - 20:00"),
    ]
    
    for uname, amenity, slot in conflict_bookings_data:
        r_user = resident_objects.get(uname)
        if r_user:
            # Delete any dynamic booking that could clash
            AmenityBooking.objects.filter(amenity_name=amenity, booking_date=conflict_date, time_slot=slot, status='approved').delete()
            AmenityBooking.objects.create(
                resident=r_user,
                amenity_name=amenity,
                booking_date=conflict_date,
                time_slot=slot,
                status='approved'
            )
    print("Static conflict testing amenity bookings seeded successfully.")



    # Seed Maintenance Bills
    MaintenanceBill.objects.all().delete()
    print("Seeding maintenance bills...")
    
    # Fetch all active resident users
    residents_list = CustomUser.objects.filter(role='resident', is_approved=True)
    
    for idx, r_user in enumerate(residents_list):
        flat_no = getattr(getattr(r_user, 'resident', None), 'flat_number', 'N/A')
        
        # Determine the signup month (6 = June, 7 = July, etc.)
        signup_month = r_user.date_joined.month
        
        # June 2026 (Only if they registered in June or before)
        if signup_month <= 6:
            MaintenanceBill.objects.create(
                resident=r_user,
                amount=150.00,
                due_date=date(2026, 6, 10),
                billing_month="June 2026",
                status="paid",
                payment_date=timezone.now() - timedelta(days=55 - (idx % 5)),
                penalty_amount=0.0
            )
            
        # July 2026 (Only if they registered in July or before)
        if signup_month <= 7:
            # July 2026 (Paid by most, unpaid overdue for 7 flats, res_real has penalty pre-applied)
            is_overdue_flat = r_user.username in ['res_a102', 'res_b105', 'res_c101', 'res_d103', 'res_a104', 'res_b102', 'res_c104']
            if r_user.username == 'res_real':
                MaintenanceBill.objects.create(
                    resident=r_user,
                    amount=150.00,
                    due_date=date(2026, 7, 10),
                    billing_month="July 2026",
                    status="overdue",
                    payment_date=None,
                    penalty_amount=50.00,
                    penalty_reason="AI Compliance Audit: July maintenance dues unpaid past grace period. Auto-accrued late penalty to support community common area electricity backup reserves."
                )
            elif is_overdue_flat:
                MaintenanceBill.objects.create(
                    resident=r_user,
                    amount=150.00,
                    due_date=date(2026, 7, 10),
                    billing_month="July 2026",
                    status="unpaid",
                    payment_date=None,
                    penalty_amount=0.0,
                    penalty_reason=None
                )
            else:
                # Paid on time
                MaintenanceBill.objects.create(
                    resident=r_user,
                    amount=150.00,
                    due_date=date(2026, 7, 10),
                    billing_month="July 2026",
                    status="paid",
                    payment_date=timezone.now() - timedelta(days=23 - (idx % 3)),
                    penalty_amount=0.0
                )
            
        # August 2026 (Unpaid/Outstanding for all, due Aug 10, 2026)
        MaintenanceBill.objects.create(
            resident=r_user,
            amount=150.00,
            due_date=date(2026, 8, 10),
            billing_month="August 2026",
            status="unpaid",
            payment_date=None,
            penalty_amount=0.0
        )
    print("Maintenance bills seeded successfully.")
    
    # Seed Events
    Event.objects.all().delete()
    events_data = [
        {
            "title": "Yoga & Wellness Morning",
            "description": "Start your day with a peaceful yoga session. Bring your own mat. Complimentary herbal tea will be served.",
            "date": date(2026, 8, 15),
            "time": "07:00 AM - 08:30 AM",
            "venue": "Central Lawn",
            "category": "wellness"
        },
        {
            "title": "Weekend Tennis Tournament",
            "description": "Annual society singles tennis tournament. Friendly competition with exciting trophies for the winners!",
            "date": date(2026, 8, 22),
            "time": "04:00 PM - 07:30 PM",
            "venue": "Tennis Court",
            "category": "sports"
        },
        {
            "title": "Society Rooftop BBQ & Mixer",
            "description": "Meet and greet your neighbors with delicious grilled food, drinks, and lively ambient music. All towers invited.",
            "date": date(2026, 8, 29),
            "time": "06:30 PM - 10:00 PM",
            "venue": "Clubhouse Rooftop Terrace",
            "category": "social"
        },
        {
            "title": "Kids Art & Crafts Workshop",
            "description": "Fun-filled creative canvas painting and clay crafts class for children aged 5-12. Painting kits provided.",
            "date": date(2026, 8, 18),
            "time": "10:30 AM - 12:30 PM",
            "venue": "Clubhouse Hall A",
            "category": "kids"
        },
        {
            "title": "Smart Home Tech & Security Workshop",
            "description": "Learn how to integrate local smart assistants, fire detection automations, and secure locks into your flats.",
            "date": date(2026, 8, 25),
            "time": "05:00 PM - 06:30 PM",
            "venue": "Community Hall",
            "category": "tech"
        }
    ]
    for event_info in events_data:
        Event.objects.create(**event_info)
    print("Society events seeded successfully.")

    # Seed Notifications
    from api.models import Notification
    Notification.objects.all().delete()
    
    # 1. Private check-in notification for res_a101
    Notification.objects.create(
        resident=resident_objects['res_a101'],
        title="Guest Checked In 🚪",
        message="Visitor 'Marcus Aurelius' (Delivery (FedEx)) has checked in at the gate for your unit A-101.",
        notification_type="visitor",
        created_at=timezone.now() - timedelta(hours=2)
    )

    # 2. General announcement notification for all (resident=None)
    Notification.objects.create(
        resident=None,
        title="📢 Scheduled Maintenance Update",
        message="Water tanks will be cleaned this Thursday. Brief water supply interruption might occur from 2 PM to 4 PM.",
        notification_type="info",
        created_at=timezone.now() - timedelta(hours=5)
    )

    # 3. Emergency alarm notification for all (resident=None)
    Notification.objects.create(
        resident=None,
        title="🚨 Emergency Alarm: Fire Outbreak",
        message="A FIRE emergency alert was triggered by Gate Security. Evacuate common areas and follow evacuation routes immediately.",
        notification_type="emergency",
        created_at=timezone.now() - timedelta(minutes=45)
    )
    print("Sample notifications seeded successfully.")

    # Seed Vehicles
    from api.models import Vehicle, RFIDScanLog
    Vehicle.objects.all().delete()
    RFIDScanLog.objects.all().delete()
    
    # 1. Toyota Camry for res_a101
    Vehicle.objects.create(
        resident=resident_objects['res_a101'],
        license_plate="TX-77A-9982",
        brand_model="Toyota Camry (Silver)",
        vehicle_type="car",
        parking_slot="A-P01",
        status="approved",
        rfid_tag="RF-A101"
    )

    # 2. Tesla Model Y (EV) for res_a102
    Vehicle.objects.create(
        resident=resident_objects['res_a102'],
        license_plate="CA-88B-1120",
        brand_model="Tesla Model Y (White)",
        vehicle_type="ev",
        parking_slot="A-P02",
        status="approved",
        rfid_tag="RF-A102"
    )

    # 3. Honda Civic for res_b101
    Vehicle.objects.create(
        resident=resident_objects['res_b101'],
        license_plate="NY-33C-4456",
        brand_model="Honda Civic (Black)",
        vehicle_type="car",
        parking_slot="B-P01",
        status="approved",
        rfid_tag="RF-B101"
    )

    # 4. Vespa Scooter (Two-Wheeler) for res_b102
    Vehicle.objects.create(
        resident=resident_objects['res_b102'],
        license_plate="FL-55D-8877",
        brand_model="Vespa GTS 300 (Red)",
        vehicle_type="bike",
        parking_slot="B-P02",
        status="approved",
        rfid_tag="RF-B102"
    )

    # 5. Pending request 1: Mercedes Benz for res_a103 (Block A)
    Vehicle.objects.create(
        resident=resident_objects['res_a103'],
        license_plate="NJ-99E-1234",
        brand_model="Mercedes-Benz C-Class (Blue)",
        vehicle_type="car",
        parking_slot=None,
        status="pending"
    )

    # 6. Pending request 2: Ford Mustang for res_b103 (Block B)
    Vehicle.objects.create(
        resident=resident_objects['res_b103'],
        license_plate="MI-88F-5678",
        brand_model="Ford Mustang GT (Yellow)",
        vehicle_type="car",
        parking_slot=None,
        status="pending"
    )

    # 7. Pending request 3: Chevrolet Bolt for res_c101 (Block C)
    Vehicle.objects.create(
        resident=resident_objects['res_c101'],
        license_plate="OR-77G-4321",
        brand_model="Chevrolet Bolt EV (Silver)",
        vehicle_type="ev",
        parking_slot=None,
        status="pending"
    )

    # 8. Pending request 4: Harley Davidson for res_d101 (Block D)
    Vehicle.objects.create(
        resident=resident_objects['res_d101'],
        license_plate="WI-66H-8765",
        brand_model="Harley-Davidson Iron 883 (Black)",
        vehicle_type="bike",
        parking_slot=None,
        status="pending"
    )

    # 9. Pending request 5: BMW 3 Series for res_a104 (Block A)
    Vehicle.objects.create(
        resident=resident_objects['res_a104'],
        license_plate="NY-55J-0987",
        brand_model="BMW 330i (White)",
        vehicle_type="car",
        parking_slot=None,
        status="pending"
    )
    print("Sample vehicles seeded successfully.")

    # Seed sample RFID Gate Sweeps
    v_camry = Vehicle.objects.filter(license_plate="TX-77A-9982").first()
    v_tesla = Vehicle.objects.filter(license_plate="CA-88B-1120").first()

    RFIDScanLog.objects.create(
        tag_id="RF-A101",
        license_plate="TX-77A-9982",
        status="authorized",
        vehicle=v_camry,
        created_at=timezone.now() - timedelta(minutes=15)
    )

    RFIDScanLog.objects.create(
        tag_id="RF-A102",
        license_plate="CA-88B-1120",
        status="authorized",
        vehicle=v_tesla,
        created_at=timezone.now() - timedelta(minutes=8)
    )

    RFIDScanLog.objects.create(
        tag_id="RF-UNKN99",
        license_plate="UNKNOWN",
        status="unauthorized",
        vehicle=None,
        created_at=timezone.now() - timedelta(minutes=2)
    )
    print("Sample RFID scan logs seeded successfully.")

    # Seed Polls and Votes
    from api.models import Poll, Vote
    Poll.objects.all().delete()
    Vote.objects.all().delete()

    poll1 = Poll.objects.create(
        question="Should we repaint the building exterior this summer?",
        description="The exterior paint is starting to chip and weather. We are proposing a modern light gray and blue accent theme.",
        options=["Yes, proceed with repaint", "No, delay to next year", "Abstain"],
        is_active=True
    )

    poll2 = Poll.objects.create(
        question="Should we upgrade the gymnasium equipment?",
        description="We propose replacing the current treadmills with newer commercial-grade machines and adding a dual-pulley station. This will require a one-time amenity contribution of $45 per flat.",
        options=["Yes, upgrade now", "No, keep current equipment", "Abstain"],
        is_active=True
    )

    poll3 = Poll.objects.create(
        question="Should we implement 24/7 security guard patrol at the secondary block gates?",
        description="Currently, secondary gates are locked after 10 PM. Having a dedicated guard round-the-clock will increase our annual security budget by 10%.",
        options=["Yes, increase security", "No, current locks are sufficient"],
        is_active=False # Closed poll
    )

    # Cast votes from old resident accounts
    # Poll 1 votes
    Vote.objects.create(
        poll=poll1,
        flat_number="A-101",
        resident=resident_objects['res_a101'],
        option="Yes, proceed with repaint"
    )
    Vote.objects.create(
        poll=poll1,
        flat_number="A-102",
        resident=resident_objects['res_a102'],
        option="No, delay to next year"
    )
    Vote.objects.create(
        poll=poll1,
        flat_number="B-101",
        resident=resident_objects['res_b101'],
        option="Yes, proceed with repaint"
    )

    # Poll 2 votes
    Vote.objects.create(
        poll=poll2,
        flat_number="B-101",
        resident=resident_objects['res_b101'],
        option="Yes, upgrade now"
    )
    Vote.objects.create(
        poll=poll2,
        flat_number="B-102",
        resident=resident_objects['res_b102'],
        option="Abstain"
    )

    # Poll 3 (closed) votes
    Vote.objects.create(
        poll=poll3,
        flat_number="A-101",
        resident=resident_objects['res_a101'],
        option="Yes, increase security"
    )
    Vote.objects.create(
        poll=poll3,
        flat_number="A-102",
        resident=resident_objects['res_a102'],
        option="No, current locks are sufficient"
    )
    Vote.objects.create(
        poll=poll3,
        flat_number="B-101",
        resident=resident_objects['res_b101'],
        option="No, current locks are sufficient"
    )

    print("Sample community polls and votes seeded successfully.")
    print("Database seeding completed successfully!")

if __name__ == '__main__':
    seed_db()
