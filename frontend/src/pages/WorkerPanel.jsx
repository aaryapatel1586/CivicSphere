import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { 
  maintenanceAPI, 
  workerAPI,
  workerAttendanceAPI
} from '../services/api';
import { 
  LogOut, CheckCircle, Clock, AlertCircle, FileText, Camera, Key, Lock, 
  Phone, UserCheck, Check, Calendar, Plus, ChevronRight, X, Briefcase, Settings
} from 'lucide-react';

const WorkerPanel = () => {
  const { user, logout, setUser } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useNotification();

  // Sidebar navigation state
  const [sidebarTab, setSidebarTab] = useState(
    (user?.category === 'cleaning' || user?.category === 'gardener' || user?.category === 'gardening') 
      ? 'attendance' 
      : 'overview'
  );

  // Tasks states
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('active'); // 'active', 'completed'
  const [selectedTask, setSelectedTask] = useState(null);
  const [completionNote, setCompletionNote] = useState('');
  const [completionFile, setCompletionFile] = useState(null);
  const [isSubmittingCompletion, setIsSubmittingCompletion] = useState(false);

  // Leaves states
  const [leaves, setLeaves] = useState([]);
  const [leaveDate, setLeaveDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('Medical Emergency');
  const [customReason, setCustomReason] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);

  // Profile states
  const [profileUsername, setProfileUsername] = useState(user?.username || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Attendance states
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [showLateCheckInModal, setShowLateCheckInModal] = useState(false);
  const [lateCheckInReason, setLateCheckInReason] = useState('Traffic delay');
  const [showEarlyCheckOutModal, setShowEarlyCheckOutModal] = useState(false);
  const [earlyCheckOutReason, setEarlyCheckOutReason] = useState('Completed assigned duties');

  useEffect(() => {
    if (sidebarTab === 'profile' && user) {
      setProfileUsername(user.username || '');
      setProfileEmail(user.email || '');
      setPhone(user.phone_number || '');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [sidebarTab, user]);

  // Pre-suggested leave reasons
  const suggestedReasons = [
    "Medical Emergency",
    "Sick Leave",
    "Family Event / Ceremony",
    "Personal Work",
    "Vacation / Travel",
    "Other (Fill Below)"
  ];

  useEffect(() => {
    fetchTasks();
    fetchLeaves();
    fetchAttendance();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await maintenanceAPI.getAll();
      setTasks(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error loading tasks:", err);
      showToast("Failed to load maintenance tasks.", "error");
    }
  };

  const fetchLeaves = async () => {
    try {
      const res = await workerAPI.getLeaves();
      setLeaves(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error loading leaves:", err);
    }
  };

  const isRegularStaff = () => {
    return user?.category === 'cleaning' || user?.category === 'gardener' || user?.category === 'gardening';
  };

  const checkLateStatus = () => {
    if (!isRegularStaff()) return false;
    const now = new Date();
    const hrs = now.getHours();
    const mins = now.getMinutes();
    if (hrs > 8 || (hrs === 8 && mins > 15)) {
      return true;
    }
    return false;
  };

  const checkEarlyCheckOutStatus = () => {
    if (!isRegularStaff()) return false;
    const now = new Date();
    const hrs = now.getHours();
    const mins = now.getMinutes();
    if (hrs < 19 || (hrs === 19 && mins < 45)) {
      return true;
    }
    return false;
  };

  const fetchAttendance = async () => {
    try {
      const res = await workerAttendanceAPI.getHistory();
      setAttendanceHistory(res.data);
      
      const todayStr = new Date().toISOString().split('T')[0];
      const todayRecord = res.data.find(rec => rec.date === todayStr);
      setTodayAttendance(todayRecord || null);
    } catch (err) {
      console.error("Error fetching worker attendance history:", err);
    }
  };

  const handleAttendanceCheckIn = async (e) => {
    if (e) e.preventDefault();
    if (checkLateStatus() && !showLateCheckInModal) {
      setShowLateCheckInModal(true);
      return;
    }
    
    setIsCheckingIn(true);
    try {
      const res = await workerAttendanceAPI.checkIn(lateCheckInReason);
      setTodayAttendance(res.data);
      setShowLateCheckInModal(false);
      showToast("Checked in successfully!", "success");
      fetchAttendance();
    } catch (err) {
      const errMsg = err.response?.data?.error || "Failed to check in.";
      showToast(errMsg, "error");
    }
    setIsCheckingIn(false);
  };

  const handleAttendanceCheckOut = async (e) => {
    if (e) e.preventDefault();
    if (checkEarlyCheckOutStatus() && !showEarlyCheckOutModal) {
      setShowEarlyCheckOutModal(true);
      return;
    }
    
    setIsCheckingIn(true);
    try {
      const res = await workerAttendanceAPI.checkOut(earlyCheckOutReason);
      setTodayAttendance(res.data);
      setShowEarlyCheckOutModal(false);
      showToast("Checked out successfully!", "success");
      fetchAttendance();
    } catch (err) {
      const errMsg = err.response?.data?.error || "Failed to check out.";
      showToast(errMsg, "error");
    }
    setIsCheckingIn(false);
  };

  // Task workflow handlers
  const handleAcceptTask = async (taskId) => {
    try {
      await maintenanceAPI.accept(taskId);
      showToast("Task Accepted! Resident has been notified.", "success");
      fetchTasks();
      if (selectedTask?.id === taskId) {
        setSelectedTask(prev => ({ ...prev, status: 'accepted' }));
      }
    } catch (err) {
      console.error("Error accepting task:", err);
      showToast("Failed to accept task.", "error");
    }
  };

  const handleStartTask = async (taskId) => {
    try {
      await maintenanceAPI.start(taskId);
      showToast("Task set to In Progress.", "success");
      fetchTasks();
      if (selectedTask?.id === taskId) {
        setSelectedTask(prev => ({ ...prev, status: 'in_progress' }));
      }
    } catch (err) {
      showToast("Failed to update status to In Progress.", "error");
    }
  };

  const handleCompleteTask = async (e) => {
    e.preventDefault();
    if (!completionNote.trim()) {
      showToast("Please enter a completion note.", "warning");
      return;
    }
    setIsSubmittingCompletion(true);
    try {
      const formData = new FormData();
      formData.append('completion_note', completionNote.trim());
      if (completionFile) {
        formData.append('completion_attachment', completionFile);
      }

      await maintenanceAPI.complete(selectedTask.id, formData);
      showToast("Task completed successfully! Resident and Admin notified.", "success");
      setCompletionNote('');
      setCompletionFile(null);
      setSelectedTask(null);
      fetchTasks();
    } catch (err) {
      showToast("Failed to complete task.", "error");
    }
    setIsSubmittingCompletion(false);
  };

  // Leaves handler
  const handleRequestLeave = async (e) => {
    e.preventDefault();
    if (!leaveDate) {
      showToast("Please pick a leave date.", "warning");
      return;
    }
    const finalReason = leaveReason === "Other (Fill Below)" ? customReason : leaveReason;
    if (!finalReason.trim()) {
      showToast("Please specify a reason.", "warning");
      return;
    }

    setIsSubmittingLeave(true);
    try {
      await workerAPI.requestLeave({
        leave_date: leaveDate,
        return_date: returnDate || leaveDate,
        reason: finalReason
      });
      setLeaveDate('');
      setReturnDate('');
      setCustomReason('');
      fetchLeaves();
    } catch (err) {
      showToast("Failed to submit leave request.", "error");
    }
    setIsSubmittingLeave(false);
  };

  // Profile update handler
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }
    setIsUpdatingProfile(true);
    try {
      const payload = {
        username: profileUsername,
        email: profileEmail,
        phone_number: phone
      };
      if (newPassword) payload.password = newPassword;
      const res = await workerAPI.updateProfile(payload);
      if (res.data.success) {
        setUser(res.data.user);
        sessionStorage.setItem('civicsphere-user', JSON.stringify(res.data.user));
        showToast("Profile updated successfully!", "success");
        setNewPassword('');
        setConfirmPassword('');
      } else {
        showToast(res.data.error || "Failed to update profile.", "error");
      }
    } catch (err) {
      const errMsg = err.response?.data?.error || err.response?.data?.non_field_errors?.[0] || "Failed to update profile.";
      showToast(errMsg, "error");
    }
    setIsUpdatingProfile(false);
  };
  
  // Computed Task Lists
  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const inProgressTasks = tasks.filter(t => t.status === 'accepted' || t.status === 'in_progress');
  const completedTasks = tasks.filter(t => t.status === 'resolved');
  
  // Today's work: task created or updated today
  const todayStr = new Date().toDateString();
  const todayTasks = tasks.filter(t => new Date(t.created_at).toDateString() === todayStr);

  return (
    <div className="dashboard-grid" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      {/* Left Sidebar */}
      <aside className="sidebar glass-panel" style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'space-between',
        height: '100vh',
        position: 'sticky',
        top: 0,
        padding: '30px 20px',
        borderWidth: '0 1px 0 0'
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
              <Briefcase size={24} />
            </div>
            <div>
              <span style={{ fontSize: '1.1rem', fontWeight: 800, fontFamily: 'var(--font-heading)', display: 'block' }}>
                CivicSphere
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'capitalize', fontWeight: 600 }}>
                {isRegularStaff() ? '🛠️ Regular Staff' : '🔧 Technical Specialist'} ({user?.category})
              </span>
            </div>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { id: 'overview', label: 'Work Orders', icon: <Briefcase size={18} />, badge: pendingTasks.length + inProgressTasks.length },
              { id: 'leaves', label: 'Leave Requests', icon: <Calendar size={18} /> },
              { id: 'attendance', label: 'My Attendance', icon: <UserCheck size={18} /> },
              { id: 'profile', label: 'Profile Settings', icon: <Key size={18} /> },
            ].filter(tab => !isRegularStaff() || tab.id !== 'overview').map(tab => (
              <button
                key={tab.id}
                onClick={() => setSidebarTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  background: sidebarTab === tab.id ? 'var(--primary-glow)' : 'transparent',
                  color: sidebarTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  textAlign: 'left',
                  transition: 'all 0.2s',
                  width: '100%'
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
          zIndex: 90
        }}>
          <div>
            <h1 style={{ fontSize: '1.2rem', fontWeight: 800, textTransform: 'capitalize' }}>
              {sidebarTab === 'overview' ? 'Work Dashboard' : sidebarTab === 'leaves' ? 'Leave Management' : 'Profile Settings'}
            </h1>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>Logged in as {user?.first_name || user?.username} ({user?.category})</span>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '2px 8px',
                borderRadius: 12,
                fontSize: '0.65rem',
                fontWeight: 800,
                backgroundColor: isRegularStaff() 
                  ? 'rgba(16, 185, 129, 0.15)' 
                  : 'rgba(99, 102, 241, 0.15)',
                color: isRegularStaff() 
                  ? 'rgb(16, 185, 129)' 
                  : 'rgb(99, 102, 241)',
                border: isRegularStaff()
                  ? '1px solid rgba(16, 185, 129, 0.3)'
                  : '1px solid rgba(99, 102, 241, 0.3)'
              }}>
                {isRegularStaff() ? '📋 REGULAR STAFF' : '🛠️ TECHNICAL SUPPORT'}
              </span>
            </p>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', fontWeight: 600 }}>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
        </header>

        {/* Content Body */}
        <div style={{ padding: 40, flex: 1 }}>
          
          {/* Attendance Action Banner */}
          <div className="glass-panel" style={{ 
            padding: '16px 24px', 
            marginBottom: 24, 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            background: 'linear-gradient(135deg, var(--primary-glow), rgba(99, 102, 241, 0.05))',
            borderColor: 'var(--border-color)',
            borderRadius: 12
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ 
                width: 42, 
                height: 42, 
                borderRadius: 10, 
                backgroundColor: todayAttendance ? (todayAttendance.check_out_time ? 'rgba(156, 163, 175, 0.15)' : 'rgba(16, 185, 129, 0.15)') : 'rgba(245, 158, 11, 0.15)',
                color: todayAttendance ? (todayAttendance.check_out_time ? 'var(--text-secondary)' : 'var(--success)') : 'var(--warning)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <UserCheck size={22} />
              </div>
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 800, margin: 0 }}>Gate Attendance Check Status</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                  {!todayAttendance && (
                    (!isRegularStaff() && pendingTasks.length === 0 && inProgressTasks.length === 0) ? (
                      <span>🔧 Technical Specialist: No work orders assigned for today. Attendance not required.</span>
                    ) : (
                      <span>🔴 Awaiting security gate check-in by guard.</span>
                    )
                  )}
                  {todayAttendance && !todayAttendance.check_out_time && (
                    <span>
                      🟢 Checked in at gate at <strong>{todayAttendance.check_in_time}</strong> | Status: <strong style={{ textTransform: 'capitalize' }}>{todayAttendance.status}</strong>
                    </span>
                  )}
                  {todayAttendance && todayAttendance.check_out_time && (
                    <span>
                      🔒 Checked out at gate at <strong>{todayAttendance.check_out_time}</strong> | Status: Completed
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div>
              {!todayAttendance && (
                <span className="badge badge-warning" style={{ padding: '6px 12px', borderRadius: 8, fontSize: '0.75rem', fontWeight: 700 }}>
                  {!isRegularStaff() && pendingTasks.length === 0 && inProgressTasks.length === 0 ? "Not Required" : "Not Checked In"}
                </span>
              )}
              {todayAttendance && !todayAttendance.check_out_time && (
                <span className="badge badge-success" style={{ padding: '6px 12px', borderRadius: 8, fontSize: '0.75rem', fontWeight: 700 }}>
                  Active Shift
                </span>
              )}
              {todayAttendance && todayAttendance.check_out_time && (
                <span className="badge badge-secondary" style={{ padding: '6px 12px', borderRadius: 8, fontSize: '0.75rem', fontWeight: 700 }}>
                  Shift Closed
                </span>
              )}
            </div>
          </div>
          
          {/* TAB 1: WORK ORDERS OVERVIEW */}
          {sidebarTab === 'overview' && (
            <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
              {/* Stats Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
                <div className="glass-panel text-center" style={{ padding: 24, borderRadius: 16 }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Assigned / Pending</span>
                  <h3 style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--warning)', marginTop: 8 }}>{pendingTasks.length}</h3>
                </div>
                <div className="glass-panel text-center" style={{ padding: 24, borderRadius: 16 }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>In Progress</span>
                  <h3 style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--primary)', marginTop: 8 }}>{inProgressTasks.length}</h3>
                </div>
                <div className="glass-panel text-center" style={{ padding: 24, borderRadius: 16 }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Completed Tasks</span>
                  <h3 style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--success)', marginTop: 8 }}>{completedTasks.length}</h3>
                </div>
                <div className="glass-panel text-center" style={{ padding: 24, borderRadius: 16 }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Today's Tasks</span>
                  <h3 style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--accent-violet)', marginTop: 8 }}>{todayTasks.length}</h3>
                </div>
              </div>

              {/* Tasks List */}
              <div className="glass-panel" style={{ padding: 30, borderRadius: 16, minHeight: 400 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: '1px solid var(--border-color)', paddingBottom: 15 }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Assigned Work Orders</h2>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button 
                      onClick={() => setActiveTab('active')} 
                      className={`btn ${activeTab === 'active' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ fontSize: '0.8rem', padding: '6px 12px' }}
                    >
                      Active ({pendingTasks.length + inProgressTasks.length})
                    </button>
                    <button 
                      onClick={() => setActiveTab('completed')} 
                      className={`btn ${activeTab === 'completed' ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ fontSize: '0.8rem', padding: '6px 12px' }}
                    >
                      Completed ({completedTasks.length})
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {(() => {
                    const filteredList = activeTab === 'active' 
                      ? tasks.filter(t => t.status !== 'resolved')
                      : tasks.filter(t => t.status === 'resolved');

                    if (filteredList.length === 0) {
                      return (
                        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)' }}>
                          <AlertCircle size={48} style={{ color: 'var(--text-tertiary)', marginBottom: 12 }} />
                          <p style={{ fontWeight: 600 }}>No work orders found.</p>
                        </div>
                      );
                    }

                    return filteredList.map(task => (
                      <div 
                        key={task.id} 
                        className="glass-panel animate-hover" 
                        style={{ 
                          padding: 18, 
                          borderRadius: 12, 
                          border: '1px solid var(--border-color)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Order #{task.id}</span>
                            <span className={`badge badge-${task.priority === 'urgent' || task.priority === 'high' ? 'danger' : 'warning'}`} style={{ fontSize: '0.65rem' }}>
                              {task.priority}
                            </span>
                            <span className="badge badge-primary" style={{ fontSize: '0.65rem', textTransform: 'capitalize' }}>
                              {task.category}
                            </span>
                          </div>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{task.title}</h4>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                            Unit Location: Flat {task.resident_flat}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span className={`badge badge-${task.status === 'in_progress' ? 'primary' : (task.status === 'accepted' ? 'success' : 'warning')}`} style={{ fontSize: '0.7rem' }}>
                            {task.status.replace('_', ' ')}
                          </span>
                          <button 
                            onClick={() => setSelectedTask(task)}
                            className="btn btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '0.75rem', fontWeight: 700 }}
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LEAVE REQUESTS */}
          {sidebarTab === 'leaves' && (
            <div className="animate-slide-up" style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 24 }}>
              {/* Form */}
              <div className="glass-panel" style={{ padding: 30, borderRadius: 16 }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calendar size={20} style={{ color: 'var(--primary)' }} /> Request Leave
                </h3>

                <div style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: 'var(--bg-secondary)', padding: '10px 14px', borderRadius: 8, marginBottom: 20, fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Leaves taken this month:</span>
                  <span style={{ fontWeight: 800, color: 'var(--primary)' }}>{leaves.filter(l => l.status === 'approved').length} / 3 Leaves limit</span>
                </div>

                <form onSubmit={handleRequestLeave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">From Date *</label>
                      <input 
                        type="date" 
                        className="form-control" 
                        required 
                        value={leaveDate}
                        onChange={(e) => {
                          setLeaveDate(e.target.value);
                          if (!returnDate || returnDate < e.target.value) {
                            setReturnDate(e.target.value);
                          }
                        }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Return Date *</label>
                      <input 
                        type="date" 
                        className="form-control" 
                        required 
                        value={returnDate}
                        min={leaveDate}
                        onChange={(e) => setReturnDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Reason *</label>
                    <select 
                      className="form-control" 
                      value={leaveReason}
                      onChange={(e) => setLeaveReason(e.target.value)}
                    >
                      {suggestedReasons.map((r, idx) => (
                        <option key={idx} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>

                  {leaveReason === "Other (Fill Below)" && (
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Reason Description *</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Enter emergency leave reason..."
                        required
                        value={customReason}
                        onChange={(e) => setCustomReason(e.target.value)}
                      />
                    </div>
                  )}

                  <button type="submit" disabled={isSubmittingLeave} className="btn btn-primary" style={{ width: '100%', height: 42 }}>
                    {isSubmittingLeave ? "Submitting..." : "Submit Leave Request"}
                  </button>
                </form>
              </div>

              {/* History */}
              <div className="glass-panel" style={{ padding: 30, borderRadius: 16, height: 'fit-content' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 15 }}>Request History</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 350, overflowY: 'auto', paddingRight: 4 }}>
                  {leaves.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--text-tertiary)' }}>No leave records found.</span>
                  ) : (
                    leaves.map((l, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: '0.85rem' }}>
                        <div>
                          <div style={{ fontWeight: 700 }}>
                            {l.leave_date === l.return_date || !l.return_date ? l.leave_date : `${l.leave_date} to ${l.return_date}`}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{l.reason}</div>
                          {l.status === 'rejected' && l.rejection_reason && (
                            <div style={{ 
                              fontSize: '0.75rem', 
                              color: 'var(--accent-red)', 
                              marginTop: 4, 
                              fontWeight: 600,
                              backgroundColor: 'rgba(239, 68, 68, 0.05)',
                              padding: '4px 8px',
                              borderRadius: 6,
                              borderLeft: '3px solid var(--accent-red)'
                            }}>
                              Rejection Reason: {l.rejection_reason}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                          <span className={`badge badge-${l.status === 'approved' ? 'success' : (l.status === 'rejected' ? 'danger' : 'warning')}`}>
                            {l.status}
                          </span>
                          <span style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)' }}>
                            {l.is_emergency ? 'Emergency' : 'Extra Request'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PROFILE SETTINGS */}
          {sidebarTab === 'profile' && (
            <div className="animate-slide-up" style={{ maxWidth: 600 }}>
              <div className="glass-panel" style={{ padding: 30, borderRadius: 16 }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Settings size={20} style={{ color: 'var(--accent-violet)' }} /> Edit Profile
                </h3>

                <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Username</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        required
                        value={profileUsername}
                        onChange={(e) => setProfileUsername(e.target.value)}
                      />
                    </div>
                    
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Email Address</label>
                      <input 
                        type="email" 
                        className="form-control" 
                        required
                        value={profileEmail}
                        onChange={(e) => setProfileEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Mobile Number</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">New Password (Optional)</label>
                      <input 
                        type="password" 
                        className="form-control" 
                        placeholder="Leave blank to keep current"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Confirm Password</label>
                      <input 
                        type="password" 
                        className="form-control" 
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        disabled={!newPassword}
                        required={!!newPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </div>

                  <button type="submit" disabled={isUpdatingProfile} className="btn btn-secondary" style={{ width: '100%', height: 42, marginTop: 10, fontWeight: 700 }}>
                    {isUpdatingProfile ? "Updating..." : "Save Profile Details"}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 4: MY ATTENDANCE */}
          {sidebarTab === 'attendance' && (
            <div className="glass-panel animate-slide-up" style={{ padding: 24 }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 16 }}>My Attendance Log History</h3>
              
              {attendanceHistory.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No attendance records found.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                        <th style={{ padding: 12 }}>Date</th>
                        <th style={{ padding: 12 }}>Check In</th>
                        <th style={{ padding: 12 }}>Check Out</th>
                        <th style={{ padding: 12 }}>Status</th>
                        <th style={{ padding: 12 }}>Notes / Reasons</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceHistory.map(rec => (
                        <tr key={rec.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td style={{ padding: 12, fontWeight: 600 }}>{rec.date}</td>
                          <td style={{ padding: 12, fontWeight: 500 }}>{rec.check_in_time || '--'}</td>
                          <td style={{ padding: 12, fontWeight: 500 }}>{rec.check_out_time || '--'}</td>
                          <td style={{ padding: 12 }}>
                            <span className="badge" style={{ 
                              padding: '4px 8px', 
                              borderRadius: 4,
                              fontSize: '0.75rem',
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
                          <td style={{ padding: 12, color: 'var(--text-secondary)' }}>
                            {rec.check_in_reason && <div><strong>Late In:</strong> {rec.check_in_reason}</div>}
                            {rec.check_out_reason && <div style={{ marginTop: 2 }}><strong>Early Out:</strong> {rec.check_out_reason}</div>}
                            {rec.is_substitute_duty && (
                              <div style={{ fontSize: '0.7rem', color: 'var(--accent-violet)', fontWeight: 600, marginTop: 2 }}>
                                Covered for {rec.covered_for_username}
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
          )}

        </div>
      </div>

      {/* Late Check-In Reason Modal */}
      {showLateCheckInModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
          backdropFilter: 'blur(4px)'
        }}>
          <div className="glass-panel" style={{ padding: 30, width: '100%', maxWidth: 450, borderRadius: 16 }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 10, color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 8 }}>
              ⚠️ Late Check-In Required
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              You are checking in past the official duty shift start time. Please select or write a reason.
            </p>
            <form onSubmit={handleAttendanceCheckIn} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Select Reason</label>
                <select 
                  className="form-control"
                  value={lateCheckInReason}
                  onChange={(e) => setLateCheckInReason(e.target.value)}
                >
                  <option value="Traffic delay">Traffic delay / transit jam</option>
                  <option value="Public transport issue">Public transport issue / bus delay</option>
                  <option value="Family emergency">Family emergency</option>
                  <option value="Medical delay">Medical appointment / checkup</option>
                  <option value="Bad weather">Heavy rain / adverse weather conditions</option>
                  <option value="Other">Other reason (Write below)</option>
                </select>
              </div>

              {lateCheckInReason === 'Other' && (
                <div className="form-group">
                  <label className="form-label">Specify Reason</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    required
                    placeholder="Please specify your reason..."
                    value={lateCheckInReason === 'Other' ? '' : lateCheckInReason}
                    onChange={(e) => setLateCheckInReason(e.target.value)}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 10 }}>
                <button 
                  type="button" 
                  onClick={() => setShowLateCheckInModal(false)} 
                  className="btn btn-secondary"
                  style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isCheckingIn}
                  className="btn btn-primary"
                  style={{ padding: '8px 16px', fontSize: '0.85rem', fontWeight: 700 }}
                >
                  {isCheckingIn ? "Submitting..." : "Submit Check-In"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Early Check-Out Reason Modal */}
      {showEarlyCheckOutModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
          backdropFilter: 'blur(4px)'
        }}>
          <div className="glass-panel" style={{ padding: 30, width: '100%', maxWidth: 450, borderRadius: 16 }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 10, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 8 }}>
              ⚠️ Early Check-Out Warning
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
              You are checking out before the official end time of your shift. Please specify a reason.
            </p>
            <form onSubmit={handleAttendanceCheckOut} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Select Reason</label>
                <select 
                  className="form-control"
                  value={earlyCheckOutReason}
                  onChange={(e) => setEarlyCheckOutReason(e.target.value)}
                >
                  <option value="Completed assigned duties">Completed all daily assigned work orders</option>
                  <option value="Relieved by supervisor">Relieved by supervisor / early relief approved</option>
                  <option value="Personal urgent work">Personal urgent work / emergency</option>
                  <option value="Medical issue">Feeling unwell / medical issue</option>
                  <option value="Other">Other reason (Write below)</option>
                </select>
              </div>

              {earlyCheckOutReason === 'Other' && (
                <div className="form-group">
                  <label className="form-label">Specify Reason</label>
                  <textarea
                    className="form-control"
                    rows="2"
                    required
                    placeholder="Please specify your reason..."
                    value={earlyCheckOutReason === 'Other' ? '' : earlyCheckOutReason}
                    onChange={(e) => setEarlyCheckOutReason(e.target.value)}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 10 }}>
                <button 
                  type="button" 
                  onClick={() => setShowEarlyCheckOutModal(false)} 
                  className="btn btn-secondary"
                  style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isCheckingIn}
                  className="btn btn-danger"
                  style={{ padding: '8px 16px', fontSize: '0.85rem', fontWeight: 700 }}
                >
                  {isCheckingIn ? "Submitting..." : "Submit Check-Out"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Details Modal & Work Order Status Controller */}
      {selectedTask && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: 20
        }}>
          <div className="glass-panel" style={{
            width: '100%',
            maxWidth: 550,
            padding: 30,
            borderRadius: 16,
            position: 'relative'
          }}>
            <button 
              onClick={() => setSelectedTask(null)}
              style={{ position: 'absolute', top: 20, right: 20, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 15 }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Work Order Details</h3>
              <span className={`badge badge-${selectedTask.priority === 'urgent' || selectedTask.priority === 'high' ? 'danger' : 'warning'}`}>
                {selectedTask.priority}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Title:</span>
                <p style={{ fontSize: '0.95rem', fontWeight: 600 }}>{selectedTask.title}</p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Description:</span>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', backgroundColor: 'var(--bg-secondary)', padding: 10, borderRadius: 6, fontStyle: 'italic' }}>
                  "{selectedTask.description}"
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Location Unit:</span>
                  <p style={{ fontSize: '0.9rem', fontWeight: 700 }}>Flat {selectedTask.resident_flat}</p>
                </div>
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Resident Contact:</span>
                  <p style={{ fontSize: '0.85rem', fontWeight: 600 }}>{selectedTask.resident_name}</p>
                </div>
              </div>

              {selectedTask.attachment && (
                <div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Resident Photo Upload:</span>
                  <div style={{ marginTop: 6 }}>
                    <a 
                      href={selectedTask.attachment} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      style={{ color: 'var(--primary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem' }}
                    >
                      <Camera size={14} /> View Resident Uploaded Photo
                    </a>
                  </div>
                </div>
              )}

              {selectedTask.status === 'resolved' && selectedTask.completion_note && (
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 15 }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 700 }}>Completion Note:</span>
                  <p style={{ fontSize: '0.85rem', padding: 10, backgroundColor: 'var(--success-bg)', borderRadius: 6 }}>
                    {selectedTask.completion_note}
                  </p>
                  {selectedTask.completion_attachment && (
                    <div style={{ marginTop: 8 }}>
                      <a 
                        href={selectedTask.completion_attachment} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{ color: 'var(--success)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem' }}
                      >
                        <Camera size={14} /> View Completion Photo Proof
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Workflow status controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid var(--border-color)', paddingTop: 20 }}>
              
              {/* Accept action */}
              {(selectedTask.status === 'pending' || selectedTask.status === 'assigned') && (
                <button 
                  onClick={() => handleAcceptTask(selectedTask.id)}
                  className="btn btn-primary"
                  style={{ width: '100%', height: 42, fontWeight: 700 }}
                >
                  <UserCheck size={18} style={{ marginRight: 6 }} /> Accept Work Order
                </button>
              )}

              {/* Start action */}
              {selectedTask.status === 'accepted' && (
                <button 
                  onClick={() => handleStartTask(selectedTask.id)}
                  className="btn btn-primary"
                  style={{ width: '100%', height: 42, fontWeight: 700, background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))' }}
                >
                  <Clock size={18} style={{ marginRight: 6 }} /> Start Work (Mark In Progress)
                </button>
              )}

              {/* Resolve / Completion form */}
              {selectedTask.status === 'in_progress' && (
                <form onSubmit={handleCompleteTask} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700 }}>Completion Note *</label>
                    <textarea 
                      className="form-control" 
                      rows="3" 
                      required 
                      placeholder="Detail work done, tools used, etc..."
                      value={completionNote}
                      onChange={(e) => setCompletionNote(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700 }}>Upload Completion Photo (Optional)</label>
                    <input 
                      type="file" 
                      accept="image/*"
                      className="form-control" 
                      onChange={(e) => setCompletionFile(e.target.files[0])}
                    />
                  </div>

                  <button 
                    type="submit" 
                    disabled={isSubmittingCompletion}
                    className="btn"
                    style={{ width: '100%', height: 42, fontWeight: 700, backgroundColor: 'var(--success)', color: 'white' }}
                  >
                    {isSubmittingCompletion ? "Completing..." : "Complete Work Order & Notify"}
                  </button>
                </form>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default WorkerPanel;
