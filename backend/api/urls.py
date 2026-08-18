from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    RegisterView, CustomAuthToken, AdminUserApprovalView, NoticeViewSet,
    MaintenanceRequestViewSet, VisitorLogViewSet, AmenityBookingViewSet,
    AIChatView, AIGenerateNoticeView, AIClassifyRequestView,
    AIOptimizeOperationsView, UpdateShiftView,
    MaintenanceBillViewSet, EventViewSet, NotificationViewSet, VehicleViewSet,
    RFIDScanLogViewSet, PollViewSet, ShiftHandoverLogViewSet, WorkerLeaveViewSet,
    WorkerListView, UpdateProfileView, GuardLeaveViewSet, GuardAttendanceViewSet, WorkerAttendanceViewSet
)

router = DefaultRouter()
router.register(r'notices', NoticeViewSet, basename='notice')
router.register(r'maintenance', MaintenanceRequestViewSet, basename='maintenance')
router.register(r'visitors', VisitorLogViewSet, basename='visitor')
router.register(r'bookings', AmenityBookingViewSet, basename='booking')
router.register(r'bills', MaintenanceBillViewSet, basename='bill')
router.register(r'events', EventViewSet, basename='event')
router.register(r'notifications', NotificationViewSet, basename='notification')
router.register(r'vehicles', VehicleViewSet, basename='vehicle')
router.register(r'rfid-scan', RFIDScanLogViewSet, basename='rfid-scan')
router.register(r'polls', PollViewSet, basename='poll')
router.register(r'handover-logs', ShiftHandoverLogViewSet, basename='handover-logs')
router.register(r'worker-leaves', WorkerLeaveViewSet, basename='worker-leaves')
router.register(r'guard-leaves', GuardLeaveViewSet, basename='guard-leaves')
router.register(r'guard-attendance', GuardAttendanceViewSet, basename='guard-attendance')
router.register(r'worker-attendance', WorkerAttendanceViewSet, basename='worker-attendance')

urlpatterns = [
    # Auth endpoints
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', CustomAuthToken.as_view(), name='login'),
    path('auth/update-shift/', UpdateShiftView.as_view(), name='update_shift'),
    path('auth/workers/', WorkerListView.as_view(), name='worker_list'),
    path('auth/update-profile/', UpdateProfileView.as_view(), name='update_profile'),
    
    # Admin approval endpoints
    path('admin/approvals/', AdminUserApprovalView.as_view(), name='pending_approvals'),
    path('admin/approvals/<str:pk>/', AdminUserApprovalView.as_view(), name='approve_user'),
    
    # AI endpoints
    path('ai/chat/', AIChatView.as_view(), name='ai_chat'),
    path('ai/generate-notice/', AIGenerateNoticeView.as_view(), name='ai_generate_notice'),
    path('ai/classify-request/', AIClassifyRequestView.as_view(), name='ai_classify_request'),
    path('ai/optimize-operations/', AIOptimizeOperationsView.as_view(), name='ai_optimize_operations'),
    
    # Include Router viewsets
    path('', include(router.urls)),
]
