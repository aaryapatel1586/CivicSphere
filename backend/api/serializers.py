from rest_framework import serializers
import random
import re
from .models import CustomUser, Notice, MaintenanceRequest, VisitorLog, AmenityBooking, Resident, SecurityGuard, MaintenanceBill, Worker, WorkerLeave, GuardLeave, GuardAttendance, WorkerAttendance

class UserSerializer(serializers.ModelSerializer):
    flat_number = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    phone_number = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    family_members = serializers.IntegerField(required=False, default=1)
    shift_type = serializers.CharField(required=False, default='day')
    interests = serializers.CharField(required=False, allow_blank=True, allow_null=True, default='')
    category = serializers.CharField(required=False, allow_blank=True, allow_null=True, default='cleaning')
    leaves_taken = serializers.IntegerField(required=False, default=0)

    class Meta:
        model = CustomUser
        fields = ('id', 'username', 'email', 'role', 'flat_number', 'phone_number', 'family_members', 'shift_type', 'interests', 'category', 'leaves_taken', 'is_approved', 'first_name', 'last_name', 'password', 'date_joined')
        extra_kwargs = {
            'password': {'write_only': True},
            'is_approved': {'read_only': True}
        }

    def to_representation(self, instance):
        ret = super().to_representation(instance)
        if instance.role == 'resident':
            if hasattr(instance, 'flat_number'):
                ret['flat_number'] = instance.flat_number
                ret['phone_number'] = instance.phone_number
                ret['family_members'] = instance.family_members
                ret['interests'] = getattr(instance, 'interests', '')
            else:
                profile = getattr(instance, 'resident', None)
                if profile:
                    ret['flat_number'] = profile.flat_number
                    ret['phone_number'] = profile.phone_number
                    ret['family_members'] = profile.family_members
                    ret['interests'] = profile.interests
                else:
                    ret['flat_number'] = ''
                    ret['phone_number'] = ''
                    ret['family_members'] = 1
                    ret['interests'] = ''
        elif instance.role == 'security':
            if hasattr(instance, 'day_shift_passcode'):
                ret['phone_number'] = getattr(instance, 'phone_number', '')
                ret['shift_type'] = getattr(instance, 'shift_type', 'day')
                ret['day_shift_passcode'] = getattr(instance, 'day_shift_passcode', '')
                ret['night_shift_passcode'] = getattr(instance, 'night_shift_passcode', '')
            else:
                profile = getattr(instance, 'securityguard', None)
                if profile:
                    ret['phone_number'] = profile.phone_number
                    ret['shift_type'] = profile.shift_type
                    ret['day_shift_passcode'] = profile.day_shift_passcode
                    ret['night_shift_passcode'] = profile.night_shift_passcode
                else:
                    ret['phone_number'] = ''
                    ret['shift_type'] = 'day'
                    ret['day_shift_passcode'] = ''
                    ret['night_shift_passcode'] = ''
        elif instance.role == 'worker':
            if hasattr(instance, 'phone_number'):
                ret['phone_number'] = instance.phone_number
                ret['category'] = instance.category
                ret['leaves_taken'] = getattr(instance, 'leaves_taken', 0)
            else:
                profile = getattr(instance, 'worker', None)
                if profile:
                    ret['phone_number'] = profile.phone_number
                    ret['category'] = profile.category
                    ret['leaves_taken'] = profile.leaves_taken
                else:
                    ret['phone_number'] = ''
                    ret['category'] = 'cleaning'
                    ret['leaves_taken'] = 0
        return ret

    def validate(self, attrs):
        role = attrs.get('role', 'resident')
        flat_number = attrs.get('flat_number')
        
        if role == 'resident' and flat_number:
            clean_flat = flat_number.strip().upper()
            if clean_flat and clean_flat != 'N/A':
                from api.models import Resident
                if Resident.objects.filter(flat_number__iexact=clean_flat, is_approved=True).exists():
                    raise serializers.ValidationError({
                        'flat_number': f'Flat {flat_number} is already occupied by a registered resident.'
                    })
        return attrs

    def create(self, validated_data):
        role = validated_data.get('role', 'resident')
        is_approved = True if role == 'admin' or role == 'worker' else False
        
        # Pop custom profile fields so they aren't passed to CustomUser
        flat_number = validated_data.pop('flat_number', '')
        phone_number = validated_data.pop('phone_number', '')
        family_members = validated_data.pop('family_members', 1)
        interests = validated_data.pop('interests', '')
        shift_type = validated_data.pop('shift_type', 'day')
        category = validated_data.pop('category', 'cleaning')
        
        from api.models import Resident, SecurityGuard, Worker
        
        if role == 'resident':
            user = Resident.objects.create_user(
                username=validated_data['username'],
                email=validated_data.get('email', ''),
                password=validated_data['password'],
                role=role,
                is_approved=is_approved,
                first_name=validated_data.get('first_name', ''),
                last_name=validated_data.get('last_name', ''),
                flat_number=flat_number or 'N/A',
                phone_number=phone_number or '',
                family_members=family_members if family_members is not None else 1,
                interests=interests or ''
            )
        elif role == 'security':
            user = SecurityGuard.objects.create_user(
                username=validated_data['username'],
                email=validated_data.get('email', ''),
                password=validated_data['password'],
                role=role,
                is_approved=is_approved,
                first_name=validated_data.get('first_name', ''),
                last_name=validated_data.get('last_name', ''),
                phone_number=phone_number or '',
                shift_type=shift_type
            )
        elif role == 'worker':
            user = Worker.objects.create_user(
                username=validated_data['username'],
                email=validated_data.get('email', ''),
                password=validated_data['password'],
                role=role,
                is_approved=is_approved,
                first_name=validated_data.get('first_name', ''),
                last_name=validated_data.get('last_name', ''),
                phone_number=phone_number or '',
                category=category
            )
        else: # admin
            user = CustomUser.objects.create_user(
                username=validated_data['username'],
                email=validated_data.get('email', ''),
                password=validated_data['password'],
                role=role,
                is_approved=is_approved,
                first_name=validated_data.get('first_name', ''),
                last_name=validated_data.get('last_name', '')
            )
            
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        if password:
            instance.set_password(password)
            
        flat_number = validated_data.pop('flat_number', None)
        phone_number = validated_data.pop('phone_number', None)
        family_members = validated_data.pop('family_members', None)
        interests = validated_data.pop('interests', None)
        shift_type = validated_data.pop('shift_type', None)
        category = validated_data.pop('category', None)
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        if instance.role == 'resident':
            profile = getattr(instance, 'resident', None)
            if profile:
                if flat_number is not None:
                    profile.flat_number = flat_number
                if phone_number is not None:
                    profile.phone_number = phone_number
                if family_members is not None:
                    profile.family_members = family_members
                if interests is not None:
                    profile.interests = interests
                profile.save()
        elif instance.role == 'security':
            profile = getattr(instance, 'securityguard', None)
            if profile:
                if phone_number is not None:
                    profile.phone_number = phone_number
                if shift_type is not None:
                    profile.shift_type = shift_type
                profile.save()
        elif instance.role == 'worker':
            profile = getattr(instance, 'worker', None)
            if profile:
                if phone_number is not None:
                    profile.phone_number = phone_number
                if category is not None:
                    profile.category = category
                profile.save()
                
        return instance

class NoticeSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.username', read_only=True)
    author_role = serializers.CharField(source='author.role', read_only=True)

    class Meta:
        model = Notice
        fields = ('id', 'title', 'content', 'created_at', 'author', 'author_name', 'author_role', 'priority')
        read_only_fields = ('author',)

class MaintenanceRequestSerializer(serializers.ModelSerializer):
    resident_name = serializers.CharField(source='resident.username', read_only=True)
    resident_flat = serializers.CharField(source='resident.resident.flat_number', default='N/A', read_only=True)
    assigned_worker_name = serializers.CharField(source='assigned_worker.username', default='', read_only=True)

    class Meta:
        model = MaintenanceRequest
        fields = ('id', 'resident', 'resident_name', 'resident_flat', 'title', 'description', 'category', 'priority', 'status', 'created_at', 'assigned_to', 'assigned_worker', 'assigned_worker_name', 'attachment', 'completion_note', 'completion_attachment')
        read_only_fields = ('resident',)

    def to_representation(self, instance):
        ret = super().to_representation(instance)
        request = self.context.get('request')
        if instance.attachment:
            if request:
                ret['attachment'] = request.build_absolute_uri(instance.attachment.url)
            else:
                ret['attachment'] = instance.attachment.url
        else:
            ret['attachment'] = None

        if instance.completion_attachment:
            if request:
                ret['completion_attachment'] = request.build_absolute_uri(instance.completion_attachment.url)
            else:
                ret['completion_attachment'] = instance.completion_attachment.url
        else:
            ret['completion_attachment'] = None
        return ret

class VisitorLogSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = VisitorLog
        fields = ('id', 'name', 'phone', 'email', 'flat_number', 'vehicle_number', 'purpose', 'check_in_time', 'check_out_time', 'pass_code', 'is_pre_approved', 'status', 'created_by', 'created_by_name', 'total_visitors', 'group_members', 'parking_slot')
        read_only_fields = ('created_by',)

def parse_time_slot(slot_str):
    # Matches formats like "06:00 - 08:00", "18:00 - 20:00" etc.
    match = re.findall(r'(\d{1,2}):(\d{2})', slot_str)
    if len(match) >= 2:
        start_h, start_m = map(int, match[0])
        end_h, end_m = map(int, match[1])
        return start_h * 60 + start_m, end_h * 60 + end_m
    return None

def times_overlap(start1, end1, start2, end2):
    return max(start1, start2) < min(end1, end2)

class AmenityBookingSerializer(serializers.ModelSerializer):
    resident_name = serializers.CharField(source='resident.username', read_only=True)
    resident_flat = serializers.CharField(source='resident.resident.flat_number', default='N/A', read_only=True)

    class Meta:
        model = AmenityBooking
        fields = ('id', 'resident', 'resident_name', 'resident_flat', 'amenity_name', 'booking_date', 'time_slot', 'created_at', 'status', 'rejection_reason')
        read_only_fields = ('resident',)

    def validate(self, attrs):
        # Only run validation on creation or update of date/slot fields
        amenity_name = attrs.get('amenity_name', getattr(self.instance, 'amenity_name', None))
        booking_date = attrs.get('booking_date', getattr(self.instance, 'booking_date', None))
        time_slot = attrs.get('time_slot', getattr(self.instance, 'time_slot', None))
        
        if not amenity_name or not booking_date or not time_slot:
            return attrs

        requested_times = parse_time_slot(time_slot)
        if not requested_times:
            raise serializers.ValidationError({"time_slot": "Invalid time slot format. Must be 'HH:MM - HH:MM'."})
        req_start, req_end = requested_times
        
        # Check database conflicts with approved or pending bookings
        from api.models import AmenityBooking
        conflicts = AmenityBooking.objects.filter(
            amenity_name=amenity_name,
            booking_date=booking_date,
            status__in=['approved', 'pending']
        )
        
        # If updating, exclude self
        if self.instance:
            conflicts = conflicts.exclude(id=self.instance.id)
            
        for conflict in conflicts:
            conflict_times = parse_time_slot(conflict.time_slot)
            if conflict_times:
                conf_start, conf_end = conflict_times
                if times_overlap(req_start, req_end, conf_start, conf_end):
                    flat_no = getattr(getattr(conflict.resident, 'resident', None), 'flat_number', 'N/A')
                    amenity_label = dict(AmenityBooking.AMENITY_CHOICES).get(amenity_name, amenity_name).title()
                    
                    # Formatting dynamic times for the conflict tip
                    start_str = conflict.time_slot.split(' - ')[0]
                    end_str = conflict.time_slot.split(' - ')[1]
                    
                    raise serializers.ValidationError({
                        "time_slot": f"AI Reservation Conflict: Amenity conflict detected. Flat {flat_no} has already secured/requested the slot '{conflict.time_slot}' for the {amenity_label}. To prevent overlapping facility utilization, the AI coordinator recommends booking before {start_str} or after {end_str}."
                    })
                    
        return attrs


class MaintenanceBillSerializer(serializers.ModelSerializer):
    resident_name = serializers.CharField(source='resident.username', read_only=True)
    resident_flat = serializers.CharField(source='resident.resident.flat_number', default='N/A', read_only=True)

    class Meta:
        model = MaintenanceBill
        fields = ('id', 'resident', 'resident_name', 'resident_flat', 'amount', 'due_date', 'billing_month', 'status', 'payment_date', 'penalty_amount', 'penalty_reason', 'created_at')
        read_only_fields = ('resident',)

from .models import Event, Notification, Vehicle, RFIDScanLog, Poll, Vote, ShiftHandoverLog
class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = '__all__'

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'

class VehicleSerializer(serializers.ModelSerializer):
    resident_name = serializers.CharField(source='resident.username', read_only=True)
    resident_flat = serializers.CharField(source='resident.resident.flat_number', default='N/A', read_only=True)
    resident_date_joined = serializers.DateTimeField(source='resident.date_joined', read_only=True)

    class Meta:
        model = Vehicle
        fields = '__all__'
        read_only_fields = ('resident',)

class RFIDScanLogSerializer(serializers.ModelSerializer):
    vehicle_plate = serializers.CharField(source='vehicle.license_plate', default='N/A', read_only=True)
    resident_name = serializers.CharField(source='vehicle.resident.username', default='N/A', read_only=True)
    resident_flat = serializers.CharField(source='vehicle.resident.resident.flat_number', default='N/A', read_only=True)
    brand_model = serializers.CharField(source='vehicle.brand_model', default='N/A', read_only=True)

    class Meta:
        model = RFIDScanLog
        fields = '__all__'

class VoteSerializer(serializers.ModelSerializer):
    resident_name = serializers.CharField(source='resident.username', read_only=True)

    class Meta:
        model = Vote
        fields = '__all__'
        read_only_fields = ('resident', 'flat_number')

class PollSerializer(serializers.ModelSerializer):
    total_votes = serializers.SerializerMethodField()
    results = serializers.SerializerMethodField()
    voted_flats = serializers.SerializerMethodField()

    class Meta:
        model = Poll
        fields = '__all__'

    def get_total_votes(self, obj):
        return obj.votes.count()

    def get_results(self, obj):
        counts = {opt: 0 for opt in obj.options}
        for vote in obj.votes.all():
            if vote.option in counts:
                counts[vote.option] += 1
        return counts

    def get_voted_flats(self, obj):
        return list(obj.votes.values_list('flat_number', flat=True))

class ShiftHandoverLogSerializer(serializers.ModelSerializer):
    guard_username = serializers.ReadOnlyField(source='guard.username')
    
    class Meta:
        model = ShiftHandoverLog
        fields = ['id', 'guard', 'guard_username', 'note', 'created_at', 'is_archived']
        read_only_fields = ['guard', 'created_at', 'is_archived']

class WorkerLeaveSerializer(serializers.ModelSerializer):
    worker_username = serializers.ReadOnlyField(source='worker.username')
    substitute_username = serializers.ReadOnlyField(source='substitute_worker.username')
    category = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = WorkerLeave
        fields = '__all__'
        read_only_fields = ('worker', 'status', 'created_at')

    def get_category(self, obj):
        try:
            return getattr(obj.worker, 'worker', obj.worker).category
        except:
            return 'general'

class GuardLeaveSerializer(serializers.ModelSerializer):
    guard_username = serializers.ReadOnlyField(source='guard.username')
    substitute_username = serializers.ReadOnlyField(source='substitute_guard.username')
    shift_type = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = GuardLeave
        fields = '__all__'
        read_only_fields = ('guard', 'status', 'created_at', 'substitute_guard')

    def get_shift_type(self, obj):
        try:
            return getattr(obj.guard, 'securityguard', obj.guard).shift_type
        except:
            return 'day'

class GuardAttendanceSerializer(serializers.ModelSerializer):
    guard_username = serializers.ReadOnlyField(source='guard.username')
    covered_for_username = serializers.ReadOnlyField(source='covered_for.username')

    class Meta:
        model = GuardAttendance
        fields = '__all__'

class WorkerAttendanceSerializer(serializers.ModelSerializer):
    worker_username = serializers.ReadOnlyField(source='worker.username')
    covered_for_username = serializers.ReadOnlyField(source='covered_for.username')

    class Meta:
        model = WorkerAttendance
        fields = '__all__'
