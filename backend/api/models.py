from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
import uuid

class CustomUser(AbstractUser):
    ROLE_CHOICES = (
        ('admin', 'Admin'),
        ('resident', 'Resident'),
        ('security', 'Security Guard'),
        ('worker', 'Worker'),
    )
    
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='resident')
    is_approved = models.BooleanField(default=False)

    # Resolve reverse accessor clashes
    groups = models.ManyToManyField(
        'auth.Group',
        related_name='custom_user_set',
        blank=True,
        help_text='The groups this user belongs to.',
        verbose_name='groups',
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        related_name='custom_user_permissions_set',
        blank=True,
        help_text='Specific permissions for this user.',
        verbose_name='user permissions',
    )

    def __str__(self):
        return f"{self.username} ({self.role})"

class Resident(CustomUser):
    flat_number = models.CharField(max_length=20)
    phone_number = models.CharField(max_length=15, blank=True, null=True)
    family_members = models.IntegerField(default=1)
    interests = models.TextField(blank=True, null=True, default='')

    class Meta:
        verbose_name = 'Resident'
        verbose_name_plural = 'Residents'

    def __str__(self):
        return f"Resident: {self.username} (Flat {self.flat_number})"

class SecurityGuard(CustomUser):
    phone_number = models.CharField(max_length=15, blank=True, null=True)
    shift_type = models.CharField(max_length=20, choices=(('day', 'Day Shift'), ('night', 'Night Shift')), default='day')
    day_shift_passcode = models.CharField(max_length=50, default='daypass123')
    night_shift_passcode = models.CharField(max_length=50, default='nightpass123')

    class Meta:
        verbose_name = 'Security Guard'
        verbose_name_plural = 'Security Guards'

    def __str__(self):
        return f"Guard: {self.username} ({self.phone_number})"

class Worker(CustomUser):
    phone_number = models.CharField(max_length=15, blank=True, null=True)
    category = models.CharField(max_length=30, default='cleaning')
    leaves_taken = models.IntegerField(default=0)

    class Meta:
        verbose_name = 'Worker'
        verbose_name_plural = 'Workers'

    def __str__(self):
        return f"Worker: {self.username} ({self.category})"

class Notice(models.Model):
    title = models.CharField(max_length=100)
    content = models.TextField()
    created_at = models.DateTimeField(default=timezone.now)
    author = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='notices')
    priority = models.CharField(max_length=20, default='normal', choices=(('normal', 'Normal'), ('high', 'High Priority')))

    def __str__(self):
        return self.title

class MaintenanceRequest(models.Model):
    CATEGORY_CHOICES = (
        ('electrical', 'Electrical'),
        ('plumbing', 'Plumbing'),
        ('security', 'Security'),
        ('cleanup', 'Cleanup / Janitorial'),
        ('others', 'Others'),
    )
    
    PRIORITY_CHOICES = (
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    )
    
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('in_progress', 'In Progress'),
        ('resolved', 'Resolved'),
        ('cancelled', 'Cancelled'),
    )
    
    resident = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='maintenance_requests')
    title = models.CharField(max_length=100)
    description = models.TextField()
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='others')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='medium')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(default=timezone.now)
    assigned_to = models.CharField(max_length=100, blank=True, null=True)
    assigned_worker = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_work_requests')
    attachment = models.FileField(upload_to='maintenance_attachments/', blank=True, null=True)
    completion_note = models.TextField(blank=True, null=True)
    completion_attachment = models.FileField(upload_to='maintenance_completions/', blank=True, null=True)

    def __str__(self):
        return f"#{self.id} - {self.title} ({self.status})"

class VisitorLog(models.Model):
    STATUS_CHOICES = (
        ('pre_approved', 'Pre-Approved'),
        ('inside', 'Inside'),
        ('checked_out', 'Checked Out'),
    )
    
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=15)
    email = models.CharField(max_length=100, blank=True, null=True)
    flat_number = models.CharField(max_length=20)
    vehicle_number = models.CharField(max_length=20, blank=True, null=True)
    purpose = models.CharField(max_length=100)
    check_in_time = models.DateTimeField(default=timezone.now)
    check_out_time = models.DateTimeField(blank=True, null=True)
    pass_code = models.CharField(max_length=10, blank=True, null=True, unique=True)
    is_pre_approved = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='inside')
    created_by = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='visitor_logs')
    total_visitors = models.IntegerField(default=1)
    group_members = models.TextField(blank=True, null=True)
    parking_slot = models.CharField(max_length=20, blank=True, null=True)

    def __str__(self):
        return f"{self.name} - {self.flat_number} ({self.status})"

class AmenityBooking(models.Model):
    AMENITY_CHOICES = (
        ('clubhouse', 'Clubhouse'),
        ('gym', 'Gymnasium'),
        ('swimming_pool', 'Swimming Pool'),
        ('tennis_court', 'Tennis Court'),
    )
    
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Cancelled'),
    )
    
    resident = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='amenity_bookings')
    amenity_name = models.CharField(max_length=50, choices=AMENITY_CHOICES)
    booking_date = models.DateField()
    time_slot = models.CharField(max_length=50) # e.g. "18:00 - 20:00"
    created_at = models.DateTimeField(default=timezone.now)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    rejection_reason = models.TextField(blank=True, null=True)

    class Meta:
        unique_together = ('amenity_name', 'booking_date', 'time_slot', 'status')

    def __str__(self):
        return f"{self.amenity_name} booked by {self.resident.username} on {self.booking_date}"


class MaintenanceBill(models.Model):
    STATUS_CHOICES = (
        ('unpaid', 'Unpaid'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
    )
    
    resident = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='maintenance_bills')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    due_date = models.DateField()
    billing_month = models.CharField(max_length=50) # e.g. "July 2026"
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='unpaid')
    payment_date = models.DateTimeField(blank=True, null=True)
    penalty_amount = models.DecimalField(max_digits=8, decimal_places=2, default=0.0)
    penalty_reason = models.TextField(blank=True, null=True) # AI Generated reason
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.resident.username} - {self.billing_month} ({self.status})"

class Event(models.Model):
    title = models.CharField(max_length=100)
    description = models.TextField()
    date = models.DateField()
    time = models.CharField(max_length=50)
    venue = models.CharField(max_length=100)
    category = models.CharField(max_length=50) # e.g. "wellness", "sports", "social", "tech", "kids"
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return self.title

class Notification(models.Model):
    resident = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='notifications', null=True, blank=True)
    title = models.CharField(max_length=200)
    message = models.TextField()
    notification_type = models.CharField(max_length=50, default='info') # 'info', 'visitor', 'emergency'
    created_at = models.DateTimeField(default=timezone.now)
    is_read = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.title} - {self.notification_type} ({'Read' if self.is_read else 'Unread'})"

class Vehicle(models.Model):
    VEHICLE_TYPE_CHOICES = (
        ('car', 'Car'),
        ('bike', 'Two-Wheeler'),
        ('ev', 'Electric Vehicle (EV)'),
    )
    resident = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='vehicles')
    license_plate = models.CharField(max_length=20, unique=True)
    brand_model = models.CharField(max_length=100)
    vehicle_type = models.CharField(max_length=20, choices=VEHICLE_TYPE_CHOICES, default='car')
    parking_slot = models.CharField(max_length=20, blank=True, null=True)
    status = models.CharField(max_length=20, choices=(('pending', 'Pending Approval'), ('approved', 'Approved'), ('rejected', 'Rejected')), default='pending')
    rfid_tag = models.CharField(max_length=50, unique=True, blank=True, null=True)
    rejection_reason = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.license_plate} - {self.brand_model} ({self.status})"

class RFIDScanLog(models.Model):
    tag_id = models.CharField(max_length=50)
    license_plate = models.CharField(max_length=20, blank=True, null=True)
    status = models.CharField(max_length=20) # 'authorized', 'unauthorized'
    vehicle = models.ForeignKey(Vehicle, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.tag_id} - {self.status} at {self.created_at}"

class Poll(models.Model):
    question = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    options = models.JSONField(default=list) # e.g. ["Yes", "No"]
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return self.question

class Vote(models.Model):
    poll = models.ForeignKey(Poll, on_delete=models.CASCADE, related_name='votes')
    flat_number = models.CharField(max_length=20)
    resident = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='poll_votes')
    option = models.CharField(max_length=100)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        unique_together = ('poll', 'flat_number')

    def __str__(self):
        return f"Vote for Poll #{self.poll.id} from Flat {self.flat_number}"

class ShiftHandoverLog(models.Model):
    guard = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='handover_logs')
    note = models.TextField()
    created_at = models.DateTimeField(default=timezone.now)
    is_archived = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Handover Note by {self.guard.username} at {self.created_at}"

class WorkerLeave(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    )
    worker = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='leaves')
    leave_date = models.DateField()
    return_date = models.DateField(null=True, blank=True)
    reason = models.CharField(max_length=255)
    rejection_reason = models.CharField(max_length=255, blank=True, null=True)
    is_emergency = models.BooleanField(default=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    substitute_worker = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='substituted_worker_leaves')
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"Leave request by {self.worker.username} from {self.leave_date} to {self.return_date}"

class GuardLeave(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    )
    guard = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='guard_leaves')
    leave_date = models.DateField()
    return_date = models.DateField(null=True, blank=True)
    reason = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    rejection_reason = models.CharField(max_length=255, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    substitute_guard = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='substituted_leaves')
    created_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"Guard Leave request by {self.guard.username} from {self.leave_date} to {self.return_date}"

class GuardAttendance(models.Model):
    STATUS_CHOICES = (
        ('present', 'Present'),
        ('late', 'Late'),
        ('leave', 'On Leave'),
        ('absent', 'Absent'),
        ('covered_duty', 'Covered Shift'),
    )
    guard = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='attendances')
    date = models.DateField()
    shift_type = models.CharField(max_length=20, choices=(('day', 'Day Shift'), ('night', 'Night Shift')))
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='present')
    check_in_time = models.TimeField(null=True, blank=True)
    check_out_time = models.TimeField(null=True, blank=True)
    check_in_reason = models.CharField(max_length=255, null=True, blank=True)
    check_out_reason = models.CharField(max_length=255, null=True, blank=True)
    is_substitute_duty = models.BooleanField(default=False)
    covered_for = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='covered_attendances')

    class Meta:
        ordering = ['-date']
        unique_together = ('guard', 'date')

    def __str__(self):
        return f"{self.guard.username} - {self.date} ({self.status})"

class WorkerAttendance(models.Model):
    STATUS_CHOICES = (
        ('present', 'Present'),
        ('late', 'Late'),
        ('leave', 'On Leave'),
        ('absent', 'Absent'),
        ('covered_duty', 'Covered Shift'),
    )
    worker = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='worker_attendances')
    date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='present')
    check_in_time = models.TimeField(null=True, blank=True)
    check_out_time = models.TimeField(null=True, blank=True)
    check_in_reason = models.CharField(max_length=255, null=True, blank=True)
    check_out_reason = models.CharField(max_length=255, null=True, blank=True)
    is_substitute_duty = models.BooleanField(default=False)
    covered_for = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, null=True, blank=True, related_name='covered_worker_attendances')

    class Meta:
        ordering = ['-date']
        unique_together = ('worker', 'date')

    def __str__(self):
        return f"{self.worker.username} - {self.date} ({self.status})"

class MaintenanceConfig(models.Model):
    maintenance_price = models.DecimalField(max_digits=10, decimal_places=2, default=150.00)
    next_month_price = models.DecimalField(max_digits=10, decimal_places=2, default=150.00)
    effective_month = models.CharField(max_length=20, default="2026-09")
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Config (Current: ${self.maintenance_price}, Next: ${self.next_month_price}, Effective: {self.effective_month})"