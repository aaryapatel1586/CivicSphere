import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { 
  adminAPI, noticeAPI, maintenanceAPI, visitorAPI, aiAPI, bookingAPI, billingAPI, vehicleAPI, pollAPI, workerAPI, guardLeaveAPI, guardAttendanceAPI, workerAttendanceAPI
} from '../services/api';
import { 
  Building2, Users, FileText, Wrench, ShieldAlert, LogOut, 
  Sun, Moon, Check, X, Sparkles, Send, ShieldCheck, ClipboardList, 
  Activity, Clock, Search, AlertTriangle, Play, CreditCard, Car, BarChart2, Camera, Calendar, CheckCircle, UserCheck
} from 'lucide-react';

export default function AdminPanel() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { showToast } = useNotification();

  const [activeTab, setActiveTab] = useState('overview');
  
  // Data States
  const [pendingUsers, setPendingUsers] = useState([]);
  const [approvedUsers, setApprovedUsers] = useState([]);
  const [notices, setNotices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [workerLeaves, setWorkerLeaves] = useState([]);
  const [rejectingLeaveId, setRejectingLeaveId] = useState(null);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [tasksToReassign, setTasksToReassign] = useState([]);
  const [substituteSuggestions, setSubstituteSuggestions] = useState([]);
  const [approvingLeaveWorker, setApprovingLeaveWorker] = useState(null);
  const [approvingWorkerLeave, setApprovingWorkerLeave] = useState(null);
  const [suggestedWorkerSubstitutes, setSuggestedWorkerSubstitutes] = useState([]);
  const [selectedSubstituteWorkerId, setSelectedSubstituteWorkerId] = useState('');

  // Guard Leaves States
  const [guardLeaves, setGuardLeaves] = useState([]);
  const [leavesSubTab, setLeavesSubTab] = useState('worker');
  const [rejectingGuardLeaveId, setRejectingGuardLeaveId] = useState(null);
  const [approvingGuardLeave, setApprovingGuardLeave] = useState(null);
  const [suggestedSubstitutes, setSuggestedSubstitutes] = useState([]);
  const [selectedSubstituteId, setSelectedSubstituteId] = useState('');

  // Guard Attendance States
  const [selectedGuardForAttendance, setSelectedGuardForAttendance] = useState(null);
  const [guardAttendanceList, setGuardAttendanceList] = useState([]);
  const [isLoadingAttendance, setIsLoadingAttendance] = useState(false);

  // Worker Attendance States
  const [attendanceSubTab, setAttendanceSubTab] = useState('guards');
  const [selectedWorkerForAttendance, setSelectedWorkerForAttendance] = useState(null);
  const [workerAttendanceList, setWorkerAttendanceList] = useState([]);
  const [isLoadingWorkerAttendance, setIsLoadingWorkerAttendance] = useState(false);

  const guardRejectionReasons = [
    "Shortage of security personnel on this shift.",
    "High visitor traffic expected on this date.",
    "Another guard on the same shift is already on leave.",
    "Emergency protocols active on this date."
  ];
  const rejectionReasons = [
    "High volume of pending complaints",
    "Insufficient advance notice",
    "Shortage of backup staff in category",
    "Critical pending emergency task assigned",
    "Exceeded monthly emergency leave allowance"
  ];
  const [analyticsMonth, setAnalyticsMonth] = useState("2026-07");
  const [bills, setBills] = useState([]);
  const [isAuditing, setIsAuditing] = useState(false);
  const [maintenanceConfig, setMaintenanceConfig] = useState({ maintenance_price: 150.00, next_month_price: 150.00, effective_month: '2026-09' });
  const [newNextMonthPrice, setNewNextMonthPrice] = useState('');
  const [effectiveMonth, setEffectiveMonth] = useState('2026-09');
  const [isUpdatingConfig, setIsUpdatingConfig] = useState(false);

  // Form States
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticePriority, setNoticePriority] = useState('normal');
  
  // AI Form States
  const [aiKeywords, setAiKeywords] = useState('');
  const [aiTone, setAiTone] = useState('professional');
  const [aiTitle, setAiTitle] = useState('');
  const [isGeneratingNotice, setIsGeneratingNotice] = useState(false);

  // Search Filter States
  const [visitorFilter, setVisitorFilter] = useState('');
  const [ticketFilter, setTicketFilter] = useState('');
  const [showResidentModal, setShowResidentModal] = useState(false);
  const [showVisitorModal, setShowVisitorModal] = useState(false);

  // Loading States
  const [loading, setLoading] = useState(true);

  // AI Operations Optimizer States
  const [runningOptimizer, setRunningOptimizer] = useState(false);
  const [optimizerOutput, setOptimizerOutput] = useState(null);

  const handleRunOptimizer = async () => {
    setRunningOptimizer(true);
    try {
      const res = await aiAPI.optimizeOperations();
      setOptimizerOutput(res.data);
    } catch (err) {
      showToast("Failed to run AI Optimizer.", "error");
    }
    setRunningOptimizer(false);
  };

  useEffect(() => {
    if (activeTab === 'analytics' && !optimizerOutput) {
      handleRunOptimizer();
    }
  }, [activeTab]);

  // Fetch initial data
  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Approvals
      const approvalsRes = await adminAPI.getApprovals();
      setPendingUsers(approvalsRes.data.pending);
      setApprovedUsers(approvalsRes.data.approved);

      // 2. Notices
      const noticesRes = await noticeAPI.getAll();
      setNotices(noticesRes.data);

      // 3. Maintenance Tickets
      const ticketsRes = await maintenanceAPI.getAll();
      setTickets(ticketsRes.data);

      // 4. Visitors
      const visitorsRes = await visitorAPI.getAll();
      setVisitors(visitorsRes.data);

      // 5. Bookings
      const bookingsRes = await bookingAPI.getAll();
      setBookings(bookingsRes.data);

      // 6. Bills
      const billsRes = await billingAPI.getAll();
      setBills(billsRes.data);

      try {
        const configRes = await billingAPI.getConfig();
        setMaintenanceConfig(configRes.data);
        setNewNextMonthPrice(configRes.data.next_month_price.toString());
        if (configRes.data.effective_month) {
          setEffectiveMonth(configRes.data.effective_month);
        }
      } catch (configError) {
        console.error("Error fetching maintenance config:", configError);
      }

      // 6.5 Worker Leaves
      const leavesRes = await workerAPI.getLeaves();
      setWorkerLeaves(Array.isArray(leavesRes.data) ? leavesRes.data : []);

      // 6.6 Guard Leaves
      const guardLeavesRes = await guardLeaveAPI.getAll();
      setGuardLeaves(Array.isArray(guardLeavesRes.data) ? guardLeavesRes.data : []);

      // 7. Pending Vehicles
      loadPendingVehicles();

      // 8. Community Polls
      loadPolls();

    } catch (error) {
      console.error("Error loading admin data:", error);
    }
    setLoading(false);
  };

  const fetchGuardAttendance = async (guardId) => {
    setIsLoadingAttendance(true);
    try {
      const res = await guardAttendanceAPI.getHistory(guardId);
      setGuardAttendanceList(res.data);
    } catch (err) {
      console.error("Error fetching guard attendance history for admin:", err);
    }
    setIsLoadingAttendance(false);
  };

  const fetchWorkerAttendance = async (workerId) => {
    setIsLoadingWorkerAttendance(true);
    try {
      const res = await workerAttendanceAPI.getHistory(workerId);
      setWorkerAttendanceList(res.data);
    } catch (err) {
      console.error("Error fetching worker attendance history for admin:", err);
    }
    setIsLoadingWorkerAttendance(false);
  };

  const [showAuditReportModal, setShowAuditReportModal] = useState(false);
  const [auditReportResults, setAuditReportResults] = useState([]);

  // Interactive Audit Hub states
  const [showAuditHubModal, setShowAuditHubModal] = useState(false);
  const [auditPendingBills, setAuditPendingBills] = useState([]);
  const [isAuditingSingle, setIsAuditingSingle] = useState(null);

  // Technician assignment modal states
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [activeAssignTicket, setActiveAssignTicket] = useState(null);
  const [selectedTechnician, setSelectedTechnician] = useState('');
  const [categoryWorkers, setCategoryWorkers] = useState([]);
  const [loadingWorkers, setLoadingWorkers] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');

  const [pendingVehicles, setPendingVehicles] = useState([]);
  const [suggestedSlotsMap, setSuggestedSlotsMap] = useState({});
  const [selectedSlotOverride, setSelectedSlotOverride] = useState({});

  const [rejectingVehicle, setRejectingVehicle] = useState(null);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [selectedRejectionReason, setSelectedRejectionReason] = useState('');

  const PREDEFINED_REJECTION_REASONS = [
    "No available parking slots in the resident's block.",
    "Invalid or expired license plate number format.",
    "Duplicate vehicle registration request for this unit.",
    "Pending maintenance dues restrict new vehicle registrations.",
    "Vehicle type mismatch for the allocated parking bay size."
  ];

  const isResidentJoinedToday = (dateString) => {
    if (!dateString) return false;
    const joinedDate = new Date(dateString);
    const today = new Date();
    return joinedDate.toDateString() === today.toDateString();
  };

  const getAvailableRejectionReasons = (vehicle) => {
    if (!vehicle) return PREDEFINED_REJECTION_REASONS;
    const joinedToday = isResidentJoinedToday(vehicle.resident_date_joined);
    if (joinedToday) {
      return PREDEFINED_REJECTION_REASONS.filter(
        reason => reason !== "Pending maintenance dues restrict new vehicle registrations."
      );
    }
    return PREDEFINED_REJECTION_REASONS;
  };

  // Polls States
  const [polls, setPolls] = useState([]);
  const [newPollQuestion, setNewPollQuestion] = useState('');
  const [newPollDescription, setNewPollDescription] = useState('');
  const [newPollOptions, setNewPollOptions] = useState(['Yes', 'No']);
  const [newOptionInput, setNewOptionInput] = useState('');

  const loadPolls = async () => {
    try {
      const res = await pollAPI.getAll();
      setPolls(res.data);
    } catch (err) {
      console.error("Failed to load polls", err);
    }
  };

  const handleCreatePoll = async (e) => {
    e.preventDefault();
    if (!newPollQuestion.trim()) {
      showToast("Poll question is required.", "error");
      return;
    }
    const cleanOptions = newPollOptions.map(opt => opt.trim()).filter(Boolean);
    if (cleanOptions.length < 2) {
      showToast("At least 2 non-empty options are required.", "error");
      return;
    }
    try {
      await pollAPI.create({
        question: newPollQuestion,
        description: newPollDescription,
        options: cleanOptions
      });
      showToast("Community poll launched successfully!", "success");
      setNewPollQuestion('');
      setNewPollDescription('');
      setNewPollOptions(['Yes', 'No']);
      loadPolls();
    } catch (err) {
      showToast("Failed to create community poll.", "error");
    }
  };

  const handleTogglePollActive = async (id) => {
    try {
      const res = await pollAPI.toggleActive(id);
      showToast(res.data.is_active ? "Poll is now active!" : "Poll has been closed.", "success");
      loadPolls();
    } catch (err) {
      showToast("Failed to update poll state.", "error");
    }
  };

  const loadPendingVehicles = async () => {
    try {
      const res = await vehicleAPI.getAll();
      const pendingList = res.data.filter(v => v.status === 'pending');
      setPendingVehicles(pendingList);
      
      const suggestions = {};
      for (const v of pendingList) {
        try {
          const sugRes = await vehicleAPI.suggestSlot(v.resident);
          suggestions[v.id] = sugRes.data;
        } catch (err) {
          console.error("Error fetching slot suggestion for vehicle " + v.id, err);
        }
      }
      setSuggestedSlotsMap(suggestions);
    } catch (err) {
      console.error("Failed to load pending vehicles", err);
    }
  };

  const handleApproveVehicle = async (id, parkingSlot) => {
    if (!parkingSlot) {
      return;
    }
    try {
      await vehicleAPI.approve(id, parkingSlot);
      loadPendingVehicles();
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectVehicle = async (id, reason) => {
    try {
      await vehicleAPI.reject(id, reason || "Rejected by administrator");
      loadPendingVehicles();
      fetchData();
      setIsRejectModalOpen(false);
      setRejectingVehicle(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenAssignModal = async (ticket) => {
    setActiveAssignTicket(ticket);
    setSelectedTechnician('');
    setSelectedWorkerId('');
    setIsAssignModalOpen(true);
    setLoadingWorkers(true);
    try {
      const categoryMap = {
        electrical: 'electrician',
        plumbing: 'plumber',
        cleanup: 'cleaning',
        security: 'cleaning',
        others: 'cleaning',
        gardening: 'gardener',
        carpentry: 'carpenter'
      };
      let cat = ticket.category?.toLowerCase() || 'cleanup';
      if (cat.includes('elect')) cat = 'electrician';
      else if (cat.includes('plumb')) cat = 'plumber';
      else if (cat.includes('clean') || cat.includes('janit')) cat = 'cleaning';
      else if (cat.includes('garden')) cat = 'gardener';
      else if (cat.includes('carpent')) cat = 'carpenter';
      else cat = categoryMap[cat] || 'cleaning';

      const res = await workerAPI.getWorkers(cat);
      setCategoryWorkers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error loading category workers:", err);
      showToast("Failed to fetch workers list.", "error");
    }
    setLoadingWorkers(false);
  };

  const handleOpenAuditHub = async () => {
    setIsAuditing(true);
    try {
      const res = await billingAPI.getAuditPending();
      setAuditPendingBills(res.data);
      setShowAuditHubModal(true);
    } catch (err) {
      showToast("Failed to fetch pending overdue bills.", "error");
    }
    setIsAuditing(false);
  };

  const handleTriggerSingleAudit = async (billId) => {
    setIsAuditingSingle(billId);
    try {
      const res = await billingAPI.auditSingle(billId);
      
      const updatedPending = await billingAPI.getAuditPending();
      setAuditPendingBills(updatedPending.data);
      fetchData();
    } catch (err) {
      showToast("Single audit processing failed.", "error");
    }
    setIsAuditingSingle(null);
  };

  const handleTriggerAllAudit = async () => {
    setIsAuditing(true);
    try {
      const res = await billingAPI.audit();
      setAuditReportResults(res.data.audited_flats || []);
      setShowAuditHubModal(false);
      setShowAuditReportModal(true);
      fetchData();
    } catch (err) {
      showToast("Bulk audit processing failed.", "error");
    }
    setIsAuditing(false);
  };

  const handleUpdateMaintenanceConfig = async (e) => {
    e.preventDefault();
    if (!newNextMonthPrice || isNaN(parseFloat(newNextMonthPrice)) || parseFloat(newNextMonthPrice) <= 0) {
      showToast("Please enter a valid maintenance price amount.", "warning");
      return;
    }
    if (!effectiveMonth) {
      showToast("Please select an effective month.", "warning");
      return;
    }
    setIsUpdatingConfig(true);
    try {
      const res = await billingAPI.updateConfig({
        next_month_price: parseFloat(newNextMonthPrice),
        effective_month: effectiveMonth
      });
      setMaintenanceConfig(res.data);
      showToast("Maintenance price for next month updated successfully. Notice posted and pinned.", "success");
      fetchData();
    } catch (err) {
      console.error(err);
      showToast("Failed to update maintenance price settings.", "error");
    }
    setIsUpdatingConfig(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle User Approvals
  const handleApproval = async (id, action) => {
    try {
      if (action === 'approve') {
        await adminAPI.approve(id);
      } else {
        await adminAPI.reject(id);
      }
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Booking Approvals/Rejections
  const handleBookingAction = async (id, action) => {
    try {
      if (action === 'approve') {
        await bookingAPI.approve(id);
      } else {
        const reason = prompt("Enter Rejection Reason:");
        if (reason === null) return; // cancelled prompt
        if (!reason.trim()) {
          return;
        }
        await bookingAPI.reject(id, reason.trim());
      }
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleLeaveAction = async (id, action, reason = null) => {
    try {
      if (action === 'approve') {
        const res = await workerAPI.getLeaveSubstitutes(id);
        const leaveReq = workerLeaves.find(l => l.id === id);
        setApprovingWorkerLeave(leaveReq);
        setSuggestedWorkerSubstitutes(res.data.substitutes || []);
        setSelectedSubstituteWorkerId(res.data.substitutes?.[0]?.id || '');
      } else {
        await workerAPI.rejectLeave(id, reason);
        // Toast removed per user request
        setRejectingLeaveId(null);
        fetchData();
      }
    } catch (err) {
      console.error("Error managing leave:", err);
      showToast("Failed to process leave action.", "error");
    }
  };

  const handleConfirmWorkerApproval = async () => {
    if (!approvingWorkerLeave || !selectedSubstituteWorkerId) return;
    try {
      await workerAPI.approveLeave(approvingWorkerLeave.id, selectedSubstituteWorkerId);
      // Toast removed per user request
      setApprovingWorkerLeave(null);
      setSelectedSubstituteWorkerId('');
      fetchData();
    } catch (err) {
      console.error("Error approving worker leave:", err);
      showToast("Failed to approve worker leave.", "error");
    }
  };

  const handleGuardLeaveAction = async (id, action, reason = null) => {
    try {
      if (action === 'approve') {
        const res = await guardLeaveAPI.getSubstitutes(id);
        const leaveReq = guardLeaves.find(l => l.id === id);
        setApprovingGuardLeave(leaveReq);
        setSuggestedSubstitutes(res.data.substitutes || []);
        setSelectedSubstituteId(res.data.substitutes?.[0]?.id || '');
      } else {
        await guardLeaveAPI.reject(id, reason);
        // Toast removed per user request
        setRejectingGuardLeaveId(null);
        fetchData();
      }
    } catch (err) {
      console.error("Error managing guard leave:", err);
      showToast("Failed to process guard leave.", "error");
    }
  };

  const handleConfirmGuardApproval = async () => {
    if (!approvingGuardLeave || !selectedSubstituteId) return;
    try {
      await guardLeaveAPI.approve(approvingGuardLeave.id, selectedSubstituteId);
      // Toast removed per user request
      setApprovingGuardLeave(null);
      setSelectedSubstituteId('');
      fetchData();
    } catch (err) {
      console.error("Error approving guard leave:", err);
      showToast("Failed to approve guard leave.", "error");
    }
  };

  // Handle Notice Creation
  const handleCreateNotice = async (e) => {
    e.preventDefault();

    try {
      await noticeAPI.create({ 
        title: noticeTitle, 
        content: noticeContent, 
        priority: noticePriority 
      });
      setNoticeTitle('');
      setNoticeContent('');
      setNoticePriority('normal');
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // Handle AI Notice Generation
  const handleAIGenerateNotice = async () => {
    if (!aiKeywords) {
      return;
    }
    setIsGeneratingNotice(true);
    try {
      const titleArg = aiTitle || 'Notice Announcement';
      const res = await aiAPI.generateNotice(titleArg, aiKeywords, aiTone);
      setNoticeTitle(res.data.notice_title);
      setNoticeContent(res.data.notice_content);
      setAiKeywords('');
      setAiTitle('');
    } catch (err) {
      console.error(err);
    }
    setIsGeneratingNotice(false);
  };

  // Handle Ticket Updates (e.g. Assigning staff or closing ticket)
  const handleUpdateTicket = async (id, patchData) => {
    try {
      await maintenanceAPI.update(id, patchData);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleNoticeDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this notice?")) return;
    try {
      await noticeAPI.delete(id);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="dashboard-grid">
      {/* Sidebar */}
      <aside style={{ 
        backgroundColor: 'var(--bg-secondary)', 
        borderRight: '1px solid var(--border-color)',
        padding: '30px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100vh',
        position: 'sticky',
        top: 0
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ 
              background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))', 
              padding: 8, 
              borderRadius: 10,
              color: 'white',
              display: 'flex',
              alignItems: 'center'
            }}>
              <Building2 size={24} />
            </div>
            <span style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
              CivicSphere
            </span>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', maxHeight: 'calc(100vh - 200px)', paddingRight: 4 }}>
            {[
              { id: 'overview', label: 'Overview', icon: <Activity size={18} /> },
              { id: 'approvals', label: 'Approvals', icon: <Users size={18} />, badge: pendingUsers.length },
              { id: 'notices', label: 'Notices Board', icon: <FileText size={18} /> },
              { id: 'billing', label: 'Maintenance Billing', icon: <CreditCard size={18} />, badge: bills.filter(b => b.status === 'overdue').length },
              { id: 'events_insights', label: 'AI Event Insights', icon: <Sparkles size={18} /> },
              { id: 'maintenance', label: 'Maintenance Requests', icon: <Wrench size={18} />, badge: tickets.filter(t => t.status === 'pending').length },
              { id: 'bookings', label: 'Amenity Bookings', icon: <ClipboardList size={18} />, badge: bookings.filter(b => b.status === 'pending').length },
              { id: 'visitors', label: 'Visitor Logs', icon: <ShieldCheck size={18} /> },
              { id: 'leaves', label: 'Leave Approvals', icon: <Calendar size={18} />, badge: workerLeaves.filter(l => l.status === 'pending').length + guardLeaves.filter(l => l.status === 'pending').length },
              { id: 'polls', label: 'Community Polls', icon: <BarChart2 size={18} /> },
              { id: 'attendance', label: 'Staff Attendance', icon: <UserCheck size={18} /> },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  background: activeTab === tab.id ? 'var(--primary-glow)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  textAlign: 'left',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {tab.icon}
                  <span>{tab.label}</span>
                </div>
                {tab.badge > 0 && (
                  <span className="badge badge-danger" style={{ padding: '2px 6px', fontSize: '0.65rem' }}>{tab.badge}</span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <button 
          onClick={logout}
          className="btn btn-secondary"
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12 }}
        >
          <LogOut size={18} />
          <span>Log Out</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflowY: 'auto' }}>
        {/* Top Header */}
        <header className="glass-panel" style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '16px 40px',
          borderRadius: 0,
          borderWidth: '0 0 1px 0',
          position: 'sticky',
          top: 0,
          zIndex: 40
        }}>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Admin Command Center</h1>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Welcome back, {user?.username}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button               onClick={toggleTheme} 
              className="btn btn-secondary" 
              style={{ padding: 8, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {isDark ? <Sun size={18} style={{ color: 'var(--secondary)' }} /> : <Moon size={18} style={{ color: 'var(--primary)' }} />}
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))', display: 'flex', alignItems: 'center', justify: 'center', color: 'white', fontWeight: 800 }}>
                <span style={{ margin: 'auto' }}>A</span>
              </div>
              <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>Management</span>
            </div>
          </div>
        </header>

        <main className="main-content" style={{ flex: 1 }}>
          {loading ? (
            <div style={{ height: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Loading Dashboard Data...</span>
            </div>
          ) : (
            <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
              
              {/* Tab 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
                    {[
                      { id: 'residents', label: 'Total Residents', value: approvedUsers.filter(u => u.role === 'resident').length, icon: <Users size={20} />, col: 'var(--primary)', bg: 'var(--primary-glow)', tooltip: 'Click to view registered residents list' },
                      { id: 'approvals', label: 'Pending Approvals', value: pendingUsers.length, icon: <Clock size={20} />, col: 'var(--warning)', bg: 'var(--warning-bg)', tooltip: 'Click to go to approvals page' },
                      { id: 'tickets', label: 'Active Complaints', value: tickets.filter(t => t.status !== 'resolved').length, icon: <Wrench size={20} />, col: 'var(--danger)', bg: 'var(--danger-bg)', tooltip: 'Click to go to maintenance complaints page' },
                      { id: 'visitors', label: 'Guests Inside Today', value: visitors.filter(v => v.status === 'inside').length, icon: <ShieldCheck size={20} />, col: 'var(--success)', bg: 'var(--success-bg)', tooltip: 'Click to view guests currently inside' },
                    ].map((stat, idx) => (
                      <div 
                        key={idx} 
                        onClick={() => {
                          if (stat.id === 'residents') {
                            setShowResidentModal(true);
                          } else if (stat.id === 'approvals') {
                            setActiveTab('approvals');
                          } else if (stat.id === 'tickets') {
                            setActiveTab('maintenance');
                          } else if (stat.id === 'visitors') {
                            setShowVisitorModal(true);
                          }
                        }}
                        className="glass-panel" 
                        style={{ 
                          padding: 24, 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: 16,
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        title={stat.tooltip}
                      >
                        <div style={{ padding: 12, borderRadius: 12, backgroundColor: stat.bg, color: stat.col, display: 'flex' }}>{stat.icon}</div>
                        <div>
                          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{stat.label}</span>
                          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: 4 }}>{stat.value}</h2>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 24 }}>
                    {/* Recent Maintenance Requests */}
                    <div className="glass-panel" style={{ padding: 24 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Recent Maintenance Requests</h3>
                        <button onClick={() => setActiveTab('maintenance')} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>View All</button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {tickets.slice(0, 4).map(ticket => (
                          <div key={ticket.id} style={{ display: 'flex', justify: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-tertiary)' }}>
                            <div>
                              <h4 style={{ fontSize: '0.9rem', fontWeight: 700 }}>{ticket.title}</h4>
                              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Unit: {ticket.resident_flat} | Category: {ticket.category}</p>
                            </div>
                            <span className={`badge badge-${ticket.priority === 'urgent' || ticket.priority === 'high' ? 'danger' : 'warning'}`}>{ticket.priority}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Pending Approvals Widget */}
                    <div className="glass-panel" style={{ padding: 24 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Pending Approvals ({pendingUsers.length})</h3>
                        <button onClick={() => setActiveTab('approvals')} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>Review Tab</button>
                      </div>
                      {pendingUsers.length === 0 ? (
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', padding: 20 }}>No pending accounts to review.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {pendingUsers.slice(0, 3).map(pUser => (
                            <div key={pUser.id} style={{ display: 'flex', justify: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-tertiary)' }}>
                              <div>
                                <h4 style={{ fontSize: '0.9rem', fontWeight: 700 }}>{pUser.username}</h4>
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Role: {pUser.role} | Unit: {pUser.flat_number || 'N/A'}</p>
                              </div>
                              <div style={{ display: 'flex', gap: 8 }}>
                                <button onClick={() => handleApproval(pUser.id, 'approve')} style={{ padding: 4, background: 'var(--success-bg)', color: 'var(--success)', border: 'none', borderRadius: 4, cursor: 'pointer' }}><Check size={16} /></button>
                                <button onClick={() => handleApproval(pUser.id, 'reject')} style={{ padding: 4, background: 'var(--danger-bg)', color: 'var(--danger)', border: 'none', borderRadius: 4, cursor: 'pointer' }}><X size={16} /></button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Tab 2.5: MAINTENANCE BILLING */}
              {activeTab === 'billing' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }} className="animate-slide-up">
                  {/* Stats Summary cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
                    <div className="glass-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>TOTAL COLLECTED</span>
                      <h3 style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--success)' }}>
                        ${bills.filter(b => b.status === 'paid').reduce((acc, curr) => acc + parseFloat(curr.amount) + parseFloat(curr.penalty_amount), 0).toFixed(2)}
                      </h3>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Deposited in society utility reserves</span>
                    </div>

                    <div className="glass-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>OUTSTANDING COLLECTIONS</span>
                      <h3 style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--warning)' }}>
                        ${bills.filter(b => b.status === 'unpaid').reduce((acc, curr) => acc + parseFloat(curr.amount), 0).toFixed(2)}
                      </h3>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Awaiting resident action</span>
                    </div>

                    <div className="glass-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>OVERDUE COMPLIANCE DUES</span>
                      <h3 style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--danger)' }}>
                        ${bills.filter(b => b.status === 'overdue').reduce((acc, curr) => acc + parseFloat(curr.amount) + parseFloat(curr.penalty_amount), 0).toFixed(2)}
                      </h3>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Overdue maintenance + active late fees</span>
                    </div>
                  </div>

                  {/* Maintenance Price Settings Card */}
                  <div className="glass-panel" style={{ padding: 24 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 8 }}>Maintenance Price Settings</h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
                      Configure the standard maintenance price applied to residents. Modifying the next month's price automatically notifies all residents and pins a high-priority notice to their dashboard.
                    </p>
                    <form onSubmit={handleUpdateMaintenanceConfig} style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 150 }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>CURRENT PRICE</span>
                        <div style={{ fontSize: '1.1rem', fontWeight: 700, padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                          ${parseFloat(maintenanceConfig.maintenance_price).toFixed(2)}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 150 }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)' }}>ACTIVE FROM</span>
                        <div style={{ fontSize: '1.1rem', fontWeight: 700, padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                          {maintenanceConfig.effective_month || 'N/A'}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 200px' }}>
                        <label className="form-label" style={{ margin: 0 }}>NEXT MONTH PRICE ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          className="form-control"
                          value={newNextMonthPrice}
                          onChange={(e) => setNewNextMonthPrice(e.target.value)}
                          placeholder="e.g. 150.00"
                          style={{ height: 42, backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 200px' }}>
                        <label className="form-label" style={{ margin: 0 }}>EFFECTIVE MONTH</label>
                        <input
                          type="month"
                          className="form-control"
                          value={effectiveMonth}
                          onChange={(e) => setEffectiveMonth(e.target.value)}
                          style={{ height: 42, backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', padding: '0 12px' }}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isUpdatingConfig}
                        className="btn btn-primary animate-hover"
                        style={{
                          height: 42,
                          background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))',
                          fontWeight: 700,
                          padding: '0 24px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          color: '#fff',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        {isUpdatingConfig ? "Updating..." : "Update Maintenance"}
                      </button>
                    </form>
                  </div>

                  {/* Actions Header & Table */}
                  <div className="glass-panel" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Maintenance Billing Ledger</h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          Monitor billing statuses, collect payments, and audit compliance late fees across all flats.
                        </p>
                      </div>

                      <button
                        onClick={handleOpenAuditHub}
                        disabled={isAuditing}
                        className="btn btn-primary animate-hover"
                        style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: 8, 
                          background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))',
                          fontSize: '0.85rem',
                          height: 40
                        }}
                      >
                        <Sparkles size={16} className={isAuditing ? "animate-spin" : ""} />
                        {isAuditing ? "Auditing Dues..." : "Trigger AI Penalty Audits"}
                      </button>
                    </div>

                    {bills.length === 0 ? (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', padding: 20 }}>No billing logs loaded.</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                              <th style={{ padding: 12 }}>Flat</th>
                              <th style={{ padding: 12 }}>Owner</th>
                              <th style={{ padding: 12 }}>Billing Month</th>
                              <th style={{ padding: 12 }}>Base Fee</th>
                              <th style={{ padding: 12 }}>Penalties</th>
                              <th style={{ padding: 12 }}>Due Date</th>
                              <th style={{ padding: 12 }}>Status</th>
                              <th style={{ padding: 12 }}>AI Explanation Reason</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bills.map(bill => (
                              <tr key={bill.id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                                <td style={{ padding: 12, fontWeight: 800 }}>Flat {bill.resident_flat}</td>
                                <td style={{ padding: 12 }}>{bill.resident_name}</td>
                                <td style={{ padding: 12, fontWeight: 700 }}>{bill.billing_month}</td>
                                <td style={{ padding: 12 }}>${parseFloat(bill.amount).toFixed(2)}</td>
                                <td style={{ padding: 12, color: parseFloat(bill.penalty_amount) > 0 ? '#f59e0b' : 'inherit' }}>
                                  {parseFloat(bill.penalty_amount) > 0 ? `$${parseFloat(bill.penalty_amount).toFixed(2)}` : '-'}
                                </td>
                                <td style={{ padding: 12 }}>{new Date(bill.due_date).toLocaleDateString()}</td>
                                <td style={{ padding: 12 }}>
                                  <span className={`badge badge-${bill.status === 'paid' ? 'success' : (bill.status === 'overdue' ? 'danger' : 'warning')}`}>
                                    {bill.status.toUpperCase()}
                                  </span>
                                </td>
                                <td style={{ padding: 12, fontSize: '0.75rem', color: 'var(--text-secondary)', maxWidth: 280, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                                  {bill.penalty_reason || '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: APPROVALS */}
              {activeTab === 'approvals' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
                  
                  {/* Part 1: User Registrations */}
                  <div className="glass-panel" style={{ padding: 30 }}>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
                      <ShieldCheck size={24} style={{ color: 'var(--primary)' }} />
                      Resident & Guard Account Approvals
                    </h2>
                    
                    {pendingUsers.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '30px 0' }}>
                        <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>All user account registrations are cleared!</p>
                      </div>
                    ) : (
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                            <th style={{ padding: 12 }}>Username</th>
                            <th style={{ padding: 12 }}>Email</th>
                            <th style={{ padding: 12 }}>Phone</th>
                            <th style={{ padding: 12 }}>Role</th>
                            <th style={{ padding: 12 }}>Unit/Flat</th>
                            <th style={{ padding: 12 }}>Requested On</th>
                            <th style={{ padding: 12, textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pendingUsers.map(pUser => {
                            const requestDate = pUser.date_joined ? new Date(pUser.date_joined).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
                            return (
                              <tr key={pUser.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: 12, fontWeight: 700 }}>{pUser.username}</td>
                                <td style={{ padding: 12 }}>{pUser.email}</td>
                                <td style={{ padding: 12 }}>{pUser.phone_number || 'N/A'}</td>
                                <td style={{ padding: 12 }}><span className="badge badge-primary">{pUser.role}</span></td>
                                <td style={{ padding: 12, fontWeight: 600 }}>{pUser.flat_number || 'N/A'}</td>
                                <td style={{ padding: 12, color: 'var(--text-secondary)' }}>{requestDate}</td>
                                <td style={{ padding: 12, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                                <button 
                                  onClick={() => handleApproval(pUser.id, 'approve')} 
                                  className="btn" 
                                  style={{ padding: '6px 12px', background: 'var(--success)', color: 'white', fontSize: '0.8rem' }}
                                >
                                  Approve
                                </button>
                                <button 
                                  onClick={() => handleApproval(pUser.id, 'reject')} 
                                  className="btn" 
                                  style={{ padding: '6px 12px', background: 'var(--danger)', color: 'white', fontSize: '0.8rem' }}
                                >
                                  Reject
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Part 2: Vehicle Approvals */}
                  <div className="glass-panel" style={{ padding: 30 }}>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Car size={24} style={{ color: 'var(--primary)' }} />
                      Vehicle Registration & Parking Allocations
                    </h2>

                    {pendingVehicles.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '30px 0' }}>
                        <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>No pending vehicle registration requests.</p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {pendingVehicles.map(v => {
                          const suggestion = suggestedSlotsMap[v.id];
                          const selectedSlot = selectedSlotOverride[v.id] || (suggestion?.suggested_slot || '');

                          return (
                            <div 
                              key={v.id} 
                              style={{ 
                                border: '1px solid var(--border-color)', 
                                borderRadius: 'var(--radius-md)', 
                                padding: 20,
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 20,
                                backgroundColor: 'var(--bg-secondary)'
                              }}
                            >
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <span className="badge badge-primary" style={{ textTransform: 'capitalize' }}>
                                    {v.vehicle_type === 'ev' ? '⚡ EV' : v.vehicle_type === 'bike' ? '🏍️ Two-Wheeler' : '🚗 Car'}
                                  </span>
                                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                    Owner: <strong>{v.resident_name}</strong> (Flat {v.resident_flat})
                                  </span>
                                </div>
                                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>{v.brand_model}</h3>
                                
                                {/* License plate style */}
                                <div style={{ 
                                  border: '1px solid #4b5563', 
                                  backgroundColor: '#f3f4f6', 
                                  color: '#111827', 
                                  padding: '3px 8px', 
                                  borderRadius: 4, 
                                  fontWeight: 900, 
                                  fontFamily: 'monospace',
                                  fontSize: '0.85rem',
                                  letterSpacing: '0.03em',
                                  borderLeft: '4px solid var(--primary)',
                                  width: 'fit-content',
                                  marginTop: 4
                                }}>
                                  {v.license_plate}
                                </div>
                              </div>

                              {/* Parking slot suggestion container */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                                    Auto-Suggested Parking Slots (Block {suggestion?.block || 'A'}):
                                  </span>
                                  {suggestion?.available_slots && suggestion.available_slots.length > 0 ? (
                                    <div style={{ display: 'flex', gap: 8 }}>
                                      {suggestion.available_slots.map(slot => {
                                        const isSelected = selectedSlot === slot;
                                        return (
                                          <button
                                            key={slot}
                                            type="button"
                                            onClick={() => setSelectedSlotOverride(prev => ({ ...prev, [v.id]: slot }))}
                                            style={{
                                              padding: '6px 12px',
                                              borderRadius: 4,
                                              fontSize: '0.8rem',
                                              fontWeight: 700,
                                              border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                              background: isSelected ? 'var(--primary-glow)' : 'transparent',
                                              color: isSelected ? 'var(--primary)' : 'var(--text-secondary)',
                                              cursor: 'pointer',
                                              transition: 'all 0.2s'
                                            }}
                                          >
                                            {slot}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: '0.8rem', color: 'var(--danger)', fontWeight: 700 }}>
                                      ⚠️ No available slots remaining in Block {suggestion?.block || 'A'}!
                                    </span>
                                  )}
                                </div>

                                <div style={{ display: 'flex', gap: 10 }}>
                                  <button
                                    onClick={() => handleApproveVehicle(v.id, selectedSlot)}
                                    className="btn btn-primary"
                                    disabled={!selectedSlot}
                                    style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                                  >
                                    Assign & Approve
                                  </button>
                                  <button
                                    onClick={() => {
                                      setRejectingVehicle(v);
                                      const available = getAvailableRejectionReasons(v);
                                      setSelectedRejectionReason(available[0] || '');
                                      setIsRejectModalOpen(true);
                                    }}
                                    className="btn btn-danger"
                                    style={{ padding: '8px 16px', fontSize: '0.85rem', background: 'var(--danger)', color: 'white' }}
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: NOTICES */}
              {activeTab === 'notices' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 24 }}>
                  {/* Notice Creation Card */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{t('draft_announcement')}</h3>
                    
                    <form onSubmit={handleCreateNotice} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t('notice_title')}</label>
                        <input 
                          type="text" 
                          className="form-control"
                          required 
                          placeholder="e.g. Annual Painting Project"
                          value={noticeTitle}
                          onChange={(e) => setNoticeTitle(e.target.value)}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t('form_desc')}</label>
                        <textarea 
                          className="form-control"
                          required 
                          rows={6}
                          placeholder="Write the details here..."
                          value={noticeContent}
                          onChange={(e) => setNoticeContent(e.target.value)}
                        ></textarea>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Notice Priority</label>
                        <select 
                          className="form-control"
                          value={noticePriority}
                          onChange={(e) => setNoticePriority(e.target.value)}
                        >
                          <option value="normal">Normal Announcement</option>
                          <option value="high">High Priority (Pin to Top) 📌</option>
                        </select>
                      </div>

                      <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                        {t('btn_submit')}
                      </button>
                    </form>
                  </div>

                  {/* AI Notice Board Assistant */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18, border: '1px solid var(--primary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Sparkles style={{ color: 'var(--primary)' }} />
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{t('ai_drafter')}</h3>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {t('ai_drafter_desc')}
                    </p>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">{t('concept_subject')}</label>
                      <input 
                        type="text" 
                        className="form-control"
                        placeholder="e.g. Water shortage next Tuesday"
                        value={aiTitle}
                        onChange={(e) => setAiTitle(e.target.value)}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">{t('keywords_bullet')}</label>
                      <textarea 
                        className="form-control"
                        rows={3}
                        placeholder={t('ph_keywords')}
                        value={aiKeywords}
                        onChange={(e) => setAiKeywords(e.target.value)}
                      ></textarea>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">{t('tone_choice')}</label>
                      <select 
                        className="form-control"
                        value={aiTone}
                        onChange={(e) => setAiTone(e.target.value)}
                      >
                        <option value="professional">🏛️ Professional & Official</option>
                        <option value="urgent">🚨 Urgent Notification</option>
                        <option value="polite">✨ Polite Request</option>
                      </select>
                    </div>

                    <button 
                      type="button" 
                      onClick={handleAIGenerateNotice}
                      className="btn btn-primary"
                      disabled={isGeneratingNotice}
                      style={{ alignSelf: 'flex-start', background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))' }}
                    >
                      <Sparkles size={16} />
                      {isGeneratingNotice ? t('btn_generating') : t('btn_submit')}
                    </button>
                  </div>

                  {/* Notices list bottom row */}
                  <div className="glass-panel" style={{ gridColumn: 'span 2', padding: 24 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 16 }}>{t('posted_notices')}</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                      {[...notices]
                        .sort((a, b) => (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0))
                        .map(notice => {
                          const isHigh = notice.priority === 'high';
                          return (
                            <div key={notice.id} style={{ 
                              border: isHigh ? '2px solid var(--danger)' : '1px solid var(--border-color)', 
                              borderRadius: 'var(--radius-md)', 
                              padding: 20, 
                              position: 'relative', 
                              display: 'flex', 
                              flexDirection: 'column', 
                              gap: 12,
                              backgroundColor: isHigh ? 'rgba(239, 68, 68, 0.03)' : 'transparent',
                              boxShadow: isHigh ? '0 0 15px rgba(239, 68, 68, 0.08)' : 'none'
                            }}>
                              <button 
                                onClick={() => handleNoticeDelete(notice.id)}
                                style={{ position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}
                                title="Delete Notice"
                              >
                                <X size={18} />
                              </button>
                              <h4 style={{ fontWeight: 800, fontSize: '1rem', paddingRight: 20, color: isHigh ? 'var(--danger)' : 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                                {isHigh && <span style={{ fontSize: '0.65rem', padding: '2px 6px', borderRadius: 4, backgroundColor: 'var(--danger)', color: 'white', fontWeight: 900 }}>📌 PINNED</span>}
                                <span>{notice.title}</span>
                              </h4>
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>{notice.content}</p>
                              <div style={{ display: 'flex', justify: 'space-between', fontSize: '0.75rem', color: 'var(--text-tertiary)', borderTop: '1px solid var(--border-color)', paddingTop: 10 }}>
                                <span>By: {notice.author_name}</span>
                                <span>{new Date(notice.created_at).toLocaleDateString()}</span>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: MAINTENANCE */}
              {activeTab === 'maintenance' && (
                <div className="glass-panel" style={{ padding: 30 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div>
                      <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Maintenance Request Dashboard</h2>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Assign and coordinate society ticket workflows</p>
                    </div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <Search size={16} style={{ position: 'absolute', left: 12, color: 'var(--text-tertiary)' }} />
                        <input 
                          type="text" 
                          className="form-control" 
                          placeholder="Search unit or issue..." 
                          style={{ paddingLeft: 36, width: 240 }}
                          value={ticketFilter}
                          onChange={(e) => setTicketFilter(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto', width: '100%' }}>
                    <table style={{ width: '100%', minWidth: 1000, borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          <th style={{ padding: 12 }}>ID</th>
                          <th style={{ padding: 12 }}>Resident Unit</th>
                          <th style={{ padding: 12 }}>Title</th>
                          <th style={{ padding: 12 }}>Category</th>
                          <th style={{ padding: 12 }}>Priority</th>
                          <th style={{ padding: 12 }}>Assigned Technician</th>
                          <th style={{ padding: 12 }}>Status</th>
                          <th style={{ padding: 12 }}>Photo Attachment</th>
                          <th style={{ padding: 12, textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tickets
                          .filter(t => t.title.toLowerCase().includes(ticketFilter.toLowerCase()) || t.resident_flat.toLowerCase().includes(ticketFilter.toLowerCase()))
                          .map(ticket => (
                            <tr key={ticket.id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                              <td style={{ padding: 12, color: 'var(--text-tertiary)' }}>#{ticket.id}</td>
                              <td style={{ padding: 12, fontWeight: 700 }}>{ticket.resident_flat}</td>
                              <td style={{ padding: 12 }}>
                                <div>
                                  <span style={{ fontWeight: 600 }}>{ticket.title}</span>
                                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>{ticket.description}</p>
                                  {ticket.status === 'resolved' && ticket.completion_note && (
                                    <div style={{ marginTop: 8, padding: 8, borderLeft: '3px solid var(--success)', backgroundColor: 'var(--bg-secondary)', borderRadius: 4 }}>
                                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--success)' }}>Completion Details:</div>
                                      <p style={{ fontSize: '0.75rem', margin: '2px 0' }}>{ticket.completion_note}</p>
                                      {ticket.completion_attachment && (
                                        <a href={ticket.completion_attachment} target="_blank" rel="noreferrer" style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 600 }}>
                                          View Uploaded Work Photo
                                        </a>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td style={{ padding: 12 }}><span className="badge badge-primary">{ticket.category}</span></td>
                              <td style={{ padding: 12 }}>
                                <span className={`badge badge-${ticket.priority === 'urgent' || ticket.priority === 'high' ? 'danger' : 'warning'}`}>{ticket.priority}</span>
                              </td>
                              <td style={{ padding: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>{ticket.assigned_to || 'Unassigned'}</td>
                              <td style={{ padding: 12 }}>
                                <span className={`badge badge-${ticket.status === 'resolved' ? 'success' : (ticket.status === 'in_progress' ? 'primary' : (ticket.status === 'accepted' ? 'info' : 'warning'))}`}>
                                  {ticket.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td style={{ padding: 12 }}>
                                {ticket.attachment ? (
                                  <a 
                                    href={ticket.attachment} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    style={{ color: 'var(--primary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}
                                  >
                                    <Camera size={14} /> View Photo
                                  </a>
                                ) : (
                                  <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>None</span>
                                )}
                              </td>
                              <td style={{ padding: 12, textAlign: 'right' }}>
                                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                  {ticket.status === 'pending' && (
                                    <button 
                                      onClick={() => handleUpdateTicket(ticket.id, { status: 'in_progress' })}
                                      className="btn btn-secondary" 
                                      style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                    >
                                      Accept Request
                                    </button>
                                  )}
                                  {ticket.status === 'in_progress' && (
                                    <button 
                                      onClick={() => handleUpdateTicket(ticket.id, { status: 'resolved' })}
                                      className="btn" 
                                      style={{ padding: '4px 8px', fontSize: '0.75rem', backgroundColor: 'var(--success)', color: 'white' }}
                                    >
                                      Resolve
                                    </button>
                                  )}
                                  {ticket.status !== 'resolved' && (
                                    <button 
                                      onClick={() => handleOpenAssignModal(ticket)}
                                      className="btn btn-secondary animate-hover" 
                                      style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                    >
                                      Assign Tech
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tab 5: VISITORS */}
              {activeTab === 'visitors' && (
                <div className="glass-panel" style={{ padding: 30 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div>
                      <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Visitor Auditing</h2>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Review gate check-ins and logs</p>
                    </div>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <Search size={16} style={{ position: 'absolute', left: 12, color: 'var(--text-tertiary)' }} />
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Search visitor or flat..." 
                        style={{ paddingLeft: 36, width: 240 }}
                        value={visitorFilter}
                        onChange={(e) => setVisitorFilter(e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto', width: '100%' }}>
                    <table style={{ width: '100%', minWidth: 1100, borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          <th style={{ padding: 12 }}>Visitor Name</th>
                          <th style={{ padding: 12, textAlign: 'center' }}>Total Members</th>
                          <th style={{ padding: 12 }}>Phone</th>
                          <th style={{ padding: 12 }}>Destination Unit</th>
                          <th style={{ padding: 12 }}>Vehicle No</th>
                          <th style={{ padding: 12 }}>Purpose</th>
                          <th style={{ padding: 12 }}>Check-in</th>
                          <th style={{ padding: 12 }}>Check-out</th>
                          <th style={{ padding: 12 }}>Log Type</th>
                          <th style={{ padding: 12 }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visitors
                          .filter(v => v.name.toLowerCase().includes(visitorFilter.toLowerCase()) || v.flat_number.toLowerCase().includes(visitorFilter.toLowerCase()))
                          .map(visitor => (
                            <tr key={visitor.id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                              <td style={{ padding: 12, fontWeight: 700 }}>
                                <div>{visitor.name}</div>
                                {visitor.group_members && (
                                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 500, marginTop: 2 }}>
                                    Group: {visitor.group_members}
                                  </div>
                                )}
                              </td>
                              <td style={{ padding: 12, fontWeight: 700, textAlign: 'center' }}>
                                <span className="badge badge-secondary" style={{ padding: '4px 8px', fontSize: '0.8rem' }}>
                                  {visitor.total_visitors || 1}
                                </span>
                              </td>
                              <td style={{ padding: 12 }}>{visitor.phone}</td>
                              <td style={{ padding: 12, fontWeight: 600 }}>{visitor.flat_number}</td>
                              <td style={{ padding: 12, fontFamily: 'monospace' }}>{visitor.vehicle_number || 'None'}</td>
                              <td style={{ padding: 12 }}>{visitor.purpose}</td>
                              <td style={{ padding: 12, fontSize: '0.8rem' }}>{new Date(visitor.check_in_time).toLocaleString()}</td>
                              <td style={{ padding: 12, fontSize: '0.8rem' }}>
                                {visitor.check_out_time ? new Date(visitor.check_out_time).toLocaleString() : '—'}
                              </td>
                              <td style={{ padding: 12 }}>
                                <span className={`badge badge-${visitor.is_pre_approved ? 'primary' : 'secondary'}`} style={{ fontSize: '0.65rem' }}>
                                  {visitor.is_pre_approved ? 'Pre-Approved' : 'Manual Entry'}
                                </span>
                              </td>
                              <td style={{ padding: 12 }}>
                                <span className={`badge badge-${visitor.status === 'inside' ? 'warning' : 'success'}`}>
                                  {visitor.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tab: LEAVE APPROVALS */}
              {activeTab === 'leaves' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }} className="animate-slide-up">
                  {/* Segmented Controller Sub-Tab Switcher */}
                  <div style={{ display: 'flex', gap: 12, borderBottom: '1px solid var(--border-color)', paddingBottom: 14 }}>
                    <button 
                      onClick={() => setLeavesSubTab('worker')}
                      className={`btn ${leavesSubTab === 'worker' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '8px 16px', fontSize: '0.85rem', fontWeight: 700, borderRadius: 8 }}
                    >
                      Worker Leaves ({workerLeaves.filter(l => l.status === 'pending').length})
                    </button>
                    <button 
                      onClick={() => setLeavesSubTab('guard')}
                      className={`btn ${leavesSubTab === 'guard' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '8px 16px', fontSize: '0.85rem', fontWeight: 700, borderRadius: 8 }}
                    >
                      Guard Leaves ({guardLeaves.filter(l => l.status === 'pending').length})
                    </button>
                  </div>

                  {leavesSubTab === 'worker' ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 24 }}>
                      {/* Left: Pending Requests */}
                      <div className="glass-panel" style={{ padding: 30 }}>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 6 }}>Worker Leave Approvals</h2>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
                          Approve or deny worker requests. Emergency leaves fall within the standard 3 per month limit.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                          {workerLeaves.filter(l => l.status === 'pending').length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
                              <CheckCircle size={40} style={{ color: 'var(--success)', marginBottom: 12 }} />
                              <p style={{ fontWeight: 600 }}>All leave requests have been processed!</p>
                            </div>
                          ) : (
                            workerLeaves.filter(l => l.status === 'pending').map((leave) => (
                              <div 
                                key={leave.id} 
                                style={{ 
                                  padding: 18, 
                                  border: '1px solid var(--border-color)', 
                                  borderRadius: 12, 
                                  display: 'flex', 
                                  flexDirection: 'column',
                                  gap: 12,
                                  backgroundColor: 'var(--bg-secondary)'
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                  <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                      <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>{leave.worker_username}</span>
                                      <span className="badge badge-primary" style={{ fontSize: '0.65rem', textTransform: 'capitalize' }}>
                                        {leave.category}
                                      </span>
                                      <span className={`badge badge-${leave.is_emergency ? 'success' : 'danger'}`} style={{ fontSize: '0.65rem' }}>
                                        {leave.is_emergency ? 'Standard/Emergency Limit' : 'Extra Leave Request'}
                                      </span>
                                    </div>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: '4px 0' }}>
                                      <strong>Period:</strong> {leave.leave_date === leave.return_date || !leave.return_date ? leave.leave_date : `${leave.leave_date} to ${leave.return_date}`}
                                    </p>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic', margin: 0 }}>
                                      "Reason: {leave.reason}"
                                    </p>
                                  </div>

                                  {/* Action Buttons */}
                                  {approvingWorkerLeave?.id !== leave.id && rejectingLeaveId !== leave.id && (
                                    <div style={{ display: 'flex', gap: 8 }}>
                                      <button 
                                        onClick={() => handleLeaveAction(leave.id, 'approve')}
                                        className="btn btn-primary"
                                        style={{ padding: '6px 12px', fontSize: '0.75rem', fontWeight: 700 }}
                                      >
                                        Approve
                                      </button>
                                      <button 
                                        onClick={() => setRejectingLeaveId(leave.id)}
                                        className="btn btn-danger"
                                        style={{ padding: '6px 12px', fontSize: '0.75rem', fontWeight: 700 }}
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {/* Rejection Panel */}
                                {rejectingLeaveId === leave.id && (
                                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Select Rejection Reason:</span>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                      {rejectionReasons.map((reason) => (
                                        <button
                                          key={reason}
                                          onClick={() => handleLeaveAction(leave.id, 'reject', reason)}
                                          className="btn"
                                          style={{ 
                                            padding: '6px 10px', 
                                            fontSize: '0.7rem', 
                                            backgroundColor: 'var(--bg-secondary)', 
                                            border: '1px solid var(--accent-red)', 
                                            color: 'var(--accent-red)',
                                            textAlign: 'left',
                                            borderRadius: 6,
                                            cursor: 'pointer',
                                            fontWeight: 600
                                          }}
                                        >
                                          • {reason}
                                        </button>
                                      ))}
                                    </div>
                                    <button
                                      onClick={() => setRejectingLeaveId(null)}
                                      className="btn btn-secondary"
                                      style={{ padding: '4px 8px', fontSize: '0.7rem', borderRadius: 6, cursor: 'pointer', width: '100px', marginTop: 4, alignSelf: 'flex-end' }}
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                )}

                                {/* Approval (Substitute Assignment) Panel */}
                                {approvingWorkerLeave?.id === leave.id && (
                                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>
                                      ⚠️ Assign Substitute Worker to Cover Duty:
                                    </span>
                                    
                                    {suggestedWorkerSubstitutes.length === 0 ? (
                                      <p style={{ fontSize: '0.75rem', color: 'var(--danger)', margin: 0 }}>
                                        No available substitute workers found in this category on this date.
                                      </p>
                                    ) : (
                                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                                        <select
                                          className="form-control"
                                          style={{ fontSize: '0.8rem', height: 36, padding: '4px 8px', maxWidth: '300px' }}
                                          value={selectedSubstituteWorkerId}
                                          onChange={(e) => setSelectedSubstituteWorkerId(e.target.value)}
                                        >
                                          {suggestedWorkerSubstitutes.map(sub => (
                                            <option key={sub.id} value={sub.id}>
                                              {sub.username} (active tasks: {sub.active_tasks_count})
                                            </option>
                                          ))}
                                        </select>

                                        <button
                                          onClick={handleConfirmWorkerApproval}
                                          className="btn btn-success"
                                          style={{ padding: '6px 14px', fontSize: '0.75rem', fontWeight: 700, backgroundColor: 'var(--success)', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', height: 36 }}
                                        >
                                          Confirm & Assign Duty
                                        </button>
                                        
                                        <button
                                          onClick={() => setApprovingWorkerLeave(null)}
                                          className="btn btn-secondary"
                                          style={{ padding: '6px 14px', fontSize: '0.75rem', fontWeight: 700, height: 36 }}
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Right: History Log */}
                      <div className="glass-panel" style={{ padding: 25 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 15 }}>Processed History</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 500, overflowY: 'auto' }}>
                          {workerLeaves.filter(l => l.status !== 'pending').length === 0 ? (
                            <span style={{ fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--text-tertiary)' }}>
                              No processed leave requests found.
                            </span>
                          ) : (
                            workerLeaves.filter(l => l.status !== 'pending').map((leave) => (
                              <div 
                                key={leave.id} 
                                style={{ 
                                  padding: 12, 
                                  border: '1px solid var(--border-color)', 
                                  borderRadius: 8, 
                                  fontSize: '0.8rem' 
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                  <span style={{ fontWeight: 700 }}>{leave.worker_username}</span>
                                  <span className={`badge badge-${leave.status === 'approved' ? 'success' : 'danger'}`}>
                                    {leave.status}
                                  </span>
                                </div>
                                <div style={{ color: 'var(--text-secondary)' }}>Period: {leave.leave_date === leave.return_date || !leave.return_date ? leave.leave_date : `${leave.leave_date} to ${leave.return_date}`}</div>
                                <div style={{ fontStyle: 'italic', color: 'var(--text-tertiary)', fontSize: '0.75rem', marginTop: 2 }}>
                                  "{leave.reason}"
                                </div>
                                {leave.status === 'approved' && leave.substitute_username && (
                                  <div style={{ color: 'var(--success)', fontSize: '0.75rem', marginTop: 4, fontWeight: 600 }}>
                                    Substitute: Covered by {leave.substitute_username}
                                  </div>
                                )}
                                {leave.status === 'rejected' && leave.rejection_reason && (
                                  <div style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: 4, fontWeight: 500 }}>
                                    Rejection Reason: {leave.rejection_reason}
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 24 }}>
                      {/* Left: Pending Guard Requests */}
                      <div className="glass-panel" style={{ padding: 30 }}>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 6 }}>Guard Leave Approvals</h2>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
                          Approve or deny security guard leave requests. Approved leaves require a designated substitute guard cover.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                          {guardLeaves.filter(l => l.status === 'pending').length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
                              <CheckCircle size={40} style={{ color: 'var(--success)', marginBottom: 12 }} />
                              <p style={{ fontWeight: 600 }}>All guard leave requests have been processed!</p>
                            </div>
                          ) : (
                            guardLeaves.filter(l => l.status === 'pending').map((leave) => (
                              <div 
                                key={leave.id} 
                                style={{ 
                                  padding: 18, 
                                  border: '1px solid var(--border-color)', 
                                  borderRadius: 12, 
                                  display: 'flex', 
                                  flexDirection: 'column',
                                  gap: 12,
                                  backgroundColor: 'var(--bg-secondary)'
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                  <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                      <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>{leave.guard_username}</span>
                                      <span className="badge badge-secondary" style={{ fontSize: '0.65rem', textTransform: 'capitalize' }}>
                                        {leave.shift_type} Shift
                                      </span>
                                      {leave.description && (
                                        <span className="badge badge-danger animate-pulse" style={{ fontSize: '0.65rem', backgroundColor: 'var(--danger)', color: 'white' }}>
                                          Exceeded Limit Request
                                        </span>
                                      )}
                                    </div>
                                    <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: '4px 0' }}>
                                      <strong>Period:</strong> {leave.leave_date === leave.return_date || !leave.return_date ? leave.leave_date : `${leave.leave_date} to ${leave.return_date}`}
                                    </p>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic', margin: '4px 0 0 0' }}>
                                      "Reason: {leave.reason}"
                                    </p>
                                    {leave.description && (
                                      <p style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: 6, padding: '6px 10px', backgroundColor: 'rgba(239, 68, 68, 0.05)', borderRadius: 6, borderLeft: '3px solid var(--danger)' }}>
                                        <strong>Description:</strong> {leave.description}
                                      </p>
                                    )}
                                  </div>

                                  {/* Action Buttons */}
                                  {approvingGuardLeave?.id !== leave.id && rejectingGuardLeaveId !== leave.id && (
                                    <div style={{ display: 'flex', gap: 8 }}>
                                      <button 
                                        onClick={() => handleGuardLeaveAction(leave.id, 'approve')}
                                        className="btn btn-primary"
                                        style={{ padding: '6px 12px', fontSize: '0.75rem', fontWeight: 700 }}
                                      >
                                        Approve
                                      </button>
                                      <button 
                                        onClick={() => setRejectingGuardLeaveId(leave.id)}
                                        className="btn btn-danger"
                                        style={{ padding: '6px 12px', fontSize: '0.75rem', fontWeight: 700 }}
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {/* Rejection Panel */}
                                {rejectingGuardLeaveId === leave.id && (
                                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Select Rejection Reason:</span>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                                      {guardRejectionReasons.map((reason) => (
                                        <button
                                          key={reason}
                                          onClick={() => handleGuardLeaveAction(leave.id, 'reject', reason)}
                                          className="btn"
                                          style={{ 
                                            padding: '6px 10px', 
                                            fontSize: '0.7rem', 
                                            backgroundColor: 'var(--bg-secondary)', 
                                            border: '1px solid var(--accent-red)', 
                                            color: 'var(--accent-red)',
                                            textAlign: 'left',
                                            borderRadius: 6,
                                            cursor: 'pointer',
                                            fontWeight: 600
                                          }}
                                        >
                                          • {reason}
                                        </button>
                                      ))}
                                    </div>
                                    <button
                                      onClick={() => setRejectingGuardLeaveId(null)}
                                      className="btn btn-secondary"
                                      style={{ padding: '4px 8px', fontSize: '0.7rem', borderRadius: 6, cursor: 'pointer', width: '100px', marginTop: 4, alignSelf: 'flex-end' }}
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                )}

                                {/* Approval (Substitute Assignment) Panel */}
                                {approvingGuardLeave?.id === leave.id && (
                                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>
                                      ⚠️ Assign Substitute Guard to Cover Duty:
                                    </span>
                                    
                                    {suggestedSubstitutes.length === 0 ? (
                                      <p style={{ fontSize: '0.75rem', color: 'var(--danger)', margin: 0 }}>
                                        No available substitute guards found for this shift/date.
                                      </p>
                                    ) : (
                                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                                        <select
                                          className="form-control"
                                          style={{ fontSize: '0.8rem', height: 36, padding: '4px 8px', maxWidth: '300px' }}
                                          value={selectedSubstituteId}
                                          onChange={(e) => setSelectedSubstituteId(e.target.value)}
                                        >
                                          {suggestedSubstitutes.map(sub => (
                                            <option key={sub.id} value={sub.id}>
                                              {sub.username} ({sub.shift_type} shift)
                                            </option>
                                          ))}
                                        </select>

                                        <button
                                          onClick={handleConfirmGuardApproval}
                                          className="btn btn-success"
                                          style={{ padding: '6px 14px', fontSize: '0.75rem', fontWeight: 700, backgroundColor: 'var(--success)', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', height: 36 }}
                                        >
                                          Confirm & Assign Duty
                                        </button>
                                        
                                        <button
                                          onClick={() => setApprovingGuardLeave(null)}
                                          className="btn btn-secondary"
                                          style={{ padding: '6px 14px', fontSize: '0.75rem', fontWeight: 700, height: 36 }}
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Right: Guard History Log */}
                      <div className="glass-panel" style={{ padding: 25 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 15 }}>Processed Guard History</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 500, overflowY: 'auto' }}>
                          {guardLeaves.filter(l => l.status !== 'pending').length === 0 ? (
                            <span style={{ fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--text-tertiary)' }}>
                              No processed guard leave requests found.
                            </span>
                          ) : (
                            guardLeaves.filter(l => l.status !== 'pending').map((leave) => (
                              <div 
                                key={leave.id} 
                                style={{ 
                                  padding: 12, 
                                  border: '1px solid var(--border-color)', 
                                  borderRadius: 8, 
                                  fontSize: '0.8rem' 
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                  <span style={{ fontWeight: 700 }}>{leave.guard_username}</span>
                                  <span className={`badge badge-${leave.status === 'approved' ? 'success' : 'danger'}`}>
                                    {leave.status}
                                  </span>
                                </div>
                                <div style={{ color: 'var(--text-secondary)' }}>Period: {leave.leave_date === leave.return_date || !leave.return_date ? leave.leave_date : `${leave.leave_date} to ${leave.return_date}`}</div>
                                <div style={{ fontStyle: 'italic', color: 'var(--text-tertiary)', fontSize: '0.75rem', marginTop: 2 }}>
                                  "{leave.reason}"
                                </div>
                                {leave.status === 'approved' && leave.substitute_username && (
                                  <div style={{ color: 'var(--success)', fontSize: '0.75rem', marginTop: 4, fontWeight: 600 }}>
                                    Substitute: Covered by {leave.substitute_username}
                                  </div>
                                )}
                                {leave.status === 'rejected' && leave.rejection_reason && (
                                  <div style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: 4, fontWeight: 500 }}>
                                    Rejection Reason: {leave.rejection_reason}
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab: COMMUNITY POLLS */}
              {activeTab === 'polls' && (
                <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.15fr', gap: 24 }} className="animate-slide-up">
                  
                  {/* Left Column: Launch Poll */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20, height: 'fit-content' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <BarChart2 size={24} style={{ color: 'var(--primary)' }} />
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Launch Community Poll</h3>
                    </div>
                    
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                      Create a new poll for residents to vote. Exactly one vote is counted per flat number.
                    </p>

                    <form onSubmit={handleCreatePoll} style={{ display: 'flex', flexDirection: 'column', gap: 16, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Poll Question *</label>
                        <input 
                          type="text" 
                          required
                          className="form-control"
                          placeholder="e.g. Should we repaint the building exterior?"
                          value={newPollQuestion}
                          onChange={(e) => setNewPollQuestion(e.target.value)}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Description / Details</label>
                        <textarea 
                          className="form-control"
                          rows={3}
                          placeholder="Provide context, choices details, or billing estimates..."
                          value={newPollDescription}
                          onChange={(e) => setNewPollDescription(e.target.value)}
                          style={{ resize: 'vertical' }}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Poll Options</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>At least 2 required</span>
                        </label>
                        
                        {/* Option Presets */}
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                          {[
                            { label: 'Yes / No', opts: ['Yes', 'No'] },
                            { label: 'Yes / No / Abstain', opts: ['Yes', 'No', 'Abstain'] },
                            { label: 'Agree / Disagree', opts: ['Agree', 'Disagree'] },
                            { label: 'High / Medium / Low', opts: ['High', 'Medium', 'Low'] }
                          ].map((preset, pIdx) => (
                            <button
                              key={pIdx}
                              type="button"
                              onClick={() => {
                                setNewPollOptions(preset.opts);
                              }}
                              style={{
                                fontSize: '0.65rem',
                                padding: '4px 8px',
                                borderRadius: 4,
                                border: '1px solid var(--border-color)',
                                backgroundColor: 'var(--bg-secondary)',
                                color: 'var(--text-secondary)',
                                cursor: 'pointer',
                                fontWeight: 700
                              }}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>

                        {/* Options List */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                          {newPollOptions.map((opt, index) => (
                            <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: '0.8rem', width: 24, fontWeight: 700, color: 'var(--text-secondary)' }}>{index + 1}.</span>
                              <input 
                                type="text"
                                className="form-control"
                                style={{ height: 32, fontSize: '0.8rem' }}
                                value={opt}
                                onChange={(e) => {
                                  const updated = [...newPollOptions];
                                  updated[index] = e.target.value;
                                  setNewPollOptions(updated);
                                }}
                              />
                              {newPollOptions.length > 2 && (
                                <button 
                                  type="button" 
                                  className="btn btn-secondary"
                                  style={{ padding: '4px 8px', height: 32, color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                                  onClick={() => {
                                    setNewPollOptions(newPollOptions.filter((_, i) => i !== index));
                                  }}
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Add Option Input */}
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input 
                            type="text"
                            className="form-control"
                            placeholder="Add new custom option..."
                            style={{ height: 34, fontSize: '0.8rem' }}
                            value={newOptionInput}
                            onChange={(e) => setNewOptionInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (newOptionInput.trim()) {
                                  setNewPollOptions([...newPollOptions, newOptionInput.trim()]);
                                  setNewOptionInput('');
                                }
                              }
                            }}
                          />
                          <button 
                            type="button" 
                            className="btn btn-secondary"
                            style={{ height: 34, padding: '0 12px', fontSize: '0.8rem', fontWeight: 700 }}
                            onClick={() => {
                              if (newOptionInput.trim()) {
                                setNewPollOptions([...newPollOptions, newOptionInput.trim()]);
                                setNewOptionInput('');
                              }
                            }}
                          >
                            Add
                          </button>
                        </div>
                      </div>

                      <button type="submit" className="btn btn-primary" style={{ marginTop: 8, height: 40, fontWeight: 700 }}>
                        Launch Community Poll
                      </button>
                    </form>
                  </div>

                  {/* Right Column: Poll Results & List */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Active & Past Polls</h3>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                        Review society decisions, voting statistics, and close active polls.
                      </p>
                    </div>

                    {polls.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                        <BarChart2 size={48} style={{ color: 'var(--text-tertiary)', marginBottom: 16, opacity: 0.5 }} />
                        <p style={{ fontWeight: 600 }}>No community polls launched yet.</p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxHeight: '68vh', overflowY: 'auto', paddingRight: 6 }}>
                        {polls.map(poll => (
                          <div 
                            key={poll.id} 
                            style={{ 
                              border: '1px solid var(--border-color)', 
                              borderRadius: 'var(--radius-md)', 
                              padding: 20,
                              backgroundColor: 'var(--bg-secondary)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 12
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                              <div>
                                <span className={`badge badge-${poll.is_active ? 'success' : 'secondary'}`} style={{ fontSize: '0.65rem', marginBottom: 6 }}>
                                  {poll.is_active ? 'Active' : 'Closed'}
                                </span>
                                <h4 style={{ fontWeight: 800, fontSize: '1.1rem', margin: 0 }}>{poll.question}</h4>
                                {poll.description && (
                                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4, marginBottom: 0 }}>{poll.description}</p>
                                )}
                              </div>
                              
                              <button 
                                onClick={() => handleTogglePollActive(poll.id)}
                                className={`btn ${poll.is_active ? 'btn-danger' : 'btn-primary'}`}
                                style={{ padding: '6px 12px', fontSize: '0.75rem', height: 'fit-content' }}
                              >
                                {poll.is_active ? 'Close Poll' : 'Reopen Poll'}
                              </button>
                            </div>

                            {/* Options Breakdown & Progress Bars */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
                              {poll.options.map(opt => {
                                const count = poll.results[opt] || 0;
                                const pct = poll.total_votes > 0 ? ((count / poll.total_votes) * 100).toFixed(1) : 0;
                                return (
                                  <div key={opt} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600 }}>
                                      <span>{opt}</span>
                                      <span style={{ color: 'var(--text-secondary)' }}>{count} votes ({pct}%)</span>
                                    </div>
                                    <div style={{ width: '100%', height: 8, backgroundColor: 'var(--bg-primary)', borderRadius: 4, overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                                      <div style={{ 
                                        width: `${pct}%`, 
                                        height: '100%', 
                                        background: 'linear-gradient(90deg, var(--primary), var(--accent-violet))', 
                                        borderRadius: 4,
                                        transition: 'width 0.5s ease'
                                      }} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-tertiary)', borderTop: '1px solid var(--border-color)', paddingTop: 8 }}>
                              <span>Total: <strong>{poll.total_votes} flats voted</strong></span>
                              <span>Created on: {new Date(poll.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 5.6: STAFF ATTENDANCE TRACKER */}
              {activeTab === 'attendance' && (
                <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  
                  {/* Sub-tabs header */}
                  <div style={{ display: 'flex', gap: 12, borderBottom: '1px solid var(--border-color)', paddingBottom: 10 }}>
                    <button
                      onClick={() => setAttendanceSubTab('guards')}
                      style={{
                        padding: '8px 16px',
                        border: 'none',
                        borderRadius: 8,
                        background: attendanceSubTab === 'guards' ? 'var(--primary-glow)' : 'transparent',
                        color: attendanceSubTab === 'guards' ? 'var(--primary)' : 'var(--text-secondary)',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      🛡️ Security Guards
                    </button>
                    <button
                      onClick={() => setAttendanceSubTab('workers')}
                      style={{
                        padding: '8px 16px',
                        border: 'none',
                        borderRadius: 8,
                        background: attendanceSubTab === 'workers' ? 'var(--primary-glow)' : 'transparent',
                        color: attendanceSubTab === 'workers' ? 'var(--primary)' : 'var(--text-secondary)',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      🛠️ Other Workers & Maintenance Staff
                    </button>
                  </div>

                  {attendanceSubTab === 'guards' ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2.5fr', gap: 24, alignItems: 'start' }}>
                      {/* Left Column: Security Guards List */}
                      <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>Security Guards</h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                          Select a guard to review their attendance logs, shift times, and check-in/out reasons.
                        </p>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                          {approvedUsers.filter(u => u.role === 'security').map(guard => {
                            const isSelected = selectedGuardForAttendance?.id === guard.id;
                            return (
                              <button
                                key={guard.id}
                                onClick={() => {
                                  setSelectedGuardForAttendance(guard);
                                  fetchGuardAttendance(guard.id);
                                }}
                                className="animate-hover"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '12px 16px',
                                  borderRadius: 10,
                                  border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                  background: isSelected ? 'var(--primary-glow)' : 'var(--bg-secondary)',
                                  color: 'var(--text-primary)',
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  width: '100%'
                                }}
                              >
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{guard.first_name || guard.username}</div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                                    {guard.email}
                                  </div>
                                </div>
                                <span style={{ 
                                  display: 'inline-flex',
                                  padding: '2px 8px',
                                  borderRadius: 10,
                                  fontSize: '0.6rem',
                                  fontWeight: 800,
                                  backgroundColor: guard.shift_type === 'day' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                                  color: guard.shift_type === 'day' ? '#f59e0b' : '#818cf8'
                                }}>
                                  {guard.shift_type === 'day' ? '☀️ Day' : '🌙 Night'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Column: Attendance Records & Stats */}
                      <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {!selectedGuardForAttendance ? (
                          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                            <UserCheck size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
                            <h4 style={{ fontSize: '1rem', fontWeight: 800, margin: 0 }}>No Guard Selected</h4>
                            <p style={{ fontSize: '0.8rem', marginTop: 4 }}>
                              Please select a security guard from the list on the left to inspect their attendance history.
                            </p>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            {/* Selected Guard Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
                              <div>
                                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                                  Attendance Sheet: {selectedGuardForAttendance.first_name || selectedGuardForAttendance.username}
                                </h2>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                                  Phone: {selectedGuardForAttendance.phone_number || '--'} | Shift type: <strong style={{ textTransform: 'capitalize' }}>{selectedGuardForAttendance.shift_type} Shift</strong>
                                </p>
                              </div>
                              
                              <span style={{ 
                                padding: '4px 12px',
                                borderRadius: 12,
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                backgroundColor: selectedGuardForAttendance.shift_type === 'day' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(99, 102, 241, 0.15)',
                                color: selectedGuardForAttendance.shift_type === 'day' ? '#f59e0b' : '#818cf8',
                                border: selectedGuardForAttendance.shift_type === 'day' ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(99, 102, 241, 0.3)'
                              }}>
                                {selectedGuardForAttendance.shift_type === 'day' ? '☀️ DAY DUTY' : '🌙 NIGHT DUTY'}
                              </span>
                            </div>

                            {/* Attendance Statistics Cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                              <div style={{ padding: 16, backgroundColor: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Days Present</div>
                                <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--success)', margin: '4px 0 0 0' }}>
                                  {guardAttendanceList.filter(r => r.status === 'present').length}
                                </h3>
                              </div>
                              <div style={{ padding: 16, backgroundColor: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Late Arrivals</div>
                                <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--warning)', margin: '4px 0 0 0' }}>
                                  {guardAttendanceList.filter(r => r.status === 'late').length}
                                </h3>
                              </div>
                              <div style={{ padding: 16, backgroundColor: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Leaves Declared</div>
                                <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--danger)', margin: '4px 0 0 0' }}>
                                  {guardAttendanceList.filter(r => r.status === 'leave').length}
                                </h3>
                              </div>
                              <div style={{ padding: 16, backgroundColor: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Covered Shifts</div>
                                <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--accent-violet)', margin: '4px 0 0 0' }}>
                                  {guardAttendanceList.filter(r => r.status === 'covered_duty').length}
                                </h3>
                              </div>
                            </div>

                            {/* Attendance History Table */}
                            <div>
                              <h4 style={{ fontSize: '0.9rem', fontWeight: 800, marginBottom: 12 }}>Detailed July Logs</h4>
                              
                              {isLoadingAttendance ? (
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Loading attendance sheet...</p>
                              ) : guardAttendanceList.length === 0 ? (
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No attendance history logged for this guard.</p>
                              ) : (
                                <div style={{ overflowX: 'auto' }}>
                                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                                    <thead>
                                      <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                                        <th style={{ padding: 10 }}>Date</th>
                                        <th style={{ padding: 10 }}>Check In</th>
                                        <th style={{ padding: 10 }}>Check Out</th>
                                        <th style={{ padding: 10 }}>Status</th>
                                        <th style={{ padding: 10 }}>Notes & Late/Early Reason</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {guardAttendanceList.map(rec => (
                                        <tr key={rec.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                          <td style={{ padding: 10, fontWeight: 600 }}>{rec.date}</td>
                                          <td style={{ padding: 10 }}>{rec.check_in_time || '--'}</td>
                                          <td style={{ padding: 10 }}>{rec.check_out_time || '--'}</td>
                                          <td style={{ padding: 10 }}>
                                            <span className="badge" style={{ 
                                              padding: '2px 8px', 
                                              borderRadius: 4,
                                              fontSize: '0.7rem',
                                              fontWeight: 700,
                                              backgroundColor: rec.status === 'present' ? 'rgba(16, 185, 129, 0.1)' : 
                                                               rec.status === 'late' ? 'rgba(245, 158, 11, 0.1)' : 
                                                               rec.status === 'leave' ? 'rgba(239, 68, 68, 0.1)' : 
                                                               rec.status === 'covered_duty' ? 'rgba(139, 92, 246, 0.1)' : 'rgba(156, 163, 175, 0.1)',
                                              color: rec.status === 'present' ? 'rgb(16, 185, 129)' : 
                                                     rec.status === 'late' ? 'rgb(245, 158, 11)' : 
                                                     rec.status === 'leave' ? 'rgb(239, 68, 68)' : 
                                                     rec.status === 'covered_duty' ? 'rgb(139, 92, 246)' : 'var(--text-secondary)'
                                            }}>
                                              {rec.status === 'present' ? 'Present' : 
                                               rec.status === 'late' ? 'Late' : 
                                               rec.status === 'leave' ? 'On Leave' : 
                                               rec.status === 'covered_duty' ? 'Covered Duty' : 'Absent'}
                                            </span>
                                          </td>
                                          <td style={{ padding: 10, color: 'var(--text-secondary)' }}>
                                            {rec.check_in_reason && <div><strong>Late In:</strong> {rec.check_in_reason}</div>}
                                            {rec.check_out_reason && <div style={{ marginTop: 2 }}><strong>Early Out:</strong> {rec.check_out_reason}</div>}
                                            {rec.is_substitute_duty && (
                                              <div style={{ fontSize: '0.7rem', color: 'var(--accent-violet)', fontWeight: 600, marginTop: 2 }}>
                                                Covered duty for {rec.covered_for_username}
                                              </div>
                                            )}
                                            {!rec.check_in_reason && !rec.check_out_reason && !rec.is_substitute_duty && '--'}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2.5fr', gap: 24, alignItems: 'start' }}>
                      {/* Left Column: Workers List */}
                      <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0 }}>Staff & Workers</h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                          Select a worker to inspect their daily attendance records.
                        </p>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                          {approvedUsers.filter(u => u.role === 'worker').map(worker => {
                            const isSelected = selectedWorkerForAttendance?.id === worker.id;
                            const isReg = worker.category === 'cleaning' || worker.category === 'gardener' || worker.category === 'gardening';
                            return (
                              <button
                                key={worker.id}
                                onClick={() => {
                                  setSelectedWorkerForAttendance(worker);
                                  fetchWorkerAttendance(worker.id);
                                }}
                                className="animate-hover"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '12px 16px',
                                  borderRadius: 10,
                                  border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                  background: isSelected ? 'var(--primary-glow)' : 'var(--bg-secondary)',
                                  color: 'var(--text-primary)',
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  width: '100%'
                                }}
                              >
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{worker.first_name || worker.username}</div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                                    {worker.email}
                                  </div>
                                </div>
                                <span style={{ 
                                  display: 'inline-flex',
                                  padding: '2px 8px',
                                  borderRadius: 10,
                                  fontSize: '0.6rem',
                                  fontWeight: 800,
                                  backgroundColor: isReg ? 'rgba(16, 185, 129, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                                  color: isReg ? 'rgb(16, 185, 129)' : 'rgb(99, 102, 241)'
                                }}>
                                  {isReg ? '🛠️ Regular' : '🔧 Tech'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Column: Attendance Records & Stats */}
                      <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                        {!selectedWorkerForAttendance ? (
                          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                            <UserCheck size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
                            <h4 style={{ fontSize: '1rem', fontWeight: 800, margin: 0 }}>No Worker Selected</h4>
                            <p style={{ fontSize: '0.8rem', marginTop: 4 }}>
                              Please select a worker from the list on the left to inspect their attendance history.
                            </p>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            {/* Selected Worker Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
                              <div>
                                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>
                                  Attendance Sheet: {selectedWorkerForAttendance.first_name || selectedWorkerForAttendance.username}
                                </h2>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                                  Work Specialty: <strong style={{ textTransform: 'capitalize' }}>{selectedWorkerForAttendance.category}</strong>
                                </p>
                              </div>
                              
                              <span style={{ 
                                padding: '4px 12px',
                                borderRadius: 12,
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                backgroundColor: (selectedWorkerForAttendance.category === 'cleaning' || selectedWorkerForAttendance.category === 'gardener' || selectedWorkerForAttendance.category === 'gardening') ? 'rgba(16, 185, 129, 0.15)' : 'rgba(99, 102, 241, 0.15)',
                                color: (selectedWorkerForAttendance.category === 'cleaning' || selectedWorkerForAttendance.category === 'gardener' || selectedWorkerForAttendance.category === 'gardening') ? 'rgb(16, 185, 129)' : 'rgb(99, 102, 241)'
                              }}>
                                {(selectedWorkerForAttendance.category === 'cleaning' || selectedWorkerForAttendance.category === 'gardener' || selectedWorkerForAttendance.category === 'gardening') ? '🛠️ REGULAR STAFF' : '🔧 TECHNICAL SPECIALIST'}
                              </span>
                            </div>

                            {/* Attendance Statistics Cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                              <div style={{ padding: 16, backgroundColor: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Days Present</div>
                                <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--success)', margin: '4px 0 0 0' }}>
                                  {workerAttendanceList.filter(r => r.status === 'present').length}
                                </h3>
                              </div>
                              <div style={{ padding: 16, backgroundColor: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Late Arrivals</div>
                                <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--warning)', margin: '4px 0 0 0' }}>
                                  {workerAttendanceList.filter(r => r.status === 'late').length}
                                </h3>
                              </div>
                              <div style={{ padding: 16, backgroundColor: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Leaves Declared</div>
                                <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--danger)', margin: '4px 0 0 0' }}>
                                  {workerAttendanceList.filter(r => r.status === 'leave').length}
                                </h3>
                              </div>
                              <div style={{ padding: 16, backgroundColor: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Covered Shifts</div>
                                <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--accent-violet)', margin: '4px 0 0 0' }}>
                                  {workerAttendanceList.filter(r => r.status === 'covered_duty').length}
                                </h3>
                              </div>
                            </div>

                            {/* Attendance History Table */}
                            <div>
                              <h4 style={{ fontSize: '0.9rem', fontWeight: 800, marginBottom: 12 }}>Detailed July Logs</h4>
                              
                              {isLoadingWorkerAttendance ? (
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Loading attendance sheet...</p>
                              ) : workerAttendanceList.length === 0 ? (
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No attendance history logged for this worker.</p>
                              ) : (
                                <div style={{ overflowX: 'auto' }}>
                                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                                    <thead>
                                      <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                                        <th style={{ padding: 10 }}>Date</th>
                                        <th style={{ padding: 10 }}>Check In</th>
                                        <th style={{ padding: 10 }}>Check Out</th>
                                        <th style={{ padding: 10 }}>Status</th>
                                        <th style={{ padding: 10 }}>Notes & Late/Early Reason</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {workerAttendanceList.map(rec => (
                                        <tr key={rec.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                          <td style={{ padding: 10, fontWeight: 600 }}>{rec.date}</td>
                                          <td style={{ padding: 10 }}>{rec.check_in_time || '--'}</td>
                                          <td style={{ padding: 10 }}>{rec.check_out_time || '--'}</td>
                                          <td style={{ padding: 10 }}>
                                            <span className="badge" style={{ 
                                              padding: '2px 8px', 
                                              borderRadius: 4,
                                              fontSize: '0.7rem',
                                              fontWeight: 700,
                                              backgroundColor: rec.status === 'present' ? 'rgba(16, 185, 129, 0.1)' : 
                                                               rec.status === 'late' ? 'rgba(245, 158, 11, 0.1)' : 
                                                               rec.status === 'leave' ? 'rgba(239, 68, 68, 0.1)' : 
                                                               rec.status === 'covered_duty' ? 'rgba(139, 92, 246, 0.1)' : 'rgba(156, 163, 175, 0.1)',
                                              color: rec.status === 'present' ? 'rgb(16, 185, 129)' : 
                                                     rec.status === 'late' ? 'rgb(245, 158, 11)' : 
                                                     rec.status === 'leave' ? 'rgb(239, 68, 68)' : 
                                                     rec.status === 'covered_duty' ? 'rgb(139, 92, 246)' : 'var(--text-secondary)'
                                            }}>
                                              {rec.status === 'present' ? 'Present' : 
                                               rec.status === 'late' ? 'Late' : 
                                               rec.status === 'leave' ? 'On Leave' : 
                                               rec.status === 'covered_duty' ? 'Covered Duty' : 'Absent'}
                                            </span>
                                          </td>
                                          <td style={{ padding: 10, color: 'var(--text-secondary)' }}>
                                            {rec.check_in_reason && <div><strong>Late In:</strong> {rec.check_in_reason}</div>}
                                            {rec.check_out_reason && <div style={{ marginTop: 2 }}><strong>Early Out:</strong> {rec.check_out_reason}</div>}
                                            {rec.is_substitute_duty && (
                                              <div style={{ fontSize: '0.7rem', color: 'var(--accent-violet)', fontWeight: 600, marginTop: 2 }}>
                                                Covered duty for {rec.covered_for_username}
                                              </div>
                                            )}
                                            {!rec.check_in_reason && !rec.check_out_reason && !rec.is_substitute_duty && '--'}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 5.5: EVENT RECOMMENDATION & INTEREST INSIGHTS */}
              {activeTab === 'events_insights' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 24 }} className="animate-slide-up">
                  
                  {/* Left Column - Custom Chart & Statistics */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20, height: 'fit-content' }}>
                    <div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Resident Interests Distribution</h3>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        AI-aggregated breakdown of registered resident preferences
                      </p>
                    </div>

                    {/* Chart Container */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '16px 0', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)' }}>
                      {(() => {
                        const residents = approvedUsers.filter(u => u.role === 'resident');
                        const total = residents.length || 1;
                        
                        const counts = { wellness: 0, sports: 0, social: 0, tech: 0, kids: 0 };
                        residents.forEach(r => {
                          const interestsList = r.interests ? r.interests.split(',') : [];
                          interestsList.forEach(item => {
                            const key = item.trim().toLowerCase();
                            if (counts[key] !== undefined) {
                              counts[key]++;
                            }
                          });
                        });

                        const categories = [
                          { key: 'sports', label: 'Sports & Fitness', icon: '🎾', count: counts.sports, color: 'linear-gradient(90deg, #6366f1, #8b5cf6)' },
                          { key: 'wellness', label: 'Wellness & Health', icon: '🧘', count: counts.wellness, color: 'linear-gradient(90deg, #10b981, #059669)' },
                          { key: 'social', label: 'Social & Mixers', icon: '🍕', count: counts.social, color: 'linear-gradient(90deg, #f59e0b, #d97706)' },
                          { key: 'tech', label: 'Tech & Learning', icon: '💻', count: counts.tech, color: 'linear-gradient(90deg, #0ea5e9, #2563eb)' },
                          { key: 'kids', label: 'Kids & Family', icon: '🎨', count: counts.kids, color: 'linear-gradient(90deg, #ec4899, #e11d48)' }
                        ];

                        return categories.map(cat => {
                          const percentage = Math.round((cat.count / total) * 100);
                          return (
                            <div key={cat.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span>{cat.icon}</span>
                                  <span>{cat.label}</span>
                                </span>
                                <span style={{ color: 'var(--text-secondary)' }}>
                                  {cat.count} Residents ({percentage}%)
                                </span>
                              </div>
                              <div style={{ width: '100%', height: 10, backgroundColor: 'var(--bg-tertiary)', borderRadius: 5, overflow: 'hidden' }}>
                                <div style={{ 
                                  width: `${percentage}%`, 
                                  height: '100%', 
                                  background: cat.color, 
                                  borderRadius: 5,
                                  transition: 'width 0.8s ease-in-out'
                                }} />
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Right Column - Resident Directory */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Resident Interests Directory</h3>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          Browse active interests and facilities booking stats
                        </p>
                      </div>
                      
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Search Flat or Name..."
                        style={{ width: 180, height: 34, fontSize: '0.8rem' }}
                        id="residentInterestFilter"
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase();
                          const rows = document.querySelectorAll('.resident-interest-row');
                          rows.forEach(row => {
                            const name = row.getAttribute('data-name').toLowerCase();
                            const flat = row.getAttribute('data-flat').toLowerCase();
                            if (name.includes(val) || flat.includes(val)) {
                              row.style.display = '';
                            } else {
                              row.style.display = 'none';
                            }
                          });
                        }}
                      />
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                            <th style={{ padding: 12 }}>Resident Name</th>
                            <th style={{ padding: 12 }}>Flat No</th>
                            <th style={{ padding: 12 }}>Joined On</th>
                            <th style={{ padding: 12 }}>Bookings</th>
                            <th style={{ padding: 12 }}>Selected Interests</th>
                          </tr>
                        </thead>
                        <tbody>
                          {approvedUsers
                            .filter(u => u.role === 'resident')
                            .map(res => {
                              const bookingCount = bookings.filter(b => b.resident_name === res.username).length;
                              const interestList = res.interests ? res.interests.split(',').map(s => s.trim()) : [];
                              const joinDate = res.date_joined ? new Date(res.date_joined).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
                              return (
                                <tr 
                                  key={res.id} 
                                  className="resident-interest-row"
                                  data-name={res.username}
                                  data-flat={res.flat_number || ''}
                                  style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.85rem' }}
                                >
                                  <td style={{ padding: 12, fontWeight: 700 }}>{res.username}</td>
                                  <td style={{ padding: 12, fontWeight: 600 }}>Flat {res.flat_number || 'N/A'}</td>
                                  <td style={{ padding: 12, color: 'var(--text-secondary)' }}>{joinDate}</td>
                                  <td style={{ padding: 12 }}>
                                    <span className="badge badge-primary" style={{ padding: '2px 6px', fontSize: '0.65rem' }}>
                                      {bookingCount} Booked
                                    </span>
                                  </td>
                                  <td style={{ padding: 12 }}>
                                    {interestList.length === 0 ? (
                                      <span style={{ fontStyle: 'italic', color: 'var(--text-tertiary)' }}>No preferences set</span>
                                    ) : (
                                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                        {interestList.map(int => {
                                          let label = int;
                                          if (int === 'sports') label = 'Sports 🎾';
                                          if (int === 'wellness') label = 'Wellness 🧘';
                                          if (int === 'social') label = 'Social 🍕';
                                          if (int === 'tech') label = 'Tech 💻';
                                          if (int === 'kids') label = 'Kids 🎨';
                                          return (
                                            <span 
                                              key={int} 
                                              style={{ 
                                                fontSize: '0.65rem', 
                                                padding: '2px 6px', 
                                                borderRadius: 4, 
                                                backgroundColor: 'var(--primary-glow)', 
                                                color: 'var(--primary)',
                                                fontWeight: 700,
                                                textTransform: 'capitalize'
                                              }}
                                            >
                                              {label}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 6: AMENITY BOOKINGS */}
              {activeTab === 'bookings' && (
                <div className="glass-panel" style={{ padding: 30 }}>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 20 }}>Amenity Bookings Log</h2>
                  
                  {/* Monthly Review Analytics Dashboard */}
                  {(() => {
                    const monthBookings = bookings.filter(b => b.booking_date && b.booking_date.startsWith(analyticsMonth));
                    const totalMonth = monthBookings.length || 1;
                    
                    const counts = { gym: 0, clubhouse: 0, swimming_pool: 0, tennis_court: 0 };
                    monthBookings.forEach(b => {
                      if (counts[b.amenity_name] !== undefined) {
                        counts[b.amenity_name]++;
                      }
                    });
                    
                    let maxKey = 'gym';
                    let maxVal = -1;
                    Object.entries(counts).forEach(([k, v]) => {
                      if (v > maxVal) {
                        maxVal = v;
                        maxKey = k;
                      }
                    });
                    
                    const amenityLabels = {
                      gym: { label: 'Gymnasium', icon: '🏋️', color: 'linear-gradient(90deg, #6366f1, #8b5cf6)' },
                      clubhouse: { label: 'Clubhouse Hall', icon: '🏛️', color: 'linear-gradient(90deg, #f59e0b, #d97706)' },
                      swimming_pool: { label: 'Swimming Pool', icon: '🏊', color: 'linear-gradient(90deg, #10b981, #059669)' },
                      tennis_court: { label: 'Tennis Court', icon: '🎾', color: 'linear-gradient(90deg, #0ea5e9, #2563eb)' }
                    };
                    
                    const popularName = amenityLabels[maxKey]?.label || maxKey;
                    const popularIcon = amenityLabels[maxKey]?.icon || '🔥';

                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginBottom: 30 }}>
                        {/* Summary Cards */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                          
                          {/* Card 1: Month selector */}
                          <div className="glass-panel" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 16, backgroundColor: 'rgba(255,255,255,0.03)' }}>
                            <div style={{ padding: 10, borderRadius: 8, backgroundColor: 'var(--primary-glow)', color: 'var(--primary)', fontSize: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              📅
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Review Month</span>
                              <select
                                className="form-control"
                                value={analyticsMonth}
                                onChange={(e) => setAnalyticsMonth(e.target.value)}
                                style={{ height: 32, fontSize: '0.8rem', padding: '0 8px', width: '100%' }}
                              >
                                <option value="2026-07">July 2026</option>
                                <option value="2026-08">August 2026</option>
                              </select>
                            </div>
                          </div>

                          {/* Card 2: Total Reservations */}
                          <div className="glass-panel" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 16, backgroundColor: 'rgba(255,255,255,0.03)' }}>
                            <div style={{ padding: 10, borderRadius: 8, backgroundColor: 'rgba(16,185,129,0.1)', color: 'var(--success)', fontSize: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              📝
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Total Month Bookings</span>
                              <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>{monthBookings.length} Bookings</span>
                            </div>
                          </div>

                          {/* Card 3: Most Popular Facility */}
                          <div className="glass-panel" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 16, backgroundColor: 'rgba(255,255,255,0.03)' }}>
                            <div style={{ padding: 10, borderRadius: 8, backgroundColor: 'rgba(245,158,11,0.1)', color: 'var(--accent)', fontSize: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {popularIcon}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Most Utilized Amenity</span>
                              <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>{popularName}</span>
                            </div>
                          </div>

                        </div>

                        {/* Amenities Usage Progress Bars */}
                        <div className="glass-panel" style={{ padding: 20, backgroundColor: 'rgba(255,255,255,0.02)' }}>
                          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 16 }}>Facility Monthly Usage Review</h3>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {Object.entries(counts).map(([key, count]) => {
                              const pct = Math.round((count / totalMonth) * 100) || 0;
                              const meta = amenityLabels[key];
                              return (
                                <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                      <span>{meta.icon}</span>
                                      <span style={{ textTransform: 'capitalize' }}>{meta.label}</span>
                                    </span>
                                    <span style={{ color: 'var(--text-secondary)' }}>
                                      {count} Bookings ({pct}%)
                                    </span>
                                  </div>
                                  <div style={{ width: '100%', height: 8, backgroundColor: 'var(--bg-tertiary)', borderRadius: 4, overflow: 'hidden' }}>
                                    <div style={{ 
                                      width: `${pct}%`, 
                                      height: '100%', 
                                      background: meta.color, 
                                      borderRadius: 4,
                                      transition: 'width 0.8s ease-in-out'
                                    }} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })()}                </div>
              )}



            </div>
          )}
        </main>
      </div>

      {/* Resident Details Modal */}
      {showResidentModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(6px)'
        }}>
          <div className="glass-panel" style={{
            width: '90%',
            maxWidth: 800,
            maxHeight: '80vh',
            overflowY: 'auto',
            padding: 30,
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Registered Residents List</h3>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowResidentModal(false)}
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                Close
              </button>
            </div>
            
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    <th style={{ padding: 12 }}>Username</th>
                    <th style={{ padding: 12 }}>Email</th>
                    <th style={{ padding: 12 }}>Phone</th>
                    <th style={{ padding: 12 }}>Unit/Flat</th>
                    <th style={{ padding: 12 }}>Joined On</th>
                    <th style={{ padding: 12, textAlign: 'center' }}>Family Members</th>
                  </tr>
                </thead>
                <tbody>
                  {approvedUsers
                    .filter(u => u.role === 'resident')
                    .map(resUser => {
                      const joinDate = resUser.date_joined ? new Date(resUser.date_joined).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
                      return (
                        <tr key={resUser.id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                          <td style={{ padding: 12, fontWeight: 700 }}>{resUser.username}</td>
                          <td style={{ padding: 12 }}>{resUser.email}</td>
                          <td style={{ padding: 12 }}>{resUser.phone_number || 'N/A'}</td>
                          <td style={{ padding: 12, fontWeight: 600 }}>{resUser.flat_number || 'N/A'}</td>
                          <td style={{ padding: 12, color: 'var(--text-secondary)' }}>{joinDate}</td>
                          <td style={{ padding: 12, textAlign: 'center', fontWeight: 700 }}>{resUser.family_members || 1}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Visitor Details Modal */}
      {showVisitorModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(6px)'
        }}>
          <div className="glass-panel" style={{
            width: '90%',
            maxWidth: 800,
            maxHeight: '80vh',
            overflowY: 'auto',
            padding: 30,
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Guests Inside Society Today</h3>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowVisitorModal(false)}
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                Close
              </button>
            </div>
            
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    <th style={{ padding: 12 }}>Guest Name</th>
                    <th style={{ padding: 12 }}>Phone</th>
                    <th style={{ padding: 12 }}>Flat No</th>
                    <th style={{ padding: 12 }}>Vehicle</th>
                    <th style={{ padding: 12 }}>Purpose</th>
                    <th style={{ padding: 12 }}>Check-In Time</th>
                    <th style={{ padding: 12 }}>Entry Type</th>
                  </tr>
                </thead>
                <tbody>
                  {visitors
                    .filter(v => v.status === 'inside')
                    .map(guest => (
                      <tr key={guest.id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                        <td style={{ padding: 12, fontWeight: 700 }}>{guest.name}</td>
                        <td style={{ padding: 12 }}>{guest.phone}</td>
                        <td style={{ padding: 12, fontWeight: 600 }}>{guest.flat_number}</td>
                        <td style={{ padding: 12, fontFamily: 'monospace' }}>{guest.vehicle_number || 'None'}</td>
                        <td style={{ padding: 12 }}>{guest.purpose}</td>
                        <td style={{ padding: 12, fontSize: '0.8rem' }}>{new Date(guest.check_in_time).toLocaleString()}</td>
                        <td style={{ padding: 12 }}>
                          <span className={`badge badge-${guest.is_pre_approved ? 'primary' : 'secondary'}`} style={{ fontSize: '0.65rem' }}>
                            {guest.is_pre_approved ? 'Pre-Approved' : 'Manual Entry'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  {visitors.filter(v => v.status === 'inside').length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No guests are currently inside the premises.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* AI Audit Report Modal */}
      {showAuditReportModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: 999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(6px)'
        }}>
          <div className="glass-panel animate-slide-up" style={{
            width: '90%',
            maxWidth: 680,
            maxHeight: '80vh',
            overflowY: 'auto',
            padding: 30,
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={22} style={{ color: 'var(--primary)' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>AI Penalty Audit Report</h3>
              </div>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowAuditReportModal(false)}
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                Dismiss Report
              </button>
            </div>

            {auditReportResults.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: '2.5rem' }}>✅</span>
                <h4 style={{ fontWeight: 800 }}>Society Compliance Met</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: 400 }}>
                  All resident maintenance records are currently in compliance. No new overdue bills were detected, and no penalties were generated.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  The AI Compliance Engine evaluated overdue dues and auto-applied penalties to <strong>{auditReportResults.length}</strong> flat(s):
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {auditReportResults.map((res, index) => (
                    <div 
                      key={index} 
                      style={{ 
                        padding: 16, 
                        borderRadius: 8, 
                        border: '1px solid var(--danger-border, var(--border-color))',
                        backgroundColor: 'rgba(239, 68, 68, 0.03)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>Flat {res.flat} ({res.resident})</span>
                        <span className="badge badge-danger" style={{ fontSize: '0.75rem', padding: '4px 8px' }}>
                          Penalty: ${parseFloat(res.penalty).toFixed(2)}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic', margin: 0, paddingLeft: 10, borderLeft: '2px solid #ef4444' }}>
                        <strong>AI Reason:</strong> {res.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Assign Technician Modal */}
      {isAssignModalOpen && activeAssignTicket && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(6px)'
        }}>
          <div className="glass-panel animate-slide-up" style={{
            width: '90%',
            maxWidth: 480,
            padding: 30,
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Assign Technician</h3>
              <button 
                className="btn btn-secondary" 
                onClick={() => {
                  setIsAssignModalOpen(false);
                  setActiveAssignTicket(null);
                }}
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                Cancel
              </button>
            </div>

            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 4 }}>{activeAssignTicket.title}</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <strong>Unit:</strong> Flat {activeAssignTicket.resident_flat} | <strong>Category:</strong> <span style={{ textTransform: 'capitalize' }}>{activeAssignTicket.category}</span>
              </p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 8, fontStyle: 'italic', backgroundColor: 'var(--bg-tertiary)', padding: 10, borderRadius: 6 }}>
                "{activeAssignTicket.description}"
              </p>
            </div>

             <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label className="form-label" style={{ fontWeight: 700 }}>Select Specialized Technician:</label>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 220, overflowY: 'auto', paddingRight: 4 }}>
                {loadingWorkers ? (
                  <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-secondary)' }}>
                    <span>Loading category workers...</span>
                  </div>
                ) : categoryWorkers.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-secondary)' }}>
                    <span>No workers registered in this category.</span>
                  </div>
                ) : (
                  categoryWorkers.map((worker) => {
                    const isSelected = selectedWorkerId === worker.id;
                    return (
                      <div 
                        key={worker.id}
                        onClick={() => {
                          setSelectedWorkerId(worker.id);
                          setSelectedTechnician(worker.username);
                        }}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '12px 16px',
                          borderRadius: 8,
                          border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                          cursor: 'pointer',
                          backgroundColor: isSelected ? 'var(--primary-glow)' : 'transparent',
                          transition: 'all 0.2s'
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{worker.username}</span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                            Category: {worker.category}
                          </span>
                        </div>
                        <span 
                          className="badge badge-secondary"
                          style={{ fontSize: '0.7rem' }}
                        >
                          Leaves: {worker.leaves_taken} taken
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <button
              onClick={async () => {
                if (!selectedWorkerId) return;
                try {
                  await handleUpdateTicket(activeAssignTicket.id, { 
                    assigned_worker: selectedWorkerId,
                    assigned_to: selectedTechnician,
                    status: 'pending'
                  });
                  setIsAssignModalOpen(false);
                  setActiveAssignTicket(null);
                } catch (err) {
                  showToast("Assignment failed.", "error");
                }
              }}
              disabled={!selectedWorkerId}
              className="btn btn-primary"
              style={{ 
                height: 42, 
                background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))',
                fontWeight: 700
              }}
            >
              Confirm Assignment
            </button>
          </div>
        </div>
      )}

      {/* AI Compliance Audit Hub Modal */}
      {showAuditHubModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: 998,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(6px)'
        }}>
          <div className="glass-panel animate-slide-up" style={{
            width: '90%',
            maxWidth: 680,
            maxHeight: '85vh',
            overflowY: 'auto',
            padding: 30,
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={22} style={{ color: 'var(--primary)' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>AI Compliance Audit Hub</h3>
              </div>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowAuditHubModal(false)}
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                Close Hub
              </button>
            </div>

            {auditPendingBills.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: '3rem' }}>🎉</span>
                <h4 style={{ fontWeight: 800 }}>All Flats Compliant!</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: 400 }}>
                  There are no flats with unpaid maintenance dues past their due date. AI compliance audits are not required at this time.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                    The following <strong>{auditPendingBills.length} flat(s)</strong> have unpaid dues past their grace period and are eligible for AI penalty audits:
                  </p>
                  
                  <button 
                    onClick={handleTriggerAllAudit}
                    disabled={isAuditing}
                    className="btn btn-primary animate-hover"
                    style={{ 
                      fontSize: '0.8rem',
                      height: 36,
                      background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <Sparkles size={14} /> Trigger Penalty for All
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {auditPendingBills.map(bill => (
                    <div 
                      key={bill.id} 
                      style={{ 
                        padding: 16, 
                        borderRadius: 8, 
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-tertiary)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12
                      }}
                    >
                      <div>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem', display: 'block' }}>Flat {bill.flat} ({bill.resident})</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          Month: {bill.billing_month} | Dues: ${parseFloat(bill.amount).toFixed(2)} | Due: {new Date(bill.due_date).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <button 
                        onClick={() => handleTriggerSingleAudit(bill.id)}
                        disabled={isAuditingSingle === bill.id}
                        className="btn btn-secondary animate-hover"
                        style={{ 
                          fontSize: '0.75rem', 
                          height: 32,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          borderColor: 'var(--primary)',
                          color: 'var(--primary)'
                        }}
                      >
                        {isAuditingSingle === bill.id ? (
                          <>
                            <Sparkles size={12} className="animate-spin" /> Processing...
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} /> Trigger Penalty
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Vehicle Rejection Modal */}
      {isRejectModalOpen && rejectingVehicle && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(6px)'
        }}>
          <div className="glass-panel animate-slide-up" style={{
            width: '90%',
            maxWidth: 480,
            padding: 30,
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Reject Vehicle Registration</h3>
              <button 
                className="btn btn-secondary" 
                onClick={() => {
                  setIsRejectModalOpen(false);
                  setRejectingVehicle(null);
                }}
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                Cancel
              </button>
            </div>

            <div>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 4 }}>
                {rejectingVehicle.brand_model} ({rejectingVehicle.license_plate})
              </h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <strong>Resident Flat:</strong> Flat {rejectingVehicle.resident_flat}
              </p>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontWeight: 700, marginBottom: 8, display: 'block' }}>
                Select Rejection Reason (Professional Suggested Reasons Only)
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {getAvailableRejectionReasons(rejectingVehicle).map((reason, idx) => (
                  <label 
                    key={idx} 
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: 12,
                      borderRadius: 8,
                      border: selectedRejectionReason === reason ? '2px solid var(--danger)' : '1px solid var(--border-color)',
                      backgroundColor: selectedRejectionReason === reason ? 'rgba(239, 68, 68, 0.05)' : 'var(--bg-secondary)',
                      cursor: 'pointer',
                      fontSize: '0.825rem',
                      fontWeight: selectedRejectionReason === reason ? 700 : 500,
                      transition: 'all 0.2s',
                      textAlign: 'left'
                    }}
                  >
                    <input 
                      type="radio" 
                      name="rejectionReason"
                      value={reason}
                      checked={selectedRejectionReason === reason}
                      onChange={(e) => setSelectedRejectionReason(e.target.value)}
                      style={{ marginTop: 2, accentColor: 'var(--danger)' }}
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, borderTop: '1px solid var(--border-color)', paddingTop: 20 }}>
              <button 
                onClick={() => handleRejectVehicle(rejectingVehicle.id, selectedRejectionReason)}
                className="btn btn-danger"
                style={{ flex: 1, height: 40, background: 'var(--danger)', color: 'white', fontWeight: 700 }}
              >
                Confirm Rejection
              </button>
              <button 
                onClick={() => {
                  setIsRejectModalOpen(false);
                  setRejectingVehicle(null);
                }}
                className="btn btn-secondary"
                style={{ flex: 1, height: 40 }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Tasks Modal */}
      {reassignModalOpen && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1100,
          padding: 20
        }}>
          <div className="glass-panel" style={{
            width: '100%',
            maxWidth: 550,
            padding: 30,
            borderRadius: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            backgroundColor: 'var(--bg-primary)',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
            border: '1px solid var(--border-color)',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{ color: 'var(--primary)' }}>🔄</span> Reassign Pending Tasks
              </h2>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>
                <strong>{approvingLeaveWorker}</strong> is now on leave. Reassign their pending tasks to available technicians of the same category.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {tasksToReassign.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--success)' }}>
                  <p style={{ fontWeight: 700, fontSize: '0.95rem', margin: 0 }}>All tasks successfully reassigned!</p>
                </div>
              ) : (
                tasksToReassign.map((task) => {
                  const autoSuggest = substituteSuggestions[0];
                  return (
                    <div 
                      key={task.id} 
                      style={{ 
                        padding: 16, 
                        border: '1px solid var(--border-color)', 
                        borderRadius: 12, 
                        backgroundColor: 'var(--bg-secondary)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                            #{task.id} - {task.title}
                          </span>
                          <span className={`badge badge-${task.priority === 'urgent' ? 'danger' : (task.priority === 'high' ? 'warning' : 'primary')}`} style={{ fontSize: '0.65rem' }}>
                            {task.priority}
                          </span>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                          Flat: {task.resident_flat} | Status: <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{task.status}</span>
                        </p>
                      </div>

                      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
                        {substituteSuggestions.length === 0 ? (
                          <span style={{ fontSize: '0.75rem', color: 'var(--accent-red)', fontWeight: 600 }}>
                            ⚠️ No other available workers found in this category.
                          </span>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              Auto-Suggested Substitute: <strong style={{ color: 'var(--primary)' }}>{autoSuggest.username}</strong> ({autoSuggest.active_tasks_count} active tasks)
                            </div>
                            
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              <button
                                onClick={async () => {
                                  try {
                                    await maintenanceAPI.update(task.id, { assigned_worker: autoSuggest.id });
                                    showToast(`Reassigned to ${autoSuggest.username}!`, "success");
                                    setTasksToReassign(prev => prev.filter(t => t.id !== task.id));
                                  } catch (err) {
                                    showToast("Failed to reassign task.", "error");
                                  }
                                }}
                                className="btn btn-primary"
                                style={{ padding: '6px 12px', fontSize: '0.7rem', fontWeight: 700 }}
                              >
                                Assign {autoSuggest.username} (Suggest)
                              </button>
                              
                              {substituteSuggestions.slice(1).map((sub) => (
                                <button
                                  key={sub.id}
                                  onClick={async () => {
                                    try {
                                      await maintenanceAPI.update(task.id, { assigned_worker: sub.id });
                                      showToast(`Reassigned to ${sub.username}!`, "success");
                                      setTasksToReassign(prev => prev.filter(t => t.id !== task.id));
                                    } catch (err) {
                                      showToast("Failed to reassign task.", "error");
                                    }
                                  }}
                                  className="btn btn-secondary"
                                  style={{ padding: '6px 12px', fontSize: '0.7rem', fontWeight: 600 }}
                                >
                                  Assign {sub.username} ({sub.active_tasks_count} tasks)
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
              <button 
                onClick={() => {
                  setReassignModalOpen(false);
                  fetchData();
                }} 
                className="btn btn-primary" 
                style={{ height: 42, padding: '0 24px', fontWeight: 700 }}
              >
                Close & Finish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
