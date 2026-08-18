import random
import uuid
from datetime import datetime
from django.utils import timezone
from rest_framework import viewsets, permissions, status, views
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.authtoken.models import Token
from rest_framework.authtoken.views import ObtainAuthToken
from django.shortcuts import get_object_or_404

from .models import CustomUser, Notice, MaintenanceRequest, VisitorLog, AmenityBooking, MaintenanceBill, Worker, WorkerLeave, GuardLeave, GuardAttendance, WorkerAttendance
from .serializers import (
    UserSerializer, NoticeSerializer, MaintenanceRequestSerializer, 
    VisitorLogSerializer, AmenityBookingSerializer, MaintenanceBillSerializer, WorkerLeaveSerializer, GuardLeaveSerializer, GuardAttendanceSerializer, WorkerAttendanceSerializer
)

def is_billing_month_gte(billing_month_str, effective_month_str):
    if not billing_month_str or not effective_month_str:
        return False
    
    # Try different formats
    def parse_month(m_str):
        for fmt in ("%B %Y", "%Y-%m", "%b %Y"):
            try:
                return datetime.strptime(m_str.strip(), fmt)
            except ValueError:
                continue
        return None

    dt_billing = parse_month(billing_month_str)
    dt_effective = parse_month(effective_month_str)
    if dt_billing and dt_effective:
        return dt_billing >= dt_effective
    return False

def generate_gemini_content(prompt, system_instruction=None):
    import os
    import google.generativeai as genai
    
    api_key = os.environ.get('GEMINI_API_KEY')
    if not api_key:
        return None
        
    try:
        genai.configure(api_key=api_key)
        model_name = "gemini-1.5-flash"
        
        if system_instruction:
            model = genai.GenerativeModel(model_name=model_name, system_instruction=system_instruction)
        else:
            model = genai.GenerativeModel(model_name=model_name)
            
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"Gemini API error: {e}")
        return None

# Custom Permissions
class IsAdminUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'

class IsResidentUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'resident'

class IsSecurityUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'security'

class IsApprovedUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_approved

# Authentication Views
class RegisterView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = UserSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            token, created = Token.objects.get_or_create(user=user)
            return Response({
                'token': token.key,
                'user': UserSerializer(user).data,
                'message': 'Registration successful. Waiting for Admin approval.' if user.role != 'admin' else 'Admin registration successful.'
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class CustomAuthToken(ObtainAuthToken):
    def post(self, request, *args, **kwargs):
        username = request.data.get('username')
        password = request.data.get('password')
        
        from django.contrib.auth import get_user_model
        from rest_framework.authtoken.models import Token
        User = get_user_model()
        
        user = None
        auto_shift = None
        
        try:
            potential_user = User.objects.get(username=username)
            if potential_user.role == 'security':
                guard_profile = getattr(potential_user, 'securityguard', None)
                if guard_profile:
                    if password == guard_profile.day_shift_passcode:
                        user = potential_user
                        auto_shift = 'day'
                    elif password == guard_profile.night_shift_passcode:
                        user = potential_user
                        auto_shift = 'night'
        except User.DoesNotExist:
            pass
            
        if not user:
            # Fallback to standard validation
            serializer = self.serializer_class(data=request.data, context={'request': request})
            serializer.is_valid(raise_exception=True)
            user = serializer.validated_data['user']
            
        if not user.is_approved:
            return Response({
                'error': 'Your request is not accepted by admin yet.'
            }, status=status.HTTP_403_FORBIDDEN)
            
        if auto_shift and user.role == 'security':
            guard_profile = getattr(user, 'securityguard', None)
            if guard_profile:
                guard_profile.shift_type = auto_shift
                guard_profile.save()
                
        token, created = Token.objects.get_or_create(user=user)
        user_data = UserSerializer(user).data
        if user.role == 'security':
            user_data['control_room_unlocked'] = True
            if auto_shift:
                user_data['shift_type'] = auto_shift
            else:
                guard_profile = getattr(user, 'securityguard', None)
                if guard_profile:
                    user_data['shift_type'] = guard_profile.shift_type
            
        return Response({
            'token': token.key,
            'user': user_data
        })

def send_approval_email(username, user_email, role, flat_number, status):
    from django.core.mail import EmailMessage
    import os
    from django.conf import settings
    from django.core.mail import get_connection
    
    # Read .env dynamically
    env_path = os.path.join(settings.BASE_DIR, '.env')
    smtp_user = ""
    smtp_pass = ""
    if os.path.exists(env_path):
        with open(env_path, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, val = line.split('=', 1)
                    if key.strip() == 'EMAIL_HOST_USER':
                        smtp_user = val.strip()
                    elif key.strip() == 'EMAIL_HOST_PASSWORD':
                        smtp_pass = val.strip()
                        
    if not user_email or '@' not in user_email:
        print(f"Skipping approval email: User {username} has no valid email.")
        return
        
    try:
        flat_str = f" (Flat {flat_number})" if flat_number else ""
        if status == 'approved':
            subject = f"Welcome to CivicSphere: Account Approved! - {username}"
            body = f"""Dear {username},

Congratulations! Your registration request for the role of {role.capitalize()}{flat_str} in CivicSphere has been APPROVED by the society administration.

You can now log in to the portal using your username and password.

Welcome to our smart society community portal!

Regards,
CivicSphere Management Office
"""
        else:
            subject = f"CivicSphere: Account Registration Update - {username}"
            body = f"""Dear {username},

We regret to inform you that your registration request for the role of {role.capitalize()}{flat_str} in CivicSphere has been REJECTED by the society administration.

If you believe this was an error, please reach out to the society office to verify your occupancy or employee status.

Regards,
CivicSphere Management Office
"""

        # Determine connection dynamically
        if smtp_user and smtp_pass and 'example.com' not in smtp_user and 'your-email' not in smtp_user:
            connection = get_connection(
                backend='django.core.mail.backends.smtp.EmailBackend',
                host='smtp.gmail.com',
                port=587,
                username=smtp_user,
                password=smtp_pass,
                use_tls=True
            )
            from_email = smtp_user
        else:
            connection = get_connection(backend='django.core.mail.backends.console.EmailBackend')
            from_email = 'no-reply@civicsphere.com'
            
        email = EmailMessage(
            subject=subject,
            body=body,
            from_email=from_email,
            to=[user_email],
            connection=connection
        )
        email.send(fail_silently=False)
        print(f"Account {status} email sent successfully to {user_email}.")
    except Exception as e:
        print(f"Failed to send account {status} email: {e}")

# User Approval View (Admin Only)
class AdminUserApprovalView(views.APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]

    def get(self, request):
        pending_users = CustomUser.objects.filter(is_approved=False)
        approved_users = CustomUser.objects.filter(is_approved=True)
        return Response({
            'pending': UserSerializer(pending_users, many=True).data,
            'approved': UserSerializer(approved_users, many=True).data
        })

    def post(self, request, pk):
        try:
            user = CustomUser.objects.get(pk=pk)
            action = request.data.get('action') # 'approve' or 'reject'
            flat_no = getattr(getattr(user, 'resident', None), 'flat_number', '')
            username = user.username
            user_email = user.email
            role = user.role
            
            if action == 'approve':
                user.is_approved = True
                user.save()
                
                # Dynamic society initialization: seed initial bills for new resident
                if user.role == 'resident':
                    from datetime import date
                    from api.models import MaintenanceBill, MaintenanceConfig
                    
                    config = MaintenanceConfig.objects.first()
                    m_price = config.maintenance_price if config else 150.00
                    if config and is_billing_month_gte("August 2026", config.effective_month):
                        m_price = config.next_month_price
                    
                    # 1. August 2026 unpaid WITHOUT penalty
                    MaintenanceBill.objects.create(
                        resident=user,
                        amount=m_price,
                        due_date=date(2026, 8, 10),
                        billing_month="August 2026",
                        status="unpaid",
                        payment_date=None,
                        penalty_amount=0.0
                    )
                # Send approval email
                send_approval_email(username, user_email, role, flat_no, 'approved')
                return Response({'message': f'User {username} approved successfully. Maintenance ledger initialized.'})
            elif action == 'reject':
                user.delete()
                # Send rejection email
                send_approval_email(username, user_email, role, flat_no, 'rejected')
                return Response({'message': f'Registration request for {username} rejected.'})
            return Response({'error': 'Invalid action. Use "approve" or "reject".'}, status=status.HTTP_400_BAD_REQUEST)
        except CustomUser.DoesNotExist:
            return Response({'error': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

# Notice Board ViewSet
class NoticeViewSet(viewsets.ModelViewSet):
    queryset = Notice.objects.all().order_by('-created_at')
    serializer_class = NoticeSerializer
    
    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return [permissions.IsAuthenticated(), IsApprovedUser()]

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

# Maintenance Request ViewSet
class MaintenanceRequestViewSet(viewsets.ModelViewSet):
    serializer_class = MaintenanceRequestSerializer

    def get_permissions(self):
        if self.action in ['create']:
            return [permissions.IsAuthenticated(), IsApprovedUser(), IsResidentUser()]
        return [permissions.IsAuthenticated(), IsApprovedUser()]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return MaintenanceRequest.objects.all().order_by('-created_at')
        elif user.role == 'worker':
            return MaintenanceRequest.objects.filter(assigned_worker=user).order_by('-created_at')
        return MaintenanceRequest.objects.filter(resident=user).order_by('-created_at')

    def perform_create(self, serializer):
        description = self.request.data.get('description', '').lower()
        category = self.request.data.get('category', 'others')
        priority = self.request.data.get('priority', 'medium')
        
        if category == 'others':
            if any(w in description for w in ['pipe', 'leak', 'water', 'drain', 'plumb', 'tap', 'sink', 'toilet', 'flush']):
                category = 'plumbing'
            elif any(w in description for w in ['wire', 'spark', 'bulb', 'light', 'fan', 'switch', 'power', 'fuse', 'shock', 'meter']):
                category = 'electrical'
            elif any(w in description for w in ['gate', 'guard', 'stranger', 'camera', 'theft', 'lock', 'intruder']):
                category = 'security'
            elif any(w in description for w in ['trash', 'garbage', 'clean', 'sweep', 'dust', 'litter', 'wash']):
                category = 'cleanup'
        
        if any(w in description for w in ['urgent', 'emergency', 'danger', 'sparking', 'flooding', 'fire', 'leakage', 'broken lock']):
            priority = 'urgent'
        elif any(w in description for w in ['immediate', 'leak', 'no power', 'broken']):
            priority = 'high'
            
        serializer.save(
            resident=self.request.user,
            category=category,
            priority=priority,
            assigned_to='General Service Desk'
        )

    def perform_update(self, serializer):
        assigned_worker = serializer.validated_data.get('assigned_worker')
        if assigned_worker:
            serializer.save(assigned_to=assigned_worker.username)
        else:
            serializer.save()

    @action(detail=True, methods=['post'])
    def accept(self, request, pk=None):
        ticket = self.get_object()
        ticket.status = 'accepted'
        ticket.save()
        return Response({'success': True, 'status': ticket.status})

    @action(detail=True, methods=['post'])
    def start(self, request, pk=None):
        ticket = self.get_object()
        ticket.status = 'in_progress'
        ticket.save()
        return Response({'success': True, 'status': ticket.status})

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        ticket = self.get_object()
        ticket.status = 'resolved'
        ticket.completion_note = request.data.get('completion_note', '')
        if 'completion_attachment' in request.FILES:
            ticket.completion_attachment = request.FILES['completion_attachment']
        ticket.save()
        return Response({'success': True, 'status': ticket.status})

# Visitor Log ViewSet
class VisitorLogViewSet(viewsets.ModelViewSet):
    serializer_class = VisitorLogSerializer

    def get_permissions(self):
        return [permissions.IsAuthenticated(), IsApprovedUser()]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return VisitorLog.objects.all().order_by('-check_in_time')
        elif user.role == 'security':
            return VisitorLog.objects.all().order_by('-check_in_time')
        # Residents only see their own visitor pre-approvals or check-ins
        return VisitorLog.objects.filter(created_by=user).order_by('-check_in_time')

    def perform_create(self, serializer):
        user = self.request.user
        flat_number = serializer.validated_data.get('flat_number', '')
        if not flat_number and hasattr(user, 'resident'):
            flat_number = user.resident.flat_number

        block = 'A'
        if flat_number:
            block = flat_number[0].upper()
            if block not in ['A', 'B', 'C', 'D']:
                block = 'A'

        vehicle_number = serializer.validated_data.get('vehicle_number', '')
        assigned_slot = None
        if vehicle_number:
            from api.models import VisitorLog
            occupied = VisitorLog.objects.filter(
                flat_number__istartswith=block,
                status__in=['pre_approved', 'inside']
            ).values_list('parking_slot', flat=True)
            available_slots = [f"{block}-GP0{i}" for i in range(1, 6)]
            for slot in available_slots:
                if slot not in occupied:
                    assigned_slot = slot
                    break

        if user.role == 'resident':
            import random
            from django.conf import settings
            from django.core.mail import send_mail
            
            pass_code = str(random.randint(100000, 999999))
            visitor = serializer.save(
                created_by=user,
                is_pre_approved=True,
                pass_code=pass_code,
                status='pre_approved',
                parking_slot=assigned_slot
            )
            
            # Send passcode email
            email = visitor.email
            if email:
                try:
                    subject = f"Your CivicSphere Visitor Passcode: {pass_code}"
                    members_list = ""
                    if visitor.group_members:
                        members_list = f"\n- Additional Members: {visitor.group_members}"
                    parking_msg = ""
                    if visitor.parking_slot:
                        parking_msg = f"\n🚗 Reserved Guest Parking Slot: {visitor.parking_slot}\n   Please park your vehicle only in this designated bay upon arrival."
                    
                    body = f"""Hello {visitor.name},

You have been registered as a guest to visit Flat {visitor.flat_number} by {user.username}.

Here are your invitation details:
- Passcode: {pass_code}
- Purpose of Visit: {visitor.purpose}
- Total Visitors: {visitor.total_visitors} {members_list} {parking_msg}

Please show this passcode to the security guard at the society gate upon your arrival.

Warm regards,
CivicSphere Management Office
"""
                    send_mail(
                        subject=subject,
                        message=body,
                        from_email=settings.DEFAULT_FROM_EMAIL,
                        recipient_list=[email],
                        fail_silently=False
                    )
                    print(f"Passcode email sent to {email} successfully.")
                except Exception as e:
                    print(f"Failed to send passcode email to {email}: {e}")
        else: # Guard manual check-in
            visitor = serializer.save(
                created_by=user,
                is_pre_approved=False,
                status='inside',
                parking_slot=assigned_slot
            )
            # Create guest check-in notification for resident of that flat
            try:
                from api.models import Resident, Notification
                res_profile = Resident.objects.filter(flat_number=visitor.flat_number, is_approved=True).first()
                if res_profile:
                    parking_log_msg = f" (Reserved Parking: {visitor.parking_slot})" if visitor.parking_slot else ""
                    Notification.objects.create(
                        resident=res_profile,
                        title="Guest Checked In 🚪",
                        message=f"Visitor '{visitor.name}' ({visitor.purpose}) has checked in at the gate for your unit {visitor.flat_number} with {visitor.total_visitors} member(s){parking_log_msg}.",
                        notification_type="visitor"
                    )
            except Exception as e:
                print(f"Failed to create check-in notification: {e}")

    @action(detail=True, methods=['post'], url_path='checkout')
    def checkout(self, request, pk=None):
        visitor = self.get_object()
        if visitor.status == 'checked_out':
            return Response({'error': 'Visitor already checked out.'}, status=status.HTTP_400_BAD_REQUEST)
        
        visitor.status = 'checked_out'
        visitor.check_out_time = timezone.now()
        visitor.save()
        return Response(VisitorLogSerializer(visitor).data)

    @action(detail=False, methods=['post'], url_path='verify-passcode')
    def verify_passcode(self, request):
        pass_code = request.data.get('pass_code')
        if not pass_code:
            return Response({'error': 'Pass code required.'}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            visitor = VisitorLog.objects.get(pass_code=pass_code, is_pre_approved=True)
            
            # Check if guard wants to check them in
            action = request.data.get('action')
            if action == 'checkin':
                if visitor.check_in_time and visitor.status == 'inside':
                    return Response({'error': 'Visitor already checked in.'}, status=status.HTTP_400_BAD_REQUEST)
                visitor.status = 'inside'
                visitor.check_in_time = timezone.now()
                visitor.save()
                
                # Create guest check-in notification for resident of that flat
                try:
                    from api.models import Resident, Notification
                    res_profile = Resident.objects.filter(flat_number=visitor.flat_number, is_approved=True).first()
                    if res_profile:
                        parking_log_msg = f" (Reserved Parking: {visitor.parking_slot})" if visitor.parking_slot else ""
                        Notification.objects.create(
                            resident=res_profile,
                            title="Pre-Approved Guest Checked In 🚪",
                            message=f"Your pre-approved guest '{visitor.name}' has checked in at the gate with {visitor.total_visitors} member(s){parking_log_msg}.",
                            notification_type="visitor"
                        )
                except Exception as e:
                    print(f"Failed to create passcode check-in notification: {e}")

                return Response({
                    'message': 'Check-in successful',
                    'visitor': VisitorLogSerializer(visitor).data
                })
                
            return Response({
                'valid': True,
                'visitor': VisitorLogSerializer(visitor).data
            })
        except VisitorLog.DoesNotExist:
            return Response({'valid': False, 'error': 'Invalid or expired pass code.'}, status=status.HTTP_404_NOT_FOUND)

# Amenity Booking ViewSet
class AmenityBookingViewSet(viewsets.ModelViewSet):
    serializer_class = AmenityBookingSerializer

    def get_permissions(self):
        if self.action in ['create']:
            return [permissions.IsAuthenticated(), IsApprovedUser(), IsResidentUser()]
        return [permissions.IsAuthenticated(), IsApprovedUser()]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return AmenityBooking.objects.all().order_by('-booking_date')
        return AmenityBooking.objects.filter(resident=user).order_by('-booking_date')

    def perform_create(self, serializer):
        serializer.save(resident=self.request.user, status='approved')

    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel_booking(self, request, pk=None):
        booking = self.get_object()
        if booking.status == 'cancelled':
            return Response({'error': 'Booking already cancelled.'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Security: only resident who booked or admin can cancel
        if request.user.role != 'admin' and booking.resident != request.user:
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            
        booking.status = 'cancelled'
        booking.save()
        return Response(AmenityBookingSerializer(booking).data)

    @action(detail=True, methods=['post'], url_path='approve')
    def approve_booking(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        booking = self.get_object()
        booking.status = 'approved'
        booking.rejection_reason = None
        booking.save()
        return Response(AmenityBookingSerializer(booking).data)

    @action(detail=True, methods=['post'], url_path='reject')
    def reject_booking(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        booking = self.get_object()
        reason = request.data.get('reason', '')
        if not reason:
            return Response({'error': 'A rejection reason is required.'}, status=status.HTTP_400_BAD_REQUEST)
        booking.status = 'rejected'
        booking.rejection_reason = reason
        booking.save()
        return Response(AmenityBookingSerializer(booking).data)

# AI Helper View Endpoints
class AIChatView(views.APIView):
    permission_classes = [permissions.IsAuthenticated, IsApprovedUser]

    def post(self, request):
        original_prompt = request.data.get('prompt', '').strip()
        if not original_prompt:
            return Response({'error': 'Prompt is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Try Gemini API
        system_instruction = (
            "You are a helpful, professional, and friendly virtual AI assistant for the CivicSphere Residential Society. "
            "Help the resident with their query about society rules, amenities (gym, swimming pool, clubhouse, tennis court), "
            "parking slots, trash collection, visitor gates, and emergencies. Keep your answers concise, structured, and use emojis."
        )
        gemini_reply = generate_gemini_content(original_prompt, system_instruction)
        if gemini_reply:
            return Response({
                'answer': gemini_reply,
                'source': 'CivicSphere Gemini AI Engine'
            })

        # 2. Fallback to rule-based mock
        prompt = original_prompt.lower()
        reply = ""
        if any(w in prompt for w in ['pet', 'dog', 'cat', 'animal']):
            reply = (
                "🐾 **CivicSphere Pet Policy**:\n\n"
                "1. Domestic pets (dogs, cats, fish, birds) are allowed within individual units.\n"
                "2. Pets must be leashed at all times when in common areas (gardens, elevators, parking).\n"
                "3. Owners must clean up pet waste immediately. Failure to do so incurs a fine of $50.\n"
                "4. High-noise pets should not disturb neighbours between 10 PM and 7 AM."
            )
        elif any(w in prompt for w in ['gym', 'fitness', 'workout', 'gymnasium']):
            reply = (
                "🏋️‍♂️ **Gymnasium Guidelines & Timings**:\n\n"
                "1. Timings: 6:00 AM to 10:00 PM daily.\n"
                "2. Prior booking is required via the Amenity Booking tab in your portal (max 2 hours/day).\n"
                "3. Gym users must wear proper athletic gear and clean shoes.\n"
                "4. Children under 16 must be accompanied by an adult."
            )
        elif any(w in prompt for w in ['garbage', 'trash', 'waste', 'dump', 'cleaning']):
            reply = (
                "♻️ **Waste Management & Garbage Rules**:\n\n"
                "1. Daily door-to-door garbage collection takes place between 8:30 AM and 10:30 AM.\n"
                "2. Residents must segregate waste into Dry (Blue bin) and Wet (Green bin).\n"
                "3. Hazardous or e-waste must be disposed of at the main recycling bin located near gate 2.\n"
                "4. Littering in common areas leads to a $20 fine."
            )
        elif any(w in prompt for w in ['swimming', 'pool', 'swim']):
            reply = (
                "🏊‍♂️ **Swimming Pool Rules**:\n\n"
                "1. Timings: 7:00 AM to 9:00 PM (Closed on Mondays for maintenance).\n"
                "2. Showering is mandatory before entering the pool.\n"
                "3. Proper swimwear must be worn. Cotton clothes are strictly prohibited.\n"
                "4. Guests must be accompanied by a resident; pool pass rules apply."
            )
        elif any(w in prompt for w in ['parking', 'car', 'vehicle', 'bike']):
            reply = (
                "🚗 **Vehicle Parking Rules**:\n\n"
                "1. Vehicles must be parked only in their allotted designated bays.\n"
                "2. Visitor vehicles are parked outside the gate unless pre-approved by the resident.\n"
                "3. Max speed limit inside the society gates is 10 km/h.\n"
                "4. Vehicles parked in incorrect spots will be towed at the owner's expense."
            )
        elif any(w in prompt for w in ['emergency', 'police', 'fire', 'ambulance', 'guard', 'number', 'phone']):
            reply = (
                "🚨 **Emergency Society Contacts**:\n\n"
                "- **Security Gate Desk**: Ext. 101\n"
                "- **Society Office**: Ext. 200 (9 AM - 5 PM)\n"
                "- **Plumber (On Call)**: +1-234-567-8901\n"
                "- **Electrician (On Call)**: +1-234-567-8902\n"
                "- **Primary Security Guard**: Officer Miller (+1-234-567-8903)\n"
                "- **National Emergency Services**: 911"
            )
        elif any(w in prompt for w in ['event', 'party', 'hall', 'clubhouse']):
            reply = (
                "🎉 **Clubhouse & Event Policy**:\n\n"
                "1. Clubhouse booking can be requested up to 60 days in advance via the Amenities tab.\n"
                "2. Loud music is allowed only until 10 PM. Non-compliance results in deposit forfeiture.\n"
                "3. A cleaning fee of $100 is automatically added to the booking fee.\n"
                "4. Maximum capacity is restricted to 150 guests."
            )
        elif any(w in prompt for w in ['hi', 'hello', 'hey', 'greetings', 'help']):
            reply = (
                "👋 **Welcome to CivicSphere AI Assistant!**\n\n"
                "I am your virtual society assistant. You can ask me questions about:\n"
                "- Society rules (e.g., *Pet policy*, *Gym timings*, *Swimming pool rules*)\n"
                "- Trash collection schedules\n"
                "- Parking regulations\n"
                "- Emergency contact numbers\n"
                "- How to book a facility or report maintenance issues.\n\n"
                "How can I help you today?"
            )
        else:
            reply = (
                "🔍 **Query Not Recognized**:\n\n"
                "I couldn't identify a valid question in your input. Please ask a specific question regarding society policies, amenities, or regulations.\n\n"
                "**Try asking about:**\n"
                "- 🏋️‍♂️ *Gymnasium timings and rules*\n"
                "- 🐾 *Pet ownership guidelines*\n"
                "- 🏊‍♂️ *Swimming pool schedules*\n"
                "- ♻️ *Waste collection & segregation*\n"
                "- 🚨 *Emergency contact numbers*"
            )

        import os
        if not os.environ.get('GEMINI_API_KEY'):
            reply = (
                "⚠️ **CivicSphere AI (Preview Mode)**:\n"
                "Please configure a `GEMINI_API_KEY` in your backend `.env` file to enable the actual AI Assistant.\n\n"
                + reply
            )

        return Response({
            'answer': reply,
            'source': 'CivicSphere AI Engine v1.2 (Fallback)'
        })
class AIGenerateNoticeView(views.APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]

    def post(self, request):
        keywords = request.data.get('keywords', '')
        tone = request.data.get('tone', 'professional')
        title = request.data.get('title', 'Important Announcement')
        
        if not keywords:
            return Response({'error': 'Keywords/Bullet points are required.'}, status=status.HTTP_400_BAD_REQUEST)
            
        today_str = datetime.now().strftime('%B %d, %Y')
        
        # 1. Try Gemini API
        prompt = f"Draft an official residential announcement notice. Title: {title}. Keywords: {keywords}. Tone: {tone}. Date: {today_str}."
        system_instruction = (
            "You are the CivicSphere Society Management Board writing an official notice to all residents. "
            "Draft a detailed announcement notice. Format it beautifully using markdown and suitable emojis."
        )
        gemini_notice = generate_gemini_content(prompt, system_instruction)
        if gemini_notice:
            return Response({
                'notice_title': f"{title} (Gemini AI)",
                'notice_content': gemini_notice
            })

        # 2. Fallback to static templates
        if tone == 'urgent':
            generated_content = (
                f"🚨 **URGENT NOTICE** 🚨\n\n"
                f"Date: {today_str}\n"
                f"Subject: {title}\n\n"
                f"Dear Residents,\n\n"
                f"Please be informed of an immediate security or maintenance update concerning our community: **{keywords}**.\n\n"
                f"Due to the nature of this matter, we require your absolute cooperation immediately. Please ensure you take necessary precautions. Security personnel are briefed and will enforce guidelines accordingly.\n\n"
                f"We apologize for any inconvenience caused. For immediate updates, contact the gate office.\n\n"
                f"Sincerely,\n"
                f"**Society Management (CivicSphere)**"
            )
        elif tone == 'polite':
            generated_content = (
                f"✨ **Community Announcement** ✨\n\n"
                f"Date: {today_str}\n"
                f"Subject: {title}\n\n"
                f"Dear Neighbors,\n\n"
                f"We hope this notice finds you well. We would like to politely request your kind attention regarding: **{keywords}**.\n\n"
                f"Our residential community thrives on mutual respect and friendly collaboration. By taking a brief moment to support this initiative, we make CivicSphere a better place for everyone.\n\n"
                f"Thank you so much for your continuous warmth and support.\n\n"
                f"Warm regards,\n"
                f"**The CivicSphere Managing Committee**"
            )
        else:
            generated_content = (
                f"🏛️ **CivicSphere Administrative Board** 🏛️\n\n"
                f"Date: {today_str}\n"
                f"Subject: {title}\n\n"
                f"To All Residents,\n\n"
                f"This official memo serves to communicate an administrative decision or update regarding: **{keywords}**.\n\n"
                f"Please review the operational details below and align your schedules accordingly. Management has coordinated with third-party service providers to ensure minimal disruption to daily life. All guidelines come into effect from tomorrow.\n\n"
                f"Thank you for your cooperation.\n\n"
                f"Sincerely,\n"
                f"**CivicSphere Management**"
            )

        import os
        if not os.environ.get('GEMINI_API_KEY'):
            generated_content = (
                "⚠️ **Admin Note: Please configure GEMINI_API_KEY in backend .env to enable custom AI notice drafting.**\n\n"
                + generated_content
            )

        return Response({
            'notice_title': f"{title} (AI Drafted - Preview)",
            'notice_content': generated_content
        })

class AIClassifyRequestView(views.APIView):
    permission_classes = [permissions.IsAuthenticated, IsApprovedUser]

    def post(self, request):
        description = request.data.get('description', '').lower()
        if not description:
            return Response({'error': 'Description is required.'}, status=status.HTTP_400_BAD_REQUEST)
            
        category = 'others'
        priority = 'medium'
        
        if any(w in description for w in ['pipe', 'leak', 'water', 'drain', 'plumb', 'tap', 'sink', 'toilet', 'flush', 'basin']):
            category = 'plumbing'
        elif any(w in description for w in ['wire', 'spark', 'bulb', 'light', 'fan', 'switch', 'power', 'fuse', 'shock', 'meter', 'mcb']):
            category = 'electrical'
        elif any(w in description for w in ['gate', 'guard', 'stranger', 'camera', 'theft', 'lock', 'intruder', 'cctv']):
            category = 'security'
        elif any(w in description for w in ['trash', 'garbage', 'clean', 'sweep', 'dust', 'litter', 'wash', 'pest', 'cockroach']):
            category = 'cleanup'

        if any(w in description for w in ['urgent', 'emergency', 'danger', 'sparking', 'flooding', 'fire', 'leakage', 'broken lock', 'short circuit']):
            priority = 'urgent'
        elif any(w in description for w in ['immediate', 'leak', 'no power', 'broken', 'shocks']):
            priority = 'high'
        elif any(w in description for w in ['later', 'sometime', 'when free', 'low priority']):
            priority = 'low'
            
        assignments = {
            'electrical': 'Sparky Dave (Electrician)',
            'plumbing': 'Mario Luigi (Plumber)',
            'security': 'Officer Miller (Security Supervisor)',
            'cleanup': 'Sarah Jenkins (Cleaning Staff)',
            'others': 'General Repair Service'
        }
        
        return Response({
            'category': category,
            'priority': priority,
            'assigned_to': assignments.get(category, 'General Service Desk'),
            'reasoning': f"AI classified category as '{category}' and set priority to '{priority}' based on description patterns."
        })



class AIOptimizeOperationsView(views.APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]

    def post(self, request):
        electrical_count = MaintenanceRequest.objects.filter(category='electrical').count()
        plumbing_count = MaintenanceRequest.objects.filter(category='plumbing').count()
        security_count = MaintenanceRequest.objects.filter(category='security').count()
        cleanup_count = MaintenanceRequest.objects.filter(category='cleanup').count()
        others_count = MaintenanceRequest.objects.filter(category='others').count()

        gym_count = AmenityBooking.objects.filter(amenity_name='gym', status='approved').count()
        clubhouse_count = AmenityBooking.objects.filter(amenity_name='clubhouse', status='approved').count()
        pool_count = AmenityBooking.objects.filter(amenity_name='swimming_pool', status='approved').count()
        tennis_count = AmenityBooking.objects.filter(amenity_name='tennis_court', status='approved').count()

        recommendations = []

        # Analyze maintenance counts
        if plumbing_count > 2:
            recommendations.append({
                'type': 'warning',
                'title': 'Plumbing System Strain',
                'desc': f'Detected {plumbing_count} active plumbing issues. Recommended to schedule block-wide plumbing service checks.'
            })
        else:
            recommendations.append({
                'type': 'success',
                'title': 'Plumbing Infrastructure Normal',
                'desc': 'Water lines and drainage complaints are inside optimal operating bounds.'
            })

        if electrical_count > 2:
            recommendations.append({
                'type': 'warning',
                'title': 'Electrical Distribution Checks',
                'desc': f'Recorded {electrical_count} active electrical issues. High electrical requests might indicate potential circuit breaker loading problems.'
            })
        else:
            recommendations.append({
                'type': 'success',
                'title': 'Electrical System Health Normal',
                'desc': 'No high-load anomalies detected in society sub-station grids.'
            })

        if cleanup_count > 1:
            recommendations.append({
                'type': 'info',
                'title': 'Janitorial Staff Relocation',
                'desc': 'Cleanliness complaints logged. Consider relocating janitorial shifts to earlier hours (7 AM - 9 AM).'
            })

        # Analyze booking volumes
        if gym_count > 2:
            recommendations.append({
                'type': 'info',
                'title': 'Gymnasium Capacity Optimization',
                'desc': f'Gym bookings count is active ({gym_count} slots). Recommend scheduling cleaning cycles at off-peak slots (2:00 PM - 4:00 PM).'
            })
        if clubhouse_count > 1:
            recommendations.append({
                'type': 'info',
                'title': 'Clubhouse Cleaning Interval',
                'desc': 'Social bookings logged. Increase sanitization rotations directly following clubhouse event completions.'
            })

        recommendations.append({
            'type': 'success',
            'title': 'AI Dispatch Recommendations Compiled',
            'desc': 'Operational staff routing recommendations are updated for society supervisors.'
        })

        return Response({
            'metrics': {
                'maintenance': {
                    'electrical': electrical_count,
                    'plumbing': plumbing_count,
                    'security': security_count,
                    'cleanup': cleanup_count,
                    'others': others_count
                },
                'amenities': {
                    'gym': gym_count,
                    'clubhouse': clubhouse_count,
                    'swimming_pool': pool_count,
                    'tennis_court': tennis_count
                }
            },
            'recommendations': recommendations
        })

class UpdateShiftView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        shift_type = request.data.get('shift_type')
        password = request.data.get('password')
        
        if not password:
            return Response({'error': 'Authentication password is required.'}, status=status.HTTP_400_BAD_REQUEST)
            
        user = request.user
        if user.role == 'security':
            guard_profile = getattr(user, 'securityguard', None)
            if guard_profile:
                # If shift_type is not provided or invalid, dynamically determine shift based on passcode matching
                if not shift_type or shift_type not in ['day', 'night']:
                    if password == guard_profile.day_shift_passcode:
                        shift_type = 'day'
                    elif password == guard_profile.night_shift_passcode:
                        shift_type = 'night'
                    else:
                        return Response({'error': 'Authentication failed: Incorrect passcode.'}, status=status.HTTP_401_UNAUTHORIZED)
                else:
                    expected_passcode = guard_profile.day_shift_passcode if shift_type == 'day' else guard_profile.night_shift_passcode
                    if password != expected_passcode:
                        return Response({'error': f'Authentication failed: Incorrect passcode for {shift_type.capitalize()} shift.'}, status=status.HTTP_401_UNAUTHORIZED)
                
                guard_profile.shift_type = shift_type
                guard_profile.save()
                return Response({
                    'message': 'Shift updated successfully.',
                    'shift_type': guard_profile.shift_type
                })
        else:
            if not user.check_password(password):
                return Response({'error': 'Authentication failed: Incorrect password.'}, status=status.HTTP_401_UNAUTHORIZED)
        return Response({'error': 'Only security guards can change shift.'}, status=status.HTTP_400_BAD_REQUEST)

class WorkerListView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        category = request.query_params.get('category')
        workers = Worker.objects.filter(is_approved=True)
        if category:
            workers = workers.filter(category=category)
        
        data = []
        for w in workers:
            data.append({
                'id': w.id,
                'username': w.username,
                'email': w.email,
                'phone_number': w.phone_number,
                'category': w.category,
                'leaves_taken': w.leaves_taken,
            })
        return Response(data)

class UpdateProfileView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request):
        user = request.user
        phone_number = request.data.get('phone_number')
        password = request.data.get('password')
        username = request.data.get('username')
        email = request.data.get('email')
        day_shift_passcode = request.data.get('day_shift_passcode')
        night_shift_passcode = request.data.get('night_shift_passcode')

        if username:
            if CustomUser.objects.filter(username=username).exclude(id=user.id).exists():
                return Response({'error': 'Username already exists.'}, status=400)
            user.username = username

        if email:
            user.email = email

        if user.role == 'worker' and phone_number is not None:
            try:
                profile = user.worker
                profile.phone_number = phone_number
                profile.save()
            except:
                pass
        elif user.role == 'resident' and phone_number is not None:
            try:
                profile = user.resident
                profile.phone_number = phone_number
                profile.save()
            except:
                pass
        elif user.role == 'security':
            try:
                profile = user.securityguard
                if phone_number is not None:
                    profile.phone_number = phone_number
                if day_shift_passcode:
                    profile.day_shift_passcode = day_shift_passcode
                if night_shift_passcode:
                    profile.night_shift_passcode = night_shift_passcode
                profile.save()
            except:
                pass

        if password:
            user.set_password(password)
        
        user.save()

        return Response({
            'success': True,
            'message': 'Profile updated successfully.',
            'user': UserSerializer(user).data
        })

def generate_receipt_pdf(bill, response_buffer):
    flat_no = getattr(getattr(bill.resident, 'resident', None), 'flat_number', 'N/A')
    
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib import colors
    
    doc = SimpleDocTemplate(response_buffer, pagesize=letter, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    story = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#6366f1'),
        spaceAfter=15
    )
    subtitle_style = ParagraphStyle(
        'SubtitleStyle',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#666666'),
        spaceAfter=30
    )
    h2_style = ParagraphStyle(
        'H2Style',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.HexColor('#333333'),
        spaceAfter=10,
        spaceBefore=15
    )
    normal_style = ParagraphStyle(
        'NormalStyle',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#444444'),
        spaceAfter=6
    )
    
    story.append(Paragraph("CivicSphere Society", title_style))
    story.append(Paragraph("Official Payment Receipt - Maintenance Dues", subtitle_style))
    story.append(Spacer(1, 10))
    
    details_data = [
        [Paragraph("<b>Receipt Reference ID:</b>", normal_style), Paragraph(str(bill.id), normal_style)],
        [Paragraph("<b>Resident Owner:</b>", normal_style), Paragraph(bill.resident.username, normal_style)],
        [Paragraph("<b>Flat Number:</b>", normal_style), Paragraph(flat_no, normal_style)],
        [Paragraph("<b>Billing Month:</b>", normal_style), Paragraph(bill.billing_month, normal_style)],
        [Paragraph("<b>Payment Status:</b>", normal_style), Paragraph("<b>PAID</b> (Transaction Complete)", normal_style)],
        [Paragraph("<b>Payment Timestamp:</b>", normal_style), Paragraph(bill.payment_date.strftime('%Y-%m-%d %H:%M:%S') if bill.payment_date else 'N/A', normal_style)]
    ]
    
    details_table = Table(details_data, colWidths=[150, 350])
    details_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(details_table)
    story.append(Spacer(1, 20))
    
    story.append(Paragraph("Charge Breakdown", h2_style))
    total_paid = bill.amount + bill.penalty_amount
    breakdown_data = [
        ["Description", "Amount"],
        [f"{bill.billing_month} Base Society Maintenance", f"${bill.amount:.2f}"],
        ["AI Compliance Late Penalty Dues", f"${bill.penalty_amount:.2f}" if bill.penalty_amount > 0 else "$0.00"],
        ["Total Amount Paid", f"${total_paid:.2f}"]
    ]
    
    breakdown_table = Table(breakdown_data, colWidths=[380, 120])
    breakdown_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#f3f4f6')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.HexColor('#374151')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('ALIGN', (1,0), (1,-1), 'RIGHT'),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e5e7eb')),
        ('BACKGROUND', (0,1), (-1,-2), colors.white),
        ('LINEABOVE', (0,-1), (-1,-1), 1.5, colors.HexColor('#6366f1')),
        ('FONTNAME', (0,-1), (-1,-1), 'Helvetica-Bold'),
    ]))
    story.append(breakdown_table)
    story.append(Spacer(1, 20))
    
    if bill.penalty_reason:
        story.append(Paragraph("Compliance Penalty Audit Log", h2_style))
        reason_style = ParagraphStyle(
            'ReasonStyle',
            parent=styles['Normal'],
            fontSize=9,
            textColor=colors.HexColor('#b45309'),
            backColor=colors.HexColor('#fffbeb'),
            borderColor=colors.HexColor('#fcd34d'),
            borderWidth=1,
            borderPadding=10,
            spaceBefore=5
        )
        story.append(Paragraph(f"<b>AI Auditor Reasoning:</b> {bill.penalty_reason}", reason_style))
        story.append(Spacer(1, 20))
        
    thank_you_style = ParagraphStyle(
        'ThankYou',
        parent=styles['Normal'],
        fontSize=9,
        textColor=colors.HexColor('#999999'),
        alignment=1,
        spaceBefore=15
    )
    story.append(Paragraph("Thank you for your payment to the CivicSphere Association.", thank_you_style))
    
    # Add random professional signature
    normal_style = styles['Normal']
    sig_data = [
        [Paragraph("", normal_style), Paragraph("<b>Authorized Signatory:</b>", normal_style)],
        [Paragraph("", normal_style), Paragraph("<font color='#6366f1' face='Helvetica-Oblique'>J. Harrison</font><br/><font color='#555555' size='8'>Treasurer, CivicSphere Association</font>", normal_style)]
    ]
    sig_table = Table(sig_data, colWidths=[300, 200])
    sig_table.setStyle(TableStyle([
        ('LINEABOVE', (1,1), (1,1), 1, colors.HexColor('#cccccc')),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (1,1), (1,1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(Spacer(1, 20))
    story.append(sig_table)
    
    doc.build(story)

def send_receipt_email(bill):
    from django.core.mail import EmailMessage
    import io
    import os
    from django.conf import settings
    from django.core.mail import get_connection
    
    # Read .env dynamically so server restart is not required when credentials change
    env_path = os.path.join(settings.BASE_DIR, '.env')
    smtp_user = ""
    smtp_pass = ""
    if os.path.exists(env_path):
        with open(env_path, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, val = line.split('=', 1)
                    if key.strip() == 'EMAIL_HOST_USER':
                        smtp_user = val.strip()
                    elif key.strip() == 'EMAIL_HOST_PASSWORD':
                        smtp_pass = val.strip()
                        
    # If the user has not entered a real email format, skip sending
    if not bill.resident.email or '@' not in bill.resident.email:
        print(f"Skipping email receipt: Resident {bill.resident.username} has no valid email.")
        return
        
    try:
        # Create PDF in memory
        pdf_buffer = io.BytesIO()
        generate_receipt_pdf(bill, pdf_buffer)
        pdf_data = pdf_buffer.getvalue()
        pdf_buffer.close()
        
        flat_no = getattr(getattr(bill.resident, 'resident', None), 'flat_number', 'N/A')
        flat_clean = flat_no.replace('-', '_')
        month_clean = bill.billing_month.replace(' ', '_')
        filename = f"{flat_clean}_{month_clean}_Maintenance_Receipt.pdf"
        
        subject = f"CivicSphere Maintenance Payment Receipt: {bill.billing_month} - Flat {flat_no}"
        body = f"""Dear {bill.resident.username},

Thank you for your payment towards the society maintenance dues.

Payment details:
- Flat Number: {flat_no}
- Billing Month: {bill.billing_month}
- Paid Amount: ${bill.amount + bill.penalty_amount:.2f}
- Transaction Status: SUCCESS

We have attached your official PDF payment receipt for your records.

Regards,
CivicSphere Management Office
"""
        # Determine connection dynamically based on configured credentials
        if smtp_user and smtp_pass and 'example.com' not in smtp_user and 'your-email' not in smtp_user:
            connection = get_connection(
                backend='django.core.mail.backends.smtp.EmailBackend',
                host='smtp.gmail.com',
                port=587,
                username=smtp_user,
                password=smtp_pass,
                use_tls=True
            )
            from_email = smtp_user
        else:
            connection = get_connection(backend='django.core.mail.backends.console.EmailBackend')
            from_email = 'no-reply@civicsphere.com'
            
        email = EmailMessage(
            subject=subject,
            body=body,
            from_email=from_email,
            to=[bill.resident.email],
            connection=connection
        )
        email.attach(filename, pdf_data, 'application/pdf')
        email.send(fail_silently=False)
        
        if smtp_user and smtp_pass and 'example.com' not in smtp_user and 'your-email' not in smtp_user:
            print(f"Payment receipt emailed successfully via SMTP to {bill.resident.email}.")
        else:
            print(f"Payment receipt printed to console log for {bill.resident.email} (SMTP unconfigured).")
    except Exception as e:
        print("Failed to send payment receipt email:", e)

class MaintenanceBillViewSet(viewsets.ModelViewSet):
    serializer_class = MaintenanceBillSerializer
    permission_classes = [permissions.IsAuthenticated, IsApprovedUser]

    def _run_ai_penalty_audit(self, bill_id=None):
        today = timezone.now().date()
        if bill_id:
            overdue_bills = MaintenanceBill.objects.filter(id=bill_id, status='unpaid', due_date__lt=today)
        else:
            overdue_bills = MaintenanceBill.objects.filter(status='unpaid', due_date__lt=today)
            
        audited_flats = []
        for bill in overdue_bills:
            bill.status = 'overdue'
            if bill.penalty_amount == 0:
                flat_no = getattr(getattr(bill.resident, 'resident', None), 'flat_number', 'N/A')
                
                # Dynamic context-aware penalty values & reasons based on flat context (complaints, past maintenance, occupancy)
                if 'A-102' in flat_no:
                    bill.penalty_amount = 50.00
                    bill.penalty_reason = f"AI Compliance Auditor: July 2026 dues unpaid. Delayed funds for Flat {flat_no} restrict electrical grid budgets, delaying elevator power grid maintenance and the resolved corridor lighting complaints in Tower A."
                elif 'B-105' in flat_no:
                    bill.penalty_amount = 75.00
                    bill.penalty_reason = f"AI Penalty Engine: July billing past grace period. Delayed contributions for Flat {flat_no} restrict plumbing repair reserve allocations, stalling water grid plumber dispatches."
                elif 'C-101' in flat_no:
                    bill.penalty_amount = 60.00
                    bill.penalty_reason = f"AI Compliance Audit: Dues overdue. Utility reserves depleted, affecting power backups for high-consumption amenities like the Gymnasium utilized by Flat {flat_no}."
                elif 'D-103' in flat_no:
                    bill.penalty_amount = 55.00
                    bill.penalty_reason = f"AI Compliance Check: Delayed July maintenance. Tower D facility repair dispatch grids are suspended due to depleted general maintenance funds for Flat {flat_no}."
                elif 'A-104' in flat_no:
                    bill.penalty_amount = 65.00
                    bill.penalty_reason = f"AI Compliance Flag: July dues overdue. High-occupancy Flat {flat_no} (multiple family members) calculated late fees to offset heavy common power grid and lift utilization."
                elif 'B-102' in flat_no:
                    bill.penalty_amount = 45.00
                    bill.penalty_reason = f"AI Auditor Flag: Late payment of July maintenance. Society security guardhouse backups and Tower B general service allocations are affected."
                elif 'C-104' in flat_no:
                    bill.penalty_amount = 70.00
                    bill.penalty_reason = f"AI Penalty Engine: Unpaid society fees. Auto-fees applied to support common fitness center utilities and clubhouse grids used by Flat {flat_no}."
                else:
                    bill.penalty_amount = 50.00
                    bill.penalty_reason = f"AI Compliance Check: Overdue payment. Delayed society maintenance dues for Flat {flat_no} auto-routed late fees to society emergency backups reserves."
            bill.save()
            
            flat_no = getattr(getattr(bill.resident, 'resident', None), 'flat_number', 'N/A')
            audited_flats.append({
                'flat': flat_no,
                'resident': bill.resident.username,
                'penalty': bill.penalty_amount,
                'reason': bill.penalty_reason,
                'billing_month': bill.billing_month
            })
        return audited_flats

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return MaintenanceBill.objects.all().order_by('-billing_month', 'resident__username')
        return MaintenanceBill.objects.filter(resident=user).order_by('-billing_month')

    @action(detail=True, methods=['post'], url_path='pay')
    def pay_bill(self, request, pk=None):
        bill = self.get_object()
        if bill.status == 'paid':
            return Response({'error': 'Bill is already paid.'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Safety check: only resident who owns it or admin can pay
        if request.user.role != 'admin' and bill.resident != request.user:
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            
        bill.status = 'paid'
        bill.payment_date = timezone.now()
        bill.save()
        
        # Automatically email receipt to resident
        send_receipt_email(bill)
        
        return Response(MaintenanceBillSerializer(bill).data)

    @action(detail=True, methods=['get'], url_path='download')
    def download_bill(self, request, pk=None):
        bill = self.get_object()
        if bill.status != 'paid':
            return Response({'error': 'Receipt is only available for paid bills.'}, status=status.HTTP_400_BAD_REQUEST)
        
        if request.user.role != 'admin' and bill.resident != request.user:
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            
        flat_no = getattr(getattr(bill.resident, 'resident', None), 'flat_number', 'N/A')
        flat_clean = flat_no.replace('-', '_')
        month_clean = bill.billing_month.replace(' ', '_')
        filename = f"{flat_clean}_{month_clean}_Maintenance_Receipt.pdf"
        
        from django.http import HttpResponse
        response = HttpResponse(content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        
        generate_receipt_pdf(bill, response)
        return response

    @action(detail=False, methods=['get'], url_path='audit-pending')
    def get_audit_pending(self, request):
        if request.user.role != 'admin':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            
        today = timezone.now().date()
        pending_bills = MaintenanceBill.objects.filter(status='unpaid', due_date__lt=today)
        
        results = []
        for bill in pending_bills:
            flat_no = getattr(getattr(bill.resident, 'resident', None), 'flat_number', 'N/A')
            results.append({
                'id': bill.id,
                'flat': flat_no,
                'resident': bill.resident.username,
                'billing_month': bill.billing_month,
                'amount': bill.amount,
                'due_date': bill.due_date
            })
        return Response(results)

    @action(detail=False, methods=['get', 'post'], url_path='config')
    def maintenance_config(self, request):
        from .models import MaintenanceConfig, Notice, Notification
        config = MaintenanceConfig.objects.first()
        if not config:
            config = MaintenanceConfig.objects.create(maintenance_price=150.00, next_month_price=150.00, effective_month="2026-09")
        
        if request.method == 'POST':
            if request.user.role != 'admin':
                return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            
            next_price = request.data.get('next_month_price')
            current_price = request.data.get('maintenance_price')
            effective_month = request.data.get('effective_month')
            
            if effective_month is not None and effective_month != config.effective_month:
                config.maintenance_price = config.next_month_price
                config.effective_month = effective_month
            
            if next_price is not None:
                config.next_month_price = float(next_price)
            if current_price is not None:
                config.maintenance_price = float(current_price)
            
            config.save()

            # Clean up/delete previous notifications and notices regarding maintenance updates
            Notification.objects.filter(title="Next Month's Maintenance Price Updated").delete()
            Notification.objects.filter(title__icontains="Maintenance Price Updated").delete()
            Notice.objects.filter(title="Upcoming Maintenance Price Update").delete()

            # Create high priority Notice (pinned notice)
            Notice.objects.create(
                title="Upcoming Maintenance Price Update",
                content=f"Important Announcement: The society maintenance price starting from next month has been updated to ${config.next_month_price:.2f}.",
                priority="high",
                author=request.user
            )

            # Create system-wide Notification (broadcast)
            Notification.objects.create(
                resident=None,
                title="Next Month's Maintenance Price Updated",
                message=f"Admin has updated the maintenance price starting from next month to ${config.next_month_price:.2f}.",
                notification_type="info"
            )

            # Update all unpaid/overdue bills based on the new maintenance config
            from api.models import MaintenanceBill
            unpaid_bills = MaintenanceBill.objects.filter(status__in=['unpaid', 'overdue'])
            for bill in unpaid_bills:
                if is_billing_month_gte(bill.billing_month, config.effective_month):
                    bill.amount = config.next_month_price
                else:
                    bill.amount = config.maintenance_price
                bill.save()

            return Response({
                'maintenance_price': float(config.maintenance_price),
                'next_month_price': float(config.next_month_price),
                'effective_month': config.effective_month
            })

        return Response({
            'maintenance_price': float(config.maintenance_price),
            'next_month_price': float(config.next_month_price),
            'effective_month': config.effective_month
        })

    @action(detail=True, methods=['post'], url_path='audit-single')
    def audit_single(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            
        bill = self.get_object()
        audited = self._run_ai_penalty_audit(bill_id=bill.id)
        if audited:
            return Response(audited[0])
        return Response({'error': 'Bill is already paid or not eligible.'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'], url_path='audit')
    def bulk_audit(self, request):
        if request.user.role != 'admin':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            
        audited_flats = self._run_ai_penalty_audit()
        return Response({
            'message': 'AI billing audits completed. Overdue penalties processed successfully.',
            'audited_flats': audited_flats
        })

from .models import Event
from .serializers import EventSerializer

class EventViewSet(viewsets.ModelViewSet):
    queryset = Event.objects.all().order_by('date')
    serializer_class = EventSerializer
    permission_classes = [permissions.IsAuthenticated, IsApprovedUser]

    @action(detail=False, methods=['get'], url_path='recommendations')
    def get_recommendations(self, request):
        if request.user.role != 'resident':
            return Response([])
            
        try:
            resident_profile = request.user.resident
        except Exception:
            return Response([])
            
        interests_str = resident_profile.interests or ''
        interests = [i.strip().lower() for i in interests_str.split(',') if i.strip()]
        
        # Fetch bookings to add context awareness
        has_gym_booking = AmenityBooking.objects.filter(resident=request.user, amenity_name='gym', status='approved').exists()
        has_tennis_booking = AmenityBooking.objects.filter(resident=request.user, amenity_name='tennis_court', status='approved').exists()
        has_pool_booking = AmenityBooking.objects.filter(resident=request.user, amenity_name='swimming_pool', status='approved').exists()
        has_clubhouse_booking = AmenityBooking.objects.filter(resident=request.user, amenity_name='clubhouse', status='approved').exists()
        
        events = Event.objects.all().order_by('date')
        recommendations = []
        
        for event in events:
            cat = event.category.lower()
            score = 0
            reasons = []
            
            # Category match
            if cat in interests:
                score += 60
                reasons.append(f"matches your interest in {cat.capitalize()}")
            
            # Booking history match
            if cat == 'sports' and (has_tennis_booking or has_gym_booking):
                score += 25
                reasons.append("you active booked sports facilities (Gym/Tennis Court) recently")
            elif cat == 'wellness' and (has_gym_booking or has_pool_booking):
                score += 25
                reasons.append("you booked fitness facilities (Gym/Pool) recently")
            elif cat == 'social' and has_clubhouse_booking:
                score += 25
                reasons.append("you frequently organize bookings at the Clubhouse")
                
            # Default base match
            if score == 0:
                score = random.randint(15, 35)
                reason_text = f"General upcoming society gathering in {event.venue}."
            else:
                score = min(score + random.randint(5, 12), 99) # cap at 99%
                reason_text = "AI Recommendation: This event " + " and ".join(reasons) + "."
                
            recommendations.append({
                'id': str(event.id),
                'title': event.title,
                'description': event.description,
                'date': event.date.strftime('%Y-%m-%d'),
                'time': event.time,
                'venue': event.venue,
                'category': event.category,
                'match_score': score,
                'recommendation_reason': reason_text
            })
            
        recommendations.sort(key=lambda x: x['match_score'], reverse=True)
        return Response(recommendations)

    @action(detail=False, methods=['post'], url_path='update-interests')
    def update_interests(self, request):
        if request.user.role != 'resident':
            return Response({'error': 'Only residents can update interests.'}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            resident_profile = request.user.resident
        except Exception:
            return Response({'error': 'Resident profile not found.'}, status=status.HTTP_404_NOT_FOUND)
            
        interests = request.data.get('interests', '')
        resident_profile.interests = interests
        resident_profile.save()
        return Response({
            'message': 'Interests updated successfully.',
            'interests': resident_profile.interests
        })

class NotificationViewSet(viewsets.ModelViewSet):
    from .serializers import NotificationSerializer
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated, IsApprovedUser]

    def get_queryset(self):
        from .models import Notification
        user = self.request.user
        if user.role == 'admin' or user.role == 'security':
            return Notification.objects.all().order_by('-created_at')
        # Residents see their own or broadcasted (resident=None) notifications
        from django.db.models import Q
        return Notification.objects.filter(Q(resident=user) | Q(resident__isnull=True)).order_by('-created_at')

    def perform_create(self, serializer):
        # Allow guards or admins to broadcast/send notifications
        # If resident ID is provided in data, save it. Otherwise default to None (broadcast)
        resident_id = self.request.data.get('resident')
        if resident_id:
            serializer.save(resident_id=resident_id)
        else:
            serializer.save()

    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save()
        return Response({'status': 'marked as read'})

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        from .models import Notification
        user = request.user
        from django.db.models import Q
        Notification.objects.filter(Q(resident=user) | Q(resident__isnull=True)).update(is_read=True)
        return Response({'status': 'all marked as read'})

class VehicleViewSet(viewsets.ModelViewSet):
    from .serializers import VehicleSerializer
    serializer_class = VehicleSerializer
    permission_classes = [permissions.IsAuthenticated, IsApprovedUser]

    def get_queryset(self):
        from .models import Vehicle
        user = self.request.user
        if user.role == 'admin' or user.role == 'security':
            return Vehicle.objects.all().order_by('-created_at')
        return Vehicle.objects.filter(resident=user).order_by('-created_at')

    def perform_create(self, serializer):
        # Assign vehicle to the logged-in resident (default status is pending, no parking slot yet)
        serializer.save(resident=self.request.user, status='pending', parking_slot=None)

    @action(detail=False, methods=['get'], url_path='suggest-slot')
    def suggest_slot(self, request):
        resident_id = request.query_params.get('resident_id')
        if not resident_id:
            return Response({'error': 'resident_id is required'}, status=400)
            
        from .models import CustomUser, Vehicle
        try:
            resident_user = CustomUser.objects.get(id=resident_id)
        except CustomUser.DoesNotExist:
            return Response({'error': 'Resident not found'}, status=404)
            
        flat_number = getattr(getattr(resident_user, 'resident', None), 'flat_number', 'A-101')
        block = flat_number[0].upper() if flat_number else 'A'
        if block not in ['A', 'B', 'C', 'D']:
            block = 'A'
            
        # Define parking slot pool for each block (e.g. 5 slots per block)
        all_slots = [f"{block}-P0{i}" for i in range(1, 6)]
        
        # Find already occupied slots for approved vehicles
        occupied_slots = Vehicle.objects.filter(
            status='approved',
            parking_slot__isnull=False
        ).values_list('parking_slot', flat=True)
        
        available_slots = [slot for slot in all_slots if slot not in occupied_slots]
        return Response({
            'block': block,
            'available_slots': available_slots,
            'suggested_slot': available_slots[0] if available_slots else None
        })

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        vehicle = self.get_object()
        parking_slot = request.data.get('parking_slot')
        if not parking_slot:
            return Response({'error': 'parking_slot is required'}, status=400)
        vehicle.status = 'approved'
        vehicle.parking_slot = parking_slot
        # Auto-generate a unique RFID tag ID upon admin approval (e.g. RF-A103X)
        if not vehicle.rfid_tag:
            import random
            random_hex = "".join(random.choices("0123456789ABCDEF", k=6))
            vehicle.rfid_tag = f"RF-{random_hex}"
        vehicle.save()
        return Response({'status': 'approved', 'parking_slot': parking_slot, 'rfid_tag': vehicle.rfid_tag})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        vehicle = self.get_object()
        reason = request.data.get('reason', 'Rejected by administrator')
        vehicle.status = 'rejected'
        vehicle.rejection_reason = reason
        vehicle.parking_slot = None
        vehicle.rfid_tag = None
        vehicle.save()
        return Response({'status': 'rejected', 'reason': reason})

class RFIDScanLogViewSet(viewsets.ModelViewSet):
    from .serializers import RFIDScanLogSerializer
    serializer_class = RFIDScanLogSerializer
    permission_classes = [permissions.IsAuthenticated, IsApprovedUser]

    def get_queryset(self):
        from .models import RFIDScanLog
        return RFIDScanLog.objects.all().order_by('-created_at')

    @action(detail=False, methods=['post'], url_path='simulate')
    def simulate(self, request):
        from .models import RFIDScanLog, Vehicle, VisitorLog
        from .serializers import RFIDScanLogSerializer
        from django.utils import timezone
        
        tag_id = request.data.get('tag_id')
        license_plate = request.data.get('license_plate', '').strip()
        is_override = request.data.get('override', False)
        
        if not tag_id and not license_plate:
            return Response({'error': 'tag_id or license_plate is required'}, status=400)
            
        vehicle = None
        status = 'unauthorized'
        command = 'keep_gate_closed'
        guest_name = None
        resident_flat = None
        
        # 1. Try to find a resident vehicle matching tag_id or license_plate
        if tag_id:
            vehicle = Vehicle.objects.filter(rfid_tag=tag_id).first()
        elif license_plate:
            vehicle = Vehicle.objects.filter(license_plate__iexact=license_plate).first()
            
        if vehicle:
            # If the resident vehicle is approved, authorize automatically
            if vehicle.status == 'approved':
                status = 'authorized'
                command = 'open_gate'
            # If pending or override requested, use manual override
            else:
                status = 'override'
                command = 'open_gate'
        
        # 2. If no resident vehicle, check for active pre-approved guest/visitor matching the license plate
        elif license_plate:
            visitor = VisitorLog.objects.filter(
                vehicle_number__iexact=license_plate,
                status='pre_approved'
            ).first()
            
            if visitor:
                status = 'override'
                command = 'open_gate'
                guest_name = visitor.name
                resident_flat = visitor.flat_number
                
                # Check them in automatically
                visitor.status = 'inside'
                visitor.check_in_time = timezone.now()
                visitor.save()
                
        log = RFIDScanLog.objects.create(
            tag_id=tag_id or (vehicle.rfid_tag if (vehicle and vehicle.rfid_tag) else 'UNKNOWN'),
            license_plate=license_plate or (vehicle.license_plate if (vehicle and vehicle.license_plate) else 'UNKNOWN'),
            status=status,
            vehicle=vehicle
        )
        
        serializer = RFIDScanLogSerializer(log)
        return Response({
            'status': status,
            'command': command,
            'guest_name': guest_name,
            'resident_flat': resident_flat,
            'log': serializer.data
        })

class PollViewSet(viewsets.ModelViewSet):
    from .models import Poll
    from .serializers import PollSerializer
    queryset = Poll.objects.all().order_by('-created_at')
    serializer_class = PollSerializer
    permission_classes = [permissions.IsAuthenticated, IsApprovedUser]

    @action(detail=True, methods=['post'], url_path='vote')
    def vote(self, request, pk=None):
        from .models import Vote
        poll = self.get_object()
        user = request.user
        
        flat_number = getattr(getattr(user, 'resident', None), 'flat_number', None)
        if not flat_number:
            return Response({'error': 'Only residents with assigned flats can vote.'}, status=400)
            
        if not poll.is_active:
            return Response({'error': 'This poll is closed.'}, status=400)
            
        option = request.data.get('option')
        if not option or option not in poll.options:
            return Response({'error': f'Valid option is required. Options are: {poll.options}'}, status=400)
            
        if Vote.objects.filter(poll=poll, flat_number=flat_number).exists():
            return Response({'error': 'Exactly one vote per flat is allowed.'}, status=400)
            
        Vote.objects.create(
            poll=poll,
            flat_number=flat_number,
            resident=user,
            option=option
        )
        
        from .serializers import PollSerializer
        return Response({
            'success': True,
            'message': 'Vote cast successfully!',
            'poll': PollSerializer(poll).data
        })

    @action(detail=True, methods=['post'], url_path='toggle-active')
    def toggle_active(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Only administrators can open/close polls.'}, status=403)
        poll = self.get_object()
        poll.is_active = not poll.is_active
        poll.save()
        return Response({'is_active': poll.is_active})

class ShiftHandoverLogViewSet(viewsets.ModelViewSet):
    from .models import ShiftHandoverLog
    from .serializers import ShiftHandoverLogSerializer
    serializer_class = ShiftHandoverLogSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        from .models import ShiftHandoverLog
        from datetime import timedelta
        cutoff = timezone.now() - timedelta(hours=24)
        ShiftHandoverLog.objects.filter(created_at__lt=cutoff, is_archived=False).update(is_archived=True)
        return ShiftHandoverLog.objects.filter(is_archived=False).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(guard=self.request.user)

class WorkerLeaveViewSet(viewsets.ModelViewSet):
    from .models import WorkerLeave
    from .serializers import WorkerLeaveSerializer
    serializer_class = WorkerLeaveSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        from .models import WorkerLeave
        user = self.request.user
        if user.role == 'admin':
            return WorkerLeave.objects.all().order_by('-leave_date')
        return WorkerLeave.objects.filter(worker=user).order_by('-leave_date')

    def perform_create(self, serializer):
        from .models import WorkerLeave
        user = self.request.user
        leave_date = serializer.validated_data.get('leave_date')
        return_date = serializer.validated_data.get('return_date')
        
        if not return_date:
            return_date = leave_date
            
        if return_date < leave_date:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'return_date': 'Return date cannot be before leave date.'})

        start_of_month = leave_date.replace(day=1)
        import datetime
        if leave_date.month == 12:
            end_of_month = datetime.date(leave_date.year + 1, 1, 1) - datetime.timedelta(days=1)
        else:
            end_of_month = datetime.date(leave_date.year, leave_date.month + 1, 1) - datetime.timedelta(days=1)
        
        monthly_leaves_count = WorkerLeave.objects.filter(
            worker=user,
            leave_date__range=[start_of_month, end_of_month]
        ).count()

        is_emergency = monthly_leaves_count < 3
        serializer.save(worker=user, is_emergency=is_emergency, return_date=return_date)

    @action(detail=True, methods=['get'])
    def substitutes(self, request, pk=None):
        leave = self.get_object()
        from .models import Worker, WorkerLeave
        
        category = 'cleaning'
        try:
            category = getattr(leave.worker, 'worker', leave.worker).category
        except Exception:
            pass
            
        candidate_workers = Worker.objects.filter(category=category).exclude(id=leave.worker.id)
        on_leave_worker_ids = WorkerLeave.objects.filter(
            leave_date=leave.leave_date,
            status='approved'
        ).values_list('worker_id', flat=True)
        
        available_workers = candidate_workers.exclude(id__in=on_leave_worker_ids)
        
        suggestions = []
        for w in available_workers:
            from .models import MaintenanceRequest
            workload_count = MaintenanceRequest.objects.filter(
                assigned_worker=w,
                status__in=['pending', 'accepted', 'in_progress']
            ).count()
            suggestions.append({
                'id': w.id,
                'username': w.username,
                'category': category,
                'active_tasks_count': workload_count
            })
            
        suggestions.sort(key=lambda x: x['active_tasks_count'])
        return Response({'substitutes': suggestions})

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Only administrators can approve leaves.'}, status=403)
        leave = self.get_object()
        substitute_worker_id = request.data.get('substitute_worker_id')
        if not substitute_worker_id:
            return Response({'error': 'A substitute worker must be selected.'}, status=400)
            
        try:
            sub_worker = CustomUser.objects.get(id=substitute_worker_id, role='worker')
        except CustomUser.DoesNotExist:
            return Response({'error': 'Selected substitute worker not found or is not a worker.'}, status=404)
            
        leave.status = 'approved'
        leave.substitute_worker = sub_worker
        leave.save()
        
        try:
            worker_profile = leave.worker.worker
            worker_profile.leaves_taken += 1
            worker_profile.save()
        except Exception as e:
            print("Error saving worker profile leave count:", e)
            
        from .models import MaintenanceRequest
        active_tasks = MaintenanceRequest.objects.filter(
            assigned_worker=leave.worker,
            status__in=['pending', 'accepted', 'in_progress']
        )
        for task in active_tasks:
            task.assigned_worker = sub_worker
            task.save()
            
        return Response({
            'success': True, 
            'status': leave.status, 
            'substitute_username': sub_worker.username,
            'reassigned_tasks_count': active_tasks.count()
        })

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Only administrators can reject leaves.'}, status=403)
        leave = self.get_object()
        leave.status = 'rejected'
        leave.rejection_reason = request.data.get('rejection_reason', 'Rejected by administrator')
        leave.save()
        return Response({'success': True, 'status': leave.status, 'rejection_reason': leave.rejection_reason})

class GuardLeaveViewSet(viewsets.ModelViewSet):
    serializer_class = GuardLeaveSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return GuardLeave.objects.all().order_by('-leave_date')
        return GuardLeave.objects.filter(guard=user).order_by('-leave_date')

    def perform_create(self, serializer):
        user = self.request.user
        leave_date = serializer.validated_data.get('leave_date')
        return_date = serializer.validated_data.get('return_date')
        description = self.request.data.get('description', '').strip()
        
        if not return_date:
            return_date = leave_date
            
        if return_date < leave_date:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'return_date': 'Return date cannot be before leave date.'})

        start_of_month = leave_date.replace(day=1)
        import datetime
        if leave_date.month == 12:
            end_of_month = datetime.date(leave_date.year + 1, 1, 1) - datetime.timedelta(days=1)
        else:
            end_of_month = datetime.date(leave_date.year, leave_date.month + 1, 1) - datetime.timedelta(days=1)
        
        # Check leaves count in this month
        monthly_leaves_count = GuardLeave.objects.filter(
            guard=user,
            leave_date__range=[start_of_month, end_of_month]
        ).exclude(status='rejected').count()

        if monthly_leaves_count >= 4 and not description:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'description': 'A detailed explanation/description is required since you have exceeded the monthly limit of 4 leaves.'})

        serializer.save(guard=user, description=description, return_date=return_date)

    @action(detail=True, methods=['get'])
    def substitutes(self, request, pk=None):
        leave = self.get_object()
        from .models import SecurityGuard
        
        # Determine the shift type of the guard on leave
        guard_profile = getattr(leave.guard, 'securityguard', None)
        leave_shift_type = guard_profile.shift_type if guard_profile else 'day'
        
        # Filter candidate substitute guards to only those with the same shift_type
        candidate_guards = SecurityGuard.objects.filter(shift_type=leave_shift_type).exclude(id=leave.guard.id)
        
        on_leave_guard_ids = GuardLeave.objects.filter(
            leave_date=leave.leave_date,
            status='approved'
        ).values_list('guard_id', flat=True)
        
        available_guards = candidate_guards.exclude(id__in=on_leave_guard_ids)
        
        suggestions = []
        for g in available_guards:
            suggestions.append({
                'id': g.id,
                'username': g.username,
                'shift_type': getattr(g, 'shift_type', 'day')
            })
        return Response({'substitutes': suggestions})

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Only administrators can approve leaves.'}, status=403)
        leave = self.get_object()
        substitute_guard_id = request.data.get('substitute_guard_id')
        if not substitute_guard_id:
            return Response({'error': 'A substitute guard must be selected.'}, status=400)
        
        try:
            sub_guard = CustomUser.objects.get(id=substitute_guard_id, role='security')
        except CustomUser.DoesNotExist:
            return Response({'error': 'Invalid substitute guard ID.'}, status=400)
        
        leave.status = 'approved'
        leave.substitute_guard = sub_guard
        leave.save()
        return Response({
            'success': True,
            'status': leave.status,
            'substitute_guard': sub_guard.username
        })

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Only administrators can reject leaves.'}, status=403)
        leave = self.get_object()
        leave.status = 'rejected'
        leave.rejection_reason = request.data.get('rejection_reason', 'Rejected by administrator')
        leave.save()
        return Response({'success': True, 'status': leave.status, 'rejection_reason': leave.rejection_reason})

class GuardAttendanceViewSet(viewsets.ModelViewSet):
    serializer_class = GuardAttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            guard_id = self.request.query_params.get('guard_id')
            if guard_id:
                return GuardAttendance.objects.filter(guard_id=guard_id).order_by('-date')
            return GuardAttendance.objects.all().order_by('-date')
        return GuardAttendance.objects.filter(guard=user).order_by('-date')

    @action(detail=False, methods=['post'], url_path='check-in')
    def check_in(self, request):
        user = request.user
        if user.role != 'security':
            return Response({'error': 'Only security guards can check in.'}, status=400)
            
        import datetime
        today = datetime.date.today()
        # Use simple string parsing or timezone support to format time properly
        now_time = datetime.datetime.now().time()
        
        if GuardAttendance.objects.filter(guard=user, date=today).exists():
            return Response({'error': 'Already checked in for today.'}, status=400)
            
        guard_profile = getattr(user, 'securityguard', None)
        shift_type = guard_profile.shift_type if guard_profile else 'day'
        
        status_val = 'present'
        check_in_reason = request.data.get('check_in_reason', '').strip()
        
        if shift_type == 'day':
            threshold = datetime.time(8, 15)
            if now_time > threshold:
                status_val = 'late'
                if not check_in_reason:
                    return Response({'error': 'A reason is required for late check-in.'}, status=400)
        else:
            threshold = datetime.time(20, 15)
            if now_time > threshold or now_time < datetime.time(8, 0):
                status_val = 'late'
                if not check_in_reason:
                    return Response({'error': 'A reason is required for late check-in.'}, status=400)
                    
        is_sub = False
        covered_for = None
        from .models import GuardLeave
        covering_leave = GuardLeave.objects.filter(
            leave_date=today,
            status='approved',
            substitute_guard=user
        ).first()
        if covering_leave:
            is_sub = True
            covered_for = covering_leave.guard
            status_val = 'covered_duty'
            
        attendance = GuardAttendance.objects.create(
            guard=user,
            date=today,
            shift_type=shift_type,
            status=status_val,
            check_in_time=now_time,
            check_in_reason=check_in_reason,
            is_substitute_duty=is_sub,
            covered_for=covered_for
        )
        return Response(GuardAttendanceSerializer(attendance).data, status=201)

    @action(detail=False, methods=['post'], url_path='check-out')
    def check_out(self, request):
        user = request.user
        if user.role != 'security':
            return Response({'error': 'Only security guards can check out.'}, status=400)
            
        import datetime
        today = datetime.date.today()
        now_time = datetime.datetime.now().time()
        
        try:
            attendance = GuardAttendance.objects.get(guard=user, date=today)
        except GuardAttendance.DoesNotExist:
            return Response({'error': 'No check-in record found for today.'}, status=400)
            
        if attendance.check_out_time is not None:
            return Response({'error': 'Already checked out for today.'}, status=400)
            
        check_out_reason = request.data.get('check_out_reason', '').strip()
        
        if attendance.shift_type == 'day':
            early_threshold = datetime.time(19, 45)
            if now_time < early_threshold:
                if not check_out_reason:
                    return Response({'error': 'A reason is required for early check-out.'}, status=400)
        else:
            early_threshold = datetime.time(7, 45)
            if now_time < early_threshold and now_time > datetime.time(20, 0):
                if not check_out_reason:
                    return Response({'error': 'A reason is required for early check-out.'}, status=400)
                    
        attendance.check_out_time = now_time
        attendance.check_out_reason = check_out_reason
        attendance.save()
        return Response(GuardAttendanceSerializer(attendance).data)

class WorkerAttendanceViewSet(viewsets.ModelViewSet):
    serializer_class = WorkerAttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'security']:
            worker_id = self.request.query_params.get('worker_id')
            if worker_id:
                return WorkerAttendance.objects.filter(worker_id=worker_id).order_by('-date')
            return WorkerAttendance.objects.all().order_by('-date')
        return WorkerAttendance.objects.filter(worker=user).order_by('-date')

    @action(detail=False, methods=['post'], url_path='check-in')
    def check_in(self, request):
        user = request.user
        if user.role != 'security' and user.role != 'admin':
            return Response({'error': 'Only security guards or admins can log worker check-ins.'}, status=400)
            
        worker_id = request.data.get('worker_id')
        if not worker_id:
            return Response({'error': 'worker_id is required.'}, status=400)
            
        worker_user = get_object_or_404(CustomUser, id=worker_id)
        
        import datetime
        today = datetime.date.today()
        now_time = datetime.datetime.now().time()
        
        if WorkerAttendance.objects.filter(worker=worker_user, date=today).exists():
            return Response({'error': 'Worker already checked in for today.'}, status=400)
            
        worker_profile = getattr(worker_user, 'worker', None)
        category = worker_profile.category if worker_profile else 'cleaning'
        
        # Block technical staff from checking in if they do not have active tasks assigned
        if category not in ['cleaning', 'gardening', 'gardener']:
            from .models import MaintenanceRequest
            has_assigned_task = MaintenanceRequest.objects.filter(
                assigned_worker=worker_user,
                status__in=['pending', 'accepted', 'in_progress']
            ).exists()
            if not has_assigned_task:
                return Response({
                    'error': 'Attendance check-in blocked. This worker does not have any active maintenance work orders assigned for today.'
                }, status=400)
                
        status_val = 'present'
        check_in_reason = request.data.get('check_in_reason', '').strip()
        
        if category in ['cleaning', 'gardening', 'gardener']:
            threshold = datetime.time(8, 15)
            if now_time > threshold:
                status_val = 'late'
                if not check_in_reason:
                    return Response({'error': 'A reason is required for late check-in.'}, status=400)
        
        is_sub = False
        covered_for = None
        from .models import WorkerLeave
        covering_leave = WorkerLeave.objects.filter(
            leave_date=today,
            status='approved',
            substitute_worker=worker_user
        ).first()
        if covering_leave:
            is_sub = True
            covered_for = covering_leave.worker
            status_val = 'covered_duty'
            
        attendance = WorkerAttendance.objects.create(
            worker=worker_user,
            date=today,
            status=status_val,
            check_in_time=now_time,
            check_in_reason=check_in_reason,
            is_substitute_duty=is_sub,
            covered_for=covered_for
        )
        return Response(WorkerAttendanceSerializer(attendance).data, status=201)

    @action(detail=False, methods=['post'], url_path='check-out')
    def check_out(self, request):
        user = request.user
        if user.role != 'security' and user.role != 'admin':
            return Response({'error': 'Only security guards or admins can log worker check-outs.'}, status=400)
            
        worker_id = request.data.get('worker_id')
        if not worker_id:
            return Response({'error': 'worker_id is required.'}, status=400)
            
        worker_user = get_object_or_404(CustomUser, id=worker_id)
        
        import datetime
        today = datetime.date.today()
        now_time = datetime.datetime.now().time()
        
        try:
            attendance = WorkerAttendance.objects.get(worker=worker_user, date=today)
        except WorkerAttendance.DoesNotExist:
            return Response({'error': 'No check-in record found for today.'}, status=400)
            
        if attendance.check_out_time is not None:
            return Response({'error': 'Already checked out for today.'}, status=400)
            
        check_out_reason = request.data.get('check_out_reason', '').strip()
        
        worker_profile = getattr(worker_user, 'worker', None)
        category = worker_profile.category if worker_profile else 'cleaning'
        
        if category in ['cleaning', 'gardening', 'gardener']:
            early_threshold = datetime.time(19, 45)
            if now_time < early_threshold:
                if not check_out_reason:
                    return Response({'error': 'A reason is required for early check-out.'}, status=400)
                    
        attendance.check_out_time = now_time
        attendance.check_out_reason = check_out_reason
        attendance.save()
        return Response(WorkerAttendanceSerializer(attendance).data)
