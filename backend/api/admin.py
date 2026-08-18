from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser, Notice, MaintenanceRequest, VisitorLog, AmenityBooking, Resident, SecurityGuard, Notification, Vehicle, RFIDScanLog, Worker, WorkerLeave, MaintenanceConfig

class CustomUserAdmin(UserAdmin):
    model = CustomUser
    list_display = ['username', 'email', 'role', 'is_approved', 'is_staff']
    list_filter = ['is_approved', 'is_staff', 'is_superuser']
    fieldsets = UserAdmin.fieldsets + (
        ('CivicSphere Details', {'fields': ('role', 'is_approved')}),
    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('CivicSphere Details', {
            'classes': ('collapse',),
            'fields': ('role', 'is_approved'),
        }),
    )

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        # Show only core admins in general Custom User view to avoid duplicates
        return qs.filter(role='admin')

class ResidentAdmin(admin.ModelAdmin):
    list_display = ['username', 'email', 'flat_number', 'phone_number', 'family_members', 'is_approved']
    list_filter = ['is_approved', 'family_members']
    search_fields = ['username', 'flat_number']

class SecurityGuardAdmin(admin.ModelAdmin):
    list_display = ['username', 'email', 'phone_number', 'shift_type', 'is_approved']
    list_filter = ['is_approved', 'shift_type']
    search_fields = ['username', 'phone_number']

class WorkerAdmin(admin.ModelAdmin):
    list_display = ['username', 'email', 'phone_number', 'category', 'leaves_taken', 'is_approved']
    list_filter = ['category', 'is_approved']
    search_fields = ['username', 'phone_number']

class WorkerLeaveAdmin(admin.ModelAdmin):
    list_display = ['id', 'worker', 'leave_date', 'reason', 'is_emergency', 'status', 'created_at']
    list_filter = ['status', 'is_emergency', 'leave_date']
    search_fields = ['worker__username', 'reason']

class NoticeAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'author', 'created_at']
    list_filter = ['created_at', 'author']
    search_fields = ['title', 'content']

class MaintenanceRequestAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'resident', 'category', 'priority', 'status', 'created_at']
    list_filter = ['status', 'category', 'priority', 'created_at']
    search_fields = ['title', 'description', 'resident__username']

    def has_add_permission(self, request):
        return False

class VisitorLogAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'phone', 'flat_number', 'status', 'check_in_time', 'check_out_time']
    list_filter = ['status', 'is_pre_approved', 'check_in_time']
    search_fields = ['name', 'phone', 'flat_number', 'pass_code']

class AmenityBookingAdmin(admin.ModelAdmin):
    list_display = ['id', 'resident', 'amenity_name', 'booking_date', 'time_slot', 'status', 'created_at']
    list_filter = ['status', 'amenity_name', 'booking_date']
    search_fields = ['resident__username', 'amenity_name']

    def has_add_permission(self, request):
        return False

class NotificationAdmin(admin.ModelAdmin):
    list_display = ['id', 'resident', 'title', 'notification_type', 'is_read', 'created_at']
    list_filter = ['notification_type', 'is_read', 'created_at']
    search_fields = ['title', 'message', 'resident__username']

class VehicleAdmin(admin.ModelAdmin):
    list_display = ['id', 'resident', 'license_plate', 'brand_model', 'vehicle_type', 'parking_slot', 'created_at']
    list_filter = ['vehicle_type', 'created_at']
    search_fields = ['license_plate', 'brand_model', 'resident__username', 'parking_slot']

class RFIDScanLogAdmin(admin.ModelAdmin):
    list_display = ['id', 'tag_id', 'license_plate', 'status', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['tag_id', 'license_plate']

admin.site.register(CustomUser, CustomUserAdmin)
admin.site.register(Resident, ResidentAdmin)
admin.site.register(SecurityGuard, SecurityGuardAdmin)
admin.site.register(Worker, WorkerAdmin)
admin.site.register(WorkerLeave, WorkerLeaveAdmin)
admin.site.register(Notice, NoticeAdmin)
admin.site.register(MaintenanceRequest, MaintenanceRequestAdmin)
admin.site.register(VisitorLog, VisitorLogAdmin)
admin.site.register(AmenityBooking, AmenityBookingAdmin)
admin.site.register(Notification, NotificationAdmin)
admin.site.register(Vehicle, VehicleAdmin)
admin.site.register(RFIDScanLog, RFIDScanLogAdmin)
admin.site.register(MaintenanceConfig)
