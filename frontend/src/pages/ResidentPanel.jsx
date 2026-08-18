import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { 
  noticeAPI, maintenanceAPI, bookingAPI, visitorAPI, aiAPI, billingAPI, eventAPI, notificationAPI, vehicleAPI, pollAPI, profileAPI
} from '../services/api';
import { 
  Building2, MessageSquare, Wrench, Calendar, Key, LogOut, 
  Sun, Moon, Sparkles, Send, Plus, CalendarDays, Ban, 
  Trash2, QrCode, ClipboardList, Info, HelpCircle, CreditCard, FileDown, CheckCircle, Bell, ShieldAlert, Car, BarChart2, Camera, Settings
} from 'lucide-react';

export default function ResidentPanel() {
  const { user, logout, setUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const { showToast } = useNotification();

  const [activeTab, setActiveTab] = useState('overview');
  
  // Data lists
  const [notices, setNotices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [visitorPasses, setVisitorPasses] = useState([]);
  const [bills, setBills] = useState([]);
  const [selectedBillForReceipt, setSelectedBillForReceipt] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [vehPlate, setVehPlate] = useState('');
  const [vehBrand, setVehBrand] = useState('');
  const [vehType, setVehType] = useState('car');

  // Society Events States
  const [events, setEvents] = useState([]);
  const [recommendedEvents, setRecommendedEvents] = useState([]);
  const [residentInterests, setResidentInterests] = useState([]);
  const [isSavingInterests, setIsSavingInterests] = useState(false);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);

  // Profile update states
  const [profileUsername, setProfileUsername] = useState(user?.username || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone_number || '');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileConfirmPassword, setProfileConfirmPassword] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  useEffect(() => {
    if (activeTab === 'profile' && user) {
      setProfileUsername(user.username || '');
      setProfileEmail(user.email || '');
      setProfilePhone(user.phone_number || '');
      setProfilePassword('');
      setProfileConfirmPassword('');
    }
  }, [activeTab, user]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (profilePassword && profilePassword !== profileConfirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }
    setIsUpdatingProfile(true);
    try {
      const payload = {
        username: profileUsername,
        email: profileEmail,
        phone_number: profilePhone,
      };
      if (profilePassword) {
        payload.password = profilePassword;
      }
      const res = await profileAPI.update(payload);
      if (res.data.success) {
        setUser(res.data.user);
        sessionStorage.setItem('civicsphere-user', JSON.stringify(res.data.user));
        showToast("Profile updated successfully!", "success");
        setProfilePassword('');
        setProfileConfirmPassword('');
      } else {
        showToast(res.data.error || "Failed to update profile.", "error");
      }
    } catch (err) {
      const errMsg = err.response?.data?.error || err.response?.data?.non_field_errors?.[0] || "Failed to update profile.";
      showToast(errMsg, "error");
    }
    setIsUpdatingProfile(false);
  };

  useEffect(() => {
    if (user?.interests) {
      setResidentInterests(user.interests.split(',').map(s => s.trim()).filter(Boolean));
    } else {
      setResidentInterests([]);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      const onboardedKey = 'civicsphere-onboarded-' + user.username;
      if (localStorage.getItem(onboardedKey) !== 'true') {
        setIsOnboardingOpen(true);
        setOnboardingStep(1);
      }
    }
  }, [user]);

  // Maintenance Ticket Form States
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketCat, setTicketCat] = useState('others');
  const [ticketPriority, setTicketPriority] = useState('medium');
  const [isClassifyingTicket, setIsClassifyingTicket] = useState(false);
  const [aiClassifyFeedback, setAiClassifyFeedback] = useState('');
  const [ticketAttachment, setTicketAttachment] = useState(null);

  // Booking Form States
  const [bookingAmenity, setBookingAmenity] = useState('gym');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingSlot, setBookingSlot] = useState('06:00 - 08:00');

  // Visitor Pass Form States
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPurpose, setGuestPurpose] = useState('');
  const [guestVehicle, setGuestVehicle] = useState('');
  const [totalVisitors, setTotalVisitors] = useState(1);
  const [groupMembers, setGroupMembers] = useState([]);
  const [generatedPass, setGeneratedPass] = useState(null);

  const handleTotalVisitorsChange = (val) => {
    const num = Math.max(1, parseInt(val) || 1);
    setTotalVisitors(num);
    setGroupMembers(prev => {
      const needed = num - 1;
      if (prev.length === needed) return prev;
      if (prev.length < needed) {
        return [...prev, ...Array(needed - prev.length).fill('')];
      }
      return prev.slice(0, needed);
    });
  };

  // Chatbot Drawer States
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { sender: 'ai', text: "👋 Hello! I am your CivicSphere AI Assistant. Ask me anything about society rules, timings, pet policies, trash collection, or contact numbers!" }
  ]);
  const [isChatSending, setIsChatSending] = useState(false);
  const chatEndRef = useRef(null);

  const [speakingNoticeId, setSpeakingNoticeId] = useState(null);

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const getTranslatedNotice = (title, content, lang) => {
    return { title, content };
  };

  const handleListenNotice = (noticeId, title, content) => {
    if (speakingNoticeId === noticeId) {
      window.speechSynthesis.cancel();
      setSpeakingNoticeId(null);
      return;
    }
    
    window.speechSynthesis.cancel();
    const textToSpeak = `${title}. ${content}`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    
    utterance.lang = 'en-US';
    
    utterance.onend = () => {
      setSpeakingNoticeId(null);
    };
    utterance.onerror = () => {
      setSpeakingNoticeId(null);
    };
    
    setSpeakingNoticeId(noticeId);
    window.speechSynthesis.speak(utterance);
  };

  const [loading, setLoading] = useState(true);
  const unreadCount = notifications.filter(n => !n.is_read).length;

  const loadData = async () => {
    setLoading(true);
    try {
      const noticesRes = await noticeAPI.getAll();
      setNotices(noticesRes.data);

      const ticketsRes = await maintenanceAPI.getAll();
      setTickets(ticketsRes.data);

      const bookingsRes = await bookingAPI.getAll();
      setBookings(bookingsRes.data);

      const passesRes = await visitorAPI.getAll();
      setVisitorPasses(passesRes.data.filter(v => v.is_pre_approved));

      const billsRes = await billingAPI.getAll();
      setBills(billsRes.data);

      try {
        const notifRes = await notificationAPI.getAll();
        setNotifications(notifRes.data);
      } catch (err) {
        console.error("Failed to load notifications:", err);
      }

      try {
        const vehRes = await vehicleAPI.getAll();
        setVehicles(vehRes.data);
      } catch (err) {
        console.error("Failed to load vehicles:", err);
      }

      try {
        const eventsRes = await eventAPI.getAll();
        setEvents(eventsRes.data);

        const recRes = await eventAPI.getRecommendations();
        setRecommendedEvents(recRes.data);
      } catch (err) {
        console.error("Failed to load events data:", err);
      }
      try {
        const pollsRes = await pollAPI.getAll();
        setPolls(pollsRes.data);
      } catch (err) {
        console.error("Failed to load polls:", err);
      }
    } catch (error) {
      console.error("Error loading resident data:", error);
    }
    setLoading(false);
  };

  const [polls, setPolls] = useState([]);

  const unvotedActivePollsCount = polls.filter(
    poll => poll.is_active && user?.flat_number && !poll.voted_flats.includes(user.flat_number)
  ).length;

  const loadPolls = async () => {
    try {
      const res = await pollAPI.getAll();
      setPolls(res.data);
    } catch (err) {
      console.error("Failed to load polls:", err);
    }
  };

  const handleCastVote = async (pollId, option) => {
    try {
      await pollAPI.vote(pollId, option);
      showToast("Vote cast successfully!", "success");
      loadPolls();
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to cast vote.", "error");
    }
  };

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentBillId, setPaymentBillId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [showPaymentSuccessModal, setShowPaymentSuccessModal] = useState(false);
  const [successBillDetails, setSuccessBillDetails] = useState(null);
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState(null);

  const handleToggleInterest = async (interestKey) => {
    let updated;
    if (residentInterests.includes(interestKey)) {
      updated = residentInterests.filter(i => i !== interestKey);
    } else {
      updated = [...residentInterests, interestKey];
    }
    setResidentInterests(updated);
    try {
      await eventAPI.updateInterests(updated.join(','));
      const recRes = await eventAPI.getRecommendations();
      setRecommendedEvents(recRes.data);
    } catch (err) {
      showToast("Failed to save interests.", "error");
    }
  };

  const handleTriggerPayment = (id) => {
    setPaymentBillId(id);
    setPaymentMethod('upi');
    setIsPaymentModalOpen(true);
  };

  const handlePayBillSubmit = async (e) => {
    e.preventDefault();
    setIsProcessingPayment(true);
    try {
      const targetBill = bills.find(b => b.id === paymentBillId);
      await billingAPI.payBill(paymentBillId);
      
      setSuccessBillDetails({
        month: targetBill?.billing_month,
        amount: parseFloat(targetBill?.amount || 0) + parseFloat(targetBill?.penalty_amount || 0),
        method: paymentMethod,
        bill: targetBill
      });
      
      setIsPaymentModalOpen(false);
      setShowPaymentSuccessModal(true);
      loadData();
    } catch (err) {
      showToast("Payment processing failed.", "error");
    }
    setIsProcessingPayment(false);
  };

  const handleDownloadReceipt = async (bill) => {
    try {
      const res = await billingAPI.downloadBill(bill.id);
      
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const flat_clean = bill.resident_flat.replace('-', '_');
      const month_clean = bill.billing_month.replace(' ', '_');
      link.setAttribute('download', `${flat_clean}_${month_clean}_Maintenance_Receipt.pdf`);
      
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast("Failed to download PDF receipt.", "error");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  // AI Maintenance Request Classification
  const handleAIClassify = async () => {
    if (!ticketDesc) {
      showToast("Please write a description first so the AI can analyze it.", "error");
      return;
    }
    setIsClassifyingTicket(true);
    try {
      const res = await aiAPI.classifyRequest(ticketDesc);
      setTicketCat(res.data.category);
      setTicketPriority(res.data.priority);
      setAiClassifyFeedback(res.data.reasoning);
    } catch (err) {
      console.error(err);
    }
    setIsClassifyingTicket(false);
  };

  // Submit Ticket
  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    if (!ticketTitle || !ticketDesc) return;

    try {
      const formData = new FormData();
      formData.append('title', ticketTitle);
      formData.append('description', ticketDesc);
      formData.append('category', ticketCat);
      formData.append('priority', ticketPriority);
      if (ticketAttachment) formData.append('attachment', ticketAttachment);

      await maintenanceAPI.create(formData);
      setTicketTitle('');
      setTicketDesc('');
      setTicketCat('others');
      setTicketPriority('medium');
      setAiClassifyFeedback('');
      setTicketAttachment(null);
      loadData();
    } catch (err) {
      showToast("Error logging maintenance ticket.", "error");
    }
  };

  // Submit Amenity Booking
  const handleBooking = async (e) => {
    e.preventDefault();
    if (!bookingDate) {
      showToast("Please select a date.", "error");
      return;
    }

    try {
      await bookingAPI.create({
        amenity_name: bookingAmenity,
        booking_date: bookingDate,
        time_slot: bookingSlot
      });
      setBookingDate('');
      loadData();
    } catch (err) {
      const errorData = err.response?.data;
      let msg = "This slot is already booked for this date. Please choose a different slot.";
      if (errorData) {
        if (errorData.time_slot) {
          msg = Array.isArray(errorData.time_slot) ? errorData.time_slot[0] : errorData.time_slot;
        } else if (errorData.non_field_errors) {
          msg = Array.isArray(errorData.non_field_errors) ? errorData.non_field_errors[0] : errorData.non_field_errors;
        } else if (typeof errorData === 'string') {
          msg = errorData;
        } else if (errorData.detail) {
          msg = errorData.detail;
        }
      }
      showToast(msg, "error", false);
    }
  };

  // Cancel Booking
  const handleCancelBooking = async (id) => {
    try {
      await bookingAPI.cancel(id);
      showToast("Booking cancelled successfully!", "success");
      loadData();
    } catch (err) {
      console.error(err);
      showToast("Failed to cancel booking.", "error");
    }
  };

  // Handle Register Vehicle
  const handleRegisterVehicle = async (e) => {
    e.preventDefault();
    if (!vehPlate || !vehBrand) {
      showToast("Please fill in all vehicle details.", "error");
      return;
    }

    try {
      await vehicleAPI.create({
        license_plate: vehPlate,
        brand_model: vehBrand,
        vehicle_type: vehType,
        parking_slot: 'P-' + (user?.flat_number || 'N/A')
      });
      showToast("Vehicle registered successfully!", "success");
      setVehPlate('');
      setVehBrand('');
      setVehType('car');
      loadData();
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.license_plate 
        ? "Vehicle license plate already registered." 
        : "Failed to register vehicle. Please try again.";
      showToast(errMsg, "error");
    }
  };

  // Generate Visitor Pass
  const handleGeneratePass = async (e) => {
    e.preventDefault();
    if (!guestName || !guestPhone || !guestPurpose) return;

    try {
      const res = await visitorAPI.createPass({
        name: guestName,
        phone: guestPhone,
        email: guestEmail || null,
        purpose: guestPurpose,
        vehicle_number: guestVehicle || null,
        flat_number: user.flat_number || 'N/A',
        total_visitors: totalVisitors,
        group_members: groupMembers.filter(m => m.trim()).join(', ') || null
      });
      
      setGeneratedPass(res.data);
      setGuestName('');
      setGuestPhone('');
      setGuestEmail('');
      setGuestPurpose('');
      setGuestVehicle('');
      setTotalVisitors(1);
      setGroupMembers([]);
      loadData();
    } catch (err) {
      showToast("Error generating visitor pass.", "error");
    }
  };

  // Send Chat Message to AI Assistant
  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput;
    setChatMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setChatInput('');
    setIsChatSending(true);

    try {
      const res = await aiAPI.chat(userMsg);
      setChatMessages(prev => [...prev, { sender: 'ai', text: res.data.answer }]);
    } catch (err) {
      setChatMessages(prev => [...prev, { sender: 'ai', text: "Sorry, I am facing connectivity issues with my core brain at the moment." }]);
    }
    setIsChatSending(false);
  };

  return (
    <div className="dashboard-grid">
      {/* Sidebar */}
      <aside style={{ 
        backgroundColor: 'var(--bg-secondary)', 
        borderRight: '1px solid var(--border-color)',
        padding: '20px 16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100vh',
        position: 'sticky',
        top: 0,
        overflowY: 'auto'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { id: 'overview', label: 'Overview', icon: <ClipboardList size={18} /> },
              { id: 'notifications', label: 'Notifications', icon: <Bell size={18} />, badge: unreadCount },
              { id: 'notices_tab', label: 'Notice Board', icon: <Info size={18} /> },
              { id: 'billing', label: 'Maintenance Billing', icon: <CreditCard size={18} /> },
              { id: 'events', label: 'Society Events', icon: <Sparkles size={18} /> },
              { id: 'chat', label: 'AI Assistant', icon: <MessageSquare size={18} /> },
              { id: 'maintenance', label: 'Maintenance Requests', icon: <Wrench size={18} /> },
              { id: 'bookings', label: 'Amenity Bookings', icon: <Calendar size={18} /> },
              { id: 'visitor', label: 'Visitor Passes', icon: <Key size={18} /> },
              { id: 'vehicles', label: 'My Vehicles', icon: <Car size={18} /> },
              { id: 'polls', label: 'Community Polls', icon: <BarChart2 size={18} />, badge: unvotedActivePollsCount },
              { id: 'profile', label: 'Edit Profile', icon: <Settings size={18} /> },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  background: activeTab === tab.id ? 'var(--primary-glow)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                  textAlign: 'left',
                  transition: 'all 0.2s',
                  gap: 12,
                  width: '100%'
                }}
              >
                {tab.icon}
                <span style={{ flexGrow: 1 }}>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="badge badge-danger animate-pulse" style={{ 
                    padding: '2px 8px', 
                    fontSize: '0.7rem', 
                    borderRadius: 12, 
                    backgroundColor: 'var(--danger)', 
                    color: 'white', 
                    fontWeight: 900 
                  }}>
                    {tab.badge}
                  </span>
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

      {/* Main Panel Content */}
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflowY: 'auto' }}>
        {/* Header */}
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
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Resident Portal</h1>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Welcome back, Flat {user?.flat_number}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button 
              onClick={toggleTheme} 
              className="btn btn-secondary" 
              style={{ padding: 8, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {isDark ? <Sun size={18} style={{ color: 'var(--secondary)' }} /> : <Moon size={18} style={{ color: 'var(--primary)' }} />}
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))', display: 'flex', alignItems: 'center', justify: 'center', color: 'white', fontWeight: 800 }}>
                <span style={{ margin: 'auto' }}>R</span>
              </div>
              <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>{user?.username}</span>
            </div>
          </div>
        </header>

        <main className="main-content" style={{ flex: 1 }}>
          {loading ? (
            <div style={{ height: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Syncing Resident Data...</span>
            </div>
          ) : (
            <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
              
              {/* Tab 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <>
                  {/* Active Polls Reminder Alert Banner */}
                  {unvotedActivePollsCount > 0 && (
                    <div className="glass-panel animate-pulse" style={{ 
                      padding: '16px 24px', 
                      background: 'rgba(239, 68, 68, 0.08)', 
                      border: '1px solid rgba(239, 68, 68, 0.25)', 
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 16,
                      marginBottom: 16
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ display: 'flex', padding: 8, borderRadius: '50%', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger)' }}>
                          <Bell size={18} />
                        </div>
                        <div>
                          <h4 style={{ margin: 0, fontWeight: 800, fontSize: '0.95rem', color: 'var(--danger)' }}>
                            Active Community Decisions Requiring Your Vote
                          </h4>
                          <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            You have {unvotedActivePollsCount} active community poll{unvotedActivePollsCount > 1 ? 's' : ''} that your unit (Flat {user?.flat_number}) has not voted on yet.
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setActiveTab('polls')}
                        className="btn btn-primary animate-hover"
                        style={{ padding: '8px 16px', fontSize: '0.8rem', fontWeight: 700, backgroundColor: 'var(--danger)', borderColor: 'var(--danger)' }}
                      >
                        Vote Now
                      </button>
                    </div>
                  )}

                  {/* Banner Notices Carousel / List */}
                  <div className="glass-panel" style={{ padding: 24, background: 'linear-gradient(to right, var(--primary-glow), var(--bg-secondary))' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                      <Info style={{ color: 'var(--primary)' }} />
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800 }}>{t('notices_section')}</h3>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {[...notices]
                        .sort((a, b) => (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0))
                        .map(notice => {
                          const { title: transTitle, content: transContent } = getTranslatedNotice(notice.title, notice.content);
                          const isSpeaking = speakingNoticeId === notice.id;
                          const isHigh = notice.priority === 'high';
                          
                          return (
                            <div key={notice.id} style={{ 
                              padding: 16, 
                              backgroundColor: isHigh ? 'rgba(239, 68, 68, 0.03)' : 'var(--bg-secondary)', 
                              border: isHigh ? '2px solid var(--danger)' : '1px solid var(--border-color)', 
                              borderRadius: 'var(--radius-sm)', 
                              position: 'relative',
                              boxShadow: isHigh ? '0 0 15px rgba(239, 68, 68, 0.08)' : 'none'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>
                                    {new Date(notice.created_at).toLocaleDateString()}
                                  </span>
                                  {isHigh && (
                                    <span style={{ fontSize: '0.65rem', backgroundColor: 'var(--danger)', color: 'white', padding: '2px 6px', borderRadius: 4, fontWeight: 900 }}>
                                      📌 PINNED
                                    </span>
                                  )}
                                </div>
                                <button
                                  onClick={() => handleListenNotice(notice.id, transTitle, transContent)}
                                  style={{
                                    background: isSpeaking ? 'var(--danger-bg)' : 'var(--bg-tertiary)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '16px',
                                    padding: '4px 10px',
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    color: isSpeaking ? 'var(--danger)' : 'var(--text-secondary)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 4
                                  }}
                                >
                                  {isSpeaking ? '⏹️ Stop' : '🔊 Listen'}
                                </button>
                              </div>
                              <h4 style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: 6, color: isHigh ? 'var(--danger)' : 'var(--text-primary)' }}>{transTitle}</h4>
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>{transContent}</p>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                    {/* Active Maintenance request grid */}
                    <div className="glass-panel" style={{ padding: 24 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>My Maintenance Requests</h3>
                        <button onClick={() => setActiveTab('maintenance')} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>File New</button>
                      </div>
                      {tickets.length === 0 ? (
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', padding: 20 }}>No logged requests.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {tickets.slice(0, 3).map(ticket => (
                            <div key={ticket.id} style={{ display: 'flex', justify: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-tertiary)' }}>
                              <div>
                                <h4 style={{ fontSize: '0.9rem', fontWeight: 700 }}>{ticket.title}</h4>
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Status: <span style={{ fontWeight: 700 }}>{ticket.status}</span> | Tech: {ticket.assigned_to || 'Pending'}</p>
                              </div>
                              <span className={`badge badge-${ticket.status === 'resolved' ? 'success' : 'warning'}`}>{ticket.status}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Active Bookings grid */}
                    <div className="glass-panel" style={{ padding: 24 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>My Booked Slots</h3>
                        <button onClick={() => setActiveTab('bookings')} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem' }}>Book Facility</button>
                      </div>
                      {bookings.length === 0 ? (
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', padding: 20 }}>No active amenity reservations.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                          {bookings.slice(0, 3).map(booking => (
                            <div key={booking.id} style={{ display: 'flex', justify: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-tertiary)' }}>
                              <div>
                                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, textTransform: 'capitalize' }}>{booking.amenity_name}</h4>
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Date: {booking.booking_date} | Time: {booking.time_slot}</p>
                              </div>
                              <span className="badge badge-success">{booking.status}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Tab 1.2: NOTIFICATIONS PANEL */}
              {activeTab === 'notifications' && (
                <div className="glass-panel animate-slide-up" style={{ padding: 30, display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                    <div>
                      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Bell size={24} style={{ color: 'var(--primary)' }} />
                        Notifications Hub
                      </h2>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        Stay updated with visitor gate logs, emergency broadcasts, and community announcements.
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button 
                        onClick={async () => {
                          try {
                            await notificationAPI.markAllRead();
                            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
                            showToast("All notifications marked as read.", "success");
                          } catch (err) {
                            console.error(err);
                          }
                        }}
                        className="btn btn-secondary animate-hover" 
                        style={{ padding: '8px 16px', fontSize: '0.8rem', fontWeight: 700 }}
                      >
                        Mark All Read
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {notifications.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                        <Bell size={48} style={{ color: 'var(--text-tertiary)', marginBottom: 16, opacity: 0.5 }} />
                        <p style={{ fontWeight: 600, fontSize: '1rem' }}>Your inbox is clean!</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>No new alerts or visitor check-in logs found.</p>
                      </div>
                    ) : (
                      notifications.map(n => {
                        const isEmergency = n.notification_type === 'emergency';
                        const isVisitor = n.notification_type === 'visitor';
                        
                        return (
                          <div 
                            key={n.id} 
                            onClick={async () => {
                              if (!n.is_read) {
                                try {
                                  await notificationAPI.markRead(n.id);
                                  setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, is_read: true } : item));
                                } catch (err) {
                                  console.error(err);
                                }
                              }
                            }}
                            className="glass-panel animate-hover"
                            style={{ 
                              padding: 20, 
                              cursor: n.is_read ? 'default' : 'pointer',
                              border: isEmergency 
                                ? '2px solid var(--danger)' 
                                : n.is_read 
                                  ? '1px solid var(--border-color)' 
                                  : '1px solid var(--primary)', 
                              borderRadius: 'var(--radius-md)',
                              position: 'relative',
                              backgroundColor: isEmergency 
                                ? 'rgba(239, 68, 68, 0.04)' 
                                : n.is_read 
                                  ? 'transparent' 
                                  : 'rgba(59, 130, 246, 0.02)',
                              boxShadow: isEmergency ? '0 4px 15px rgba(239, 68, 68, 0.08)' : 'none',
                              display: 'flex',
                              gap: 16,
                              alignItems: 'flex-start'
                            }}
                          >
                            <div style={{
                              padding: 10,
                              borderRadius: 8,
                              backgroundColor: isEmergency ? 'rgba(239, 68, 68, 0.1)' : isVisitor ? 'rgba(59, 130, 246, 0.1)' : 'rgba(124, 58, 237, 0.1)',
                              color: isEmergency ? 'var(--danger)' : isVisitor ? 'var(--primary)' : 'var(--accent-violet)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}>
                              {isEmergency ? <ShieldAlert size={20} /> : isVisitor ? <Key size={20} /> : <Info size={20} />}
                            </div>

                            <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                <h4 style={{ 
                                  fontWeight: 800, 
                                  fontSize: '0.95rem',
                                  color: isEmergency ? 'var(--danger)' : 'var(--text-primary)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8
                                }}>
                                  {n.title}
                                  {!n.is_read && (
                                    <span style={{ 
                                      width: 8, 
                                      height: 8, 
                                      borderRadius: '50%', 
                                      backgroundColor: isEmergency ? 'var(--danger)' : 'var(--primary)',
                                      display: 'inline-block'
                                    }}></span>
                                  )}
                                </h4>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                  {new Date(n.created_at).toLocaleString()}
                                </span>
                              </div>
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                                {n.message}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Tab 1.5: DEDICATED NOTICE BOARD WITH AUDIO NARRATOR */}
              {activeTab === 'notices_tab' && (
                <div className="glass-panel animate-slide-up" style={{ padding: 30, display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Notice Board</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      View all official announcements, general warnings, and event notices here. Use the speaker buttons to listen to the announcements.
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {[...notices]
                      .sort((a, b) => (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0))
                      .map(notice => {
                        const { title: transTitle, content: transContent } = getTranslatedNotice(notice.title, notice.content);
                        const isSpeaking = speakingNoticeId === notice.id;
                        const isHigh = notice.priority === 'high';
                        
                        return (
                          <div 
                            key={notice.id} 
                            className="glass-panel animate-hover" 
                            style={{ 
                              padding: 20, 
                              border: isHigh ? '2px solid var(--danger)' : '1px solid var(--border-color)', 
                              borderRadius: 'var(--radius-sm)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 12,
                              backgroundColor: isHigh ? 'rgba(239, 68, 68, 0.03)' : 'var(--bg-secondary)',
                              boxShadow: isHigh ? '0 0 15px rgba(239, 68, 68, 0.08)' : 'none'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>
                                  {new Date(notice.created_at).toLocaleDateString()}
                                </span>
                                {isHigh && (
                                  <span style={{ fontSize: '0.65rem', backgroundColor: 'var(--danger)', color: 'white', padding: '2px 6px', borderRadius: 4, fontWeight: 900 }}>
                                    📌 PINNED
                                  </span>
                                )}
                              </div>
                              <button
                                onClick={() => handleListenNotice(notice.id, notice.title, notice.content, 'en-US')}
                                className="btn btn-secondary animate-hover"
                                style={{
                                  padding: '6px 12px',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  background: isSpeaking ? 'var(--danger-bg)' : 'var(--bg-tertiary)',
                                  color: isSpeaking ? 'var(--danger)' : 'var(--text-primary)',
                                  border: `1px solid ${isSpeaking ? 'var(--danger)' : 'var(--border-color)'}`
                                }}
                              >
                                {isSpeaking ? '⏹️ Stop Narrator' : '🔊 Read Aloud'}
                              </button>
                            </div>
                            
                            <h4 style={{ fontWeight: 800, fontSize: '1.05rem', color: isHigh ? 'var(--danger)' : 'var(--text-primary)' }}>{transTitle}</h4>
                            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, whiteSpace: 'pre-line' }}>{transContent}</p>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Tab 1.7: MAINTENANCE BILLING */}
              {activeTab === 'billing' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }} className="animate-slide-up">
                  {/* Summary Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
                    <div className="glass-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>OUTSTANDING DUES</span>
                      <h3 style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--danger)' }}>
                        ${bills.filter(b => b.status !== 'paid').reduce((acc, curr) => acc + parseFloat(curr.amount) + parseFloat(curr.penalty_amount), 0).toFixed(2)}
                      </h3>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Includes active late penalties</span>
                    </div>

                    <div className="glass-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>LAST PAID DATE</span>
                      <h3 style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--success)' }}>
                        {bills.some(b => b.status === 'paid' && b.payment_date) 
                          ? new Date(bills.find(b => b.status === 'paid' && b.payment_date).payment_date).toLocaleDateString()
                          : 'No payments'}
                      </h3>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Society utility grids updated</span>
                    </div>

                    <div className="glass-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 700 }}>ACTIVE PENALTIES</span>
                      <h3 style={{ fontSize: '1.8rem', fontWeight: 900, color: bills.some(b => parseFloat(b.penalty_amount) > 0) ? '#f59e0b' : 'var(--text-secondary)' }}>
                        ${bills.filter(b => b.status !== 'paid').reduce((acc, curr) => acc + parseFloat(curr.penalty_amount), 0).toFixed(2)}
                      </h3>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Auto-assessed by Compliance AI</span>
                    </div>
                  </div>

                  {/* AI Compliance Alerts */}
                  {bills.some(b => b.status === 'overdue' && b.penalty_reason) && (
                    <div className="glass-panel" style={{ 
                      padding: 20, 
                      borderLeft: '4px solid #f59e0b', 
                      backgroundColor: 'rgba(245, 158, 11, 0.05)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Sparkles size={18} style={{ color: '#f59e0b' }} />
                        <h4 style={{ fontWeight: 800, fontSize: '0.95rem', color: '#f59e0b' }}>AI Compliance Notification</h4>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {bills.filter(b => b.status === 'overdue' && b.penalty_reason).map(b => (
                          <div key={b.id} style={{ fontSize: '0.85rem', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: 10 }}>
                            <strong>{b.billing_month} penalty reason:</strong> {b.penalty_reason} (Late Fee: ${parseFloat(b.penalty_amount).toFixed(2)})
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Billing Logs Table */}
                  <div className="glass-panel" style={{ padding: 24 }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 16 }}>Billing & Payment History</h3>
                    
                    {bills.length === 0 ? (
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', padding: 20 }}>No billing logs loaded.</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                              <th style={{ padding: '12px 16px' }}>Month</th>
                              <th style={{ padding: '12px 16px' }}>Base Fee</th>
                              <th style={{ padding: '12px 16px' }}>Penalty</th>
                              <th style={{ padding: '12px 16px' }}>Due Date</th>
                              <th style={{ padding: '12px 16px' }}>Status</th>
                              <th style={{ padding: '12px 16px' }}>Payment Date</th>
                              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bills.map(bill => (
                              <tr key={bill.id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                                <td style={{ padding: '16px', fontWeight: 700 }}>{bill.billing_month}</td>
                                <td style={{ padding: '16px' }}>${parseFloat(bill.amount).toFixed(2)}</td>
                                <td style={{ padding: '16px', color: parseFloat(bill.penalty_amount) > 0 ? '#f59e0b' : 'inherit' }}>
                                  {parseFloat(bill.penalty_amount) > 0 ? `$${parseFloat(bill.penalty_amount).toFixed(2)}` : '-'}
                                </td>
                                <td style={{ padding: '16px' }}>{new Date(bill.due_date).toLocaleDateString()}</td>
                                <td style={{ padding: '16px' }}>
                                  <span className={`badge badge-${bill.status === 'paid' ? 'success' : (bill.status === 'overdue' ? 'danger' : 'warning')}`}>
                                    {bill.status.toUpperCase()}
                                  </span>
                                </td>
                                <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                                  {bill.payment_date ? new Date(bill.payment_date).toLocaleDateString() : '-'}
                                </td>
                                <td style={{ padding: '16px', textAlign: 'right' }}>
                                  {bill.status === 'paid' ? (
                                    <button 
                                      onClick={() => handleDownloadReceipt(bill)}
                                      className="btn btn-secondary animate-hover" 
                                      style={{ padding: '6px 12px', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                                    >
                                      <FileDown size={14} /> Receipt
                                    </button>
                                  ) : (
                                    <button 
                                      onClick={() => handleTriggerPayment(bill.id)}
                                      className="btn btn-primary animate-hover" 
                                      style={{ padding: '6px 12px', fontSize: '0.75rem', background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))' }}
                                    >
                                      Pay Now
                                    </button>
                                  )}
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

              {/* Tab 2: AI ASSISTANT CHAT */}
              {activeTab === 'chat' && (
                <div className="glass-panel" style={{ padding: 30, display: 'flex', flexDirection: 'column', height: '65vh' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--border-color)', paddingBottom: 16, marginBottom: 16 }}>
                    <Sparkles style={{ color: 'var(--primary)' }} />
                    <div>
                      <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>CivicSphere AI Helpdesk</h2>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Answers society rules and help request links instantly</p>
                    </div>
                  </div>

                  <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 10 }}>
                    {chatMessages.map((msg, index) => (
                      <div 
                        key={index}
                        style={{
                          alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                          maxWidth: '75%',
                          backgroundColor: msg.sender === 'user' ? 'var(--primary)' : 'var(--bg-tertiary)',
                          color: msg.sender === 'user' ? 'white' : 'var(--text-primary)',
                          padding: '12px 16px',
                          borderRadius: msg.sender === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                          fontSize: '0.9rem',
                          lineHeight: 1.5,
                          whiteSpace: 'pre-line'
                        }}
                      >
                        {msg.text}
                      </div>
                    ))}
                    {isChatSending && (
                      <div style={{ alignSelf: 'flex-start', backgroundColor: 'var(--bg-tertiary)', padding: '12px 16px', borderRadius: '18px 18px 18px 4px', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Sparkles size={16} className="animate-spin" />
                        <span>AI is typing responses...</span>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form onSubmit={handleSendChat} style={{ display: 'flex', gap: 10, marginTop: 16, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                    <input 
                      type="text" 
                      className="form-control"
                      placeholder="Ask about gym hours, pet rules, plumbing numbers..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary" style={{ padding: '0 24px' }}>
                      <Send size={18} />
                    </button>
                  </form>
                </div>
              )}

              {/* Tab 3: MAINTENANCE */}
              {activeTab === 'maintenance' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 24 }}>
                  
                  {/* File Complaint Form */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{t('submit_maintenance')}</h3>
                    
                    <form onSubmit={handleSubmitTicket} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t('issue_headline')}</label>
                        <input 
                          type="text" 
                          className="form-control"
                          required 
                          placeholder="e.g. Kitchen tap continuously dripping"
                          value={ticketTitle}
                          onChange={(e) => setTicketTitle(e.target.value)}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t('form_desc')}</label>
                        <textarea 
                          className="form-control"
                          required 
                          rows={4}
                          placeholder={t('ph_describe_issue')}
                          value={ticketDesc}
                          onChange={(e) => setTicketDesc(e.target.value)}
                        ></textarea>
                      </div>

                      {/* AI recommendations trigger button */}
                      <button 
                        type="button" 
                        onClick={handleAIClassify}
                        className="btn btn-secondary animate-slide-up"
                        style={{ border: '1px solid var(--primary)', alignSelf: 'flex-start', color: 'var(--primary)', display: 'flex', gap: 8 }}
                        disabled={isClassifyingTicket}
                      >
                        <Sparkles size={16} />
                        {isClassifyingTicket ? 'Analyzing description...' : 'Analyze with AI Classifier'}
                      </button>

                      {aiClassifyFeedback && (
                        <div style={{ 
                          fontSize: '0.8rem', 
                          padding: 12, 
                          backgroundColor: 'var(--primary-glow)', 
                          borderRadius: 8, 
                          color: 'var(--primary)',
                          borderLeft: '4px solid var(--primary)'
                        }}>
                          <b>💡 AI Classifier Verdict:</b> {aiClassifyFeedback}
                        </div>
                      )}

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">{t('form_category')}</label>
                          <select 
                            className="form-control"
                            value={ticketCat}
                            onChange={(e) => setTicketCat(e.target.value)}
                          >
                            <option value="electrical">{t('electrical')}</option>
                            <option value="plumbing">{t('plumbing')}</option>
                            <option value="security">{t('security')}</option>
                            <option value="cleanup">{t('cleanup')}</option>
                            <option value="others">{t('others')}</option>
                          </select>
                        </div>

                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">{t('form_priority')}</label>
                          <select 
                            className="form-control"
                            value={ticketPriority}
                            onChange={(e) => setTicketPriority(e.target.value)}
                          >
                            <option value="low">{t('low')}</option>
                            <option value="medium">{t('medium')}</option>
                            <option value="high">{t('high')}</option>
                            <option value="urgent">{t('urgent')}</option>
                          </select>
                        </div>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Attach Photo (Optional)</span>
                          {ticketAttachment && (
                            <button 
                              type="button" 
                              onClick={() => setTicketAttachment(null)}
                              style={{ 
                                background: 'none', 
                                border: 'none', 
                                color: 'var(--danger)', 
                                fontSize: '0.75rem', 
                                fontWeight: 700, 
                                cursor: 'pointer' 
                              }}
                            >
                              Clear selected
                            </button>
                          )}
                        </label>
                        <input 
                          type="file" 
                          accept="image/*"
                          className="form-control"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setTicketAttachment(e.target.files[0]);
                            }
                          }}
                        />
                      </div>

                      <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                        {t('btn_submit')}
                      </button>
                    </form>
                  </div>

                  {/* Requests List */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{t('filed_complaints')}</h3>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: '55vh' }}>
                      {tickets.map(t => (
                        <div key={t.id} style={{ padding: 16, backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>#{t.id}</span>
                            <span className={`badge badge-${t.status === 'resolved' ? 'success' : (t.status === 'in_progress' ? 'primary' : (t.status === 'accepted' ? 'info' : 'warning'))}`}>{t.status.replace('_', ' ')}</span>
                          </div>
                          <h4 style={{ fontWeight: 800, fontSize: '0.95rem' }}>{t.title}</h4>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t.description}</p>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-tertiary)', borderTop: '1px solid var(--border-color)', paddingTop: 8 }}>
                            <span>Tech: {t.assigned_to || 'Assessing'}</span>
                            <span>Priority: <b>{t.priority}</b></span>
                          </div>
                          {t.attachment && (
                            <div style={{ display: 'flex', marginTop: 4 }}>
                              <a 
                                href={t.attachment} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: 4 }}
                              >
                                <Camera size={12} /> View Attached Photo
                              </a>
                            </div>
                          )}
                          {t.status === 'resolved' && t.completion_note && (
                            <div style={{ marginTop: 6, padding: 10, borderLeft: '3px solid var(--success)', backgroundColor: 'var(--bg-secondary)', borderRadius: 4 }}>
                              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--success)' }}>Completion Note:</div>
                              <p style={{ fontSize: '0.75rem', margin: '2px 0', color: 'var(--text-primary)' }}>{t.completion_note}</p>
                              {t.completion_attachment && (
                                <div style={{ marginTop: 4 }}>
                                  <a href={t.completion_attachment} target="_blank" rel="noreferrer" style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 600 }}>
                                    View Completion Photo Proof
                                  </a>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: AMENITY BOOKINGS */}
              {activeTab === 'bookings' && (
                <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 24 }}>
                  {/* Booking form */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{t('book_amenity')}</h3>
                    
                    <form onSubmit={handleBooking} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t('form_select_amenity')}</label>
                        <select 
                          className="form-control"
                          value={bookingAmenity}
                          onChange={(e) => setBookingAmenity(e.target.value)}
                        >
                          <option value="gym">{t('gym')}</option>
                          <option value="clubhouse">{t('hall')}</option>
                          <option value="swimming_pool">{t('pool')}</option>
                          <option value="tennis_court">{t('tennis')}</option>
                        </select>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t('form_select_date')}</label>
                        <input 
                          type="date" 
                          className="form-control"
                          required
                          value={bookingDate}
                          onChange={(e) => setBookingDate(e.target.value)}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t('form_select_slot')}</label>
                        <select 
                          className="form-control"
                          value={bookingSlot}
                          onChange={(e) => setBookingSlot(e.target.value)}
                        >
                          <option value="06:00 - 08:00">06:00 AM - 08:00 AM</option>
                          <option value="08:00 - 10:00">08:00 AM - 10:00 AM</option>
                          <option value="16:00 - 18:00">04:00 PM - 06:00 PM</option>
                          <option value="18:00 - 20:00">06:00 PM - 08:00 PM</option>
                          <option value="20:00 - 22:00">08:00 PM - 10:00 PM</option>
                        </select>
                      </div>

                      <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                        {t('btn_book_amenity')}
                      </button>
                    </form>
                  </div>

                  {/* Bookings List */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{t('my_bookings')}</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {bookings.map(b => (
                        <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-tertiary)', border: b.status === 'rejected' ? '1px solid var(--danger)' : '1px solid transparent' }}>
                          <div style={{ flex: 1 }}>
                            <h4 style={{ fontSize: '0.9rem', fontWeight: 800, textTransform: 'capitalize' }}>{t(b.amenity_name) || b.amenity_name}</h4>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 4 }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                {t('date')}: {b.booking_date} | {t('time')}: {b.time_slot}
                              </span>
                              <span className={`badge badge-${
                                b.status === 'approved' ? 'success' : (b.status === 'pending' ? 'warning' : (b.status === 'rejected' ? 'danger' : 'secondary'))
                              }`} style={{ fontSize: '0.65rem', padding: '2px 6px', textTransform: 'capitalize' }}>
                                {t(b.status) || b.status}
                              </span>
                            </div>
                            {b.status === 'rejected' && b.rejection_reason && (
                              <p style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: 6, fontStyle: 'italic', fontWeight: 600 }}>{t('reason')}: {b.rejection_reason}</p>
                            )}
                          </div>
                          {b.status === 'approved' ? (
                            <button 
                              onClick={() => {
                                setBookingToCancel(b);
                                setShowCancelConfirmModal(true);
                              }}
                              className="btn btn-secondary"
                              style={{ padding: '6px 12px', fontSize: '0.75rem', color: 'var(--text-secondary)', borderColor: 'var(--border-color)' }}
                              title="Cancel Reservation"
                            >
                              {t('btn_cancel')}
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontStyle: 'italic', textTransform: 'capitalize' }}>{t(b.status) || b.status}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 5: VISITOR GUEST PASS */}
              {activeTab === 'visitor' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                  
                  {/* Create Pass Card */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{t('generate_pass')}</h3>
                    
                    <form onSubmit={handleGeneratePass} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t('guest_name')}</label>
                        <input 
                          type="text" 
                          className="form-control"
                          required 
                          placeholder="e.g. Samuel Wilson"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">{t('guest_phone')}</label>
                        <input 
                          type="text" 
                          className="form-control"
                          required 
                          placeholder="e.g. 555-019-2831"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Guest Email ID (Real SMTP passcode delivery)</label>
                        <input 
                          type="email" 
                          className="form-control"
                          placeholder="e.g. samuel@gmail.com"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">{t('guest_purpose')}</label>
                          <input 
                            type="text" 
                            className="form-control"
                            required 
                            placeholder="e.g. Friend, Delivery"
                            value={guestPurpose}
                            onChange={(e) => setGuestPurpose(e.target.value)}
                          />
                        </div>

                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">{t('guest_vehicle')}</label>
                          <input 
                            type="text" 
                            className="form-control" 
                            placeholder="e.g. CA-392"
                            value={guestVehicle}
                            onChange={(e) => setGuestVehicle(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Total Guest Members</label>
                        <input 
                          type="number" 
                          min="1" 
                          className="form-control"
                          value={totalVisitors}
                          onChange={(e) => handleTotalVisitorsChange(e.target.value)}
                        />
                      </div>

                      {totalVisitors > 1 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, border: '1px dashed var(--border-color)', borderRadius: 8, backgroundColor: 'var(--bg-secondary)' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Enter Additional Guest Names:</span>
                          {groupMembers.map((member, idx) => (
                            <div key={idx} className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label" style={{ fontSize: '0.75rem' }}>Guest #{idx + 2} Name</label>
                              <input 
                                type="text" 
                                required
                                className="form-control"
                                style={{ height: 32, fontSize: '0.8rem' }}
                                placeholder={`Guest #${idx + 2} Full Name`}
                                value={member}
                                onChange={(e) => {
                                  const updated = [...groupMembers];
                                  updated[idx] = e.target.value;
                                  setGroupMembers(updated);
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                        {t('btn_generate_pass')}
                      </button>
                    </form>
                  </div>

                  {/* Render Visual Passcode Card */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    {generatedPass && (
                      <div className="glass-panel animate-slide-up" style={{ 
                        padding: 30, 
                        border: '2px dashed var(--primary)', 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center', 
                        textAlign: 'center',
                        gap: 20
                      }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                          <h4 style={{ fontWeight: 800 }}>{t('pass_details')}</h4>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Provide this passcode to your guest for gate entry verification</span>
                        </div>

                        <div style={{ 
                          fontSize: '2.5rem', 
                          fontWeight: 900, 
                          letterSpacing: '0.15em', 
                          color: 'var(--secondary)',
                          backgroundColor: 'var(--bg-tertiary)',
                          padding: '10px 30px',
                          borderRadius: 8,
                          fontFamily: 'monospace'
                        }}>
                          {generatedPass.pass_code}
                        </div>

                        <div style={{ width: '100%', borderTop: '1px solid var(--border-color)', paddingTop: 16, fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>{t('guest_name')}:</span>
                            <span style={{ fontWeight: 700 }}>{generatedPass.name}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Total Visitors:</span>
                            <span style={{ fontWeight: 700 }}>{generatedPass.total_visitors} member(s)</span>
                          </div>
                          {generatedPass.group_members && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', flexDirection: 'column', alignItems: 'flex-start', borderTop: '1px dashed var(--border-color)', paddingTop: 4, marginTop: 4 }}>
                              <span style={{ color: 'var(--text-secondary)' }}>Group Members:</span>
                              <span style={{ fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{generatedPass.group_members}</span>
                            </div>
                          )}
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>{t('destination_unit')}:</span>
                            <span style={{ fontWeight: 700 }}>Flat {user?.flat_number}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>{t('guest_purpose')}:</span>
                            <span style={{ fontWeight: 700 }}>{generatedPass.purpose}</span>
                          </div>
                          {generatedPass.parking_slot && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: 'rgba(16, 185, 129, 0.1)', padding: '6px 10px', borderRadius: 6, border: '1px solid var(--success)', marginTop: 6 }}>
                              <span style={{ color: 'var(--success)', fontWeight: 800 }}>🚗 Guest Parking Slot:</span>
                              <span style={{ color: 'var(--success)', fontWeight: 900 }}>{generatedPass.parking_slot}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="glass-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <h4 style={{ fontWeight: 800, fontSize: '1rem' }}>{t('pre_approved_list')}</h4>
                      {visitorPasses.length === 0 ? (
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center' }}>No active passes.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', maxHeight: '25vh' }}>
                          {visitorPasses.map(pass => (
                            <div key={pass.id} style={{ display: 'flex', justify: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 8, backgroundColor: 'var(--bg-tertiary)' }}>
                              <div>
                                <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{pass.name}</span>
                                <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Purpose: {pass.purpose}</p>
                              </div>
                              <span style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--secondary)' }}>{pass.pass_code}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 6: RESIDENT VEHICLES */}
              {activeTab === 'vehicles' && (
                <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 24 }} className="animate-slide-up">
                  {/* Left: Register Vehicle Form */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20, height: 'fit-content' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Car size={24} style={{ color: 'var(--primary)' }} />
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Register Resident Vehicle</h3>
                    </div>
                    
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                      Register your vehicles to log them in the gate security directory. This ensures automated resident entry clearance at gate checkpoints.
                    </p>

                    <form onSubmit={handleRegisterVehicle} style={{ display: 'flex', flexDirection: 'column', gap: 16, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">License Plate Number *</label>
                        <input 
                          type="text" 
                          className="form-control"
                          required
                          placeholder="e.g. TX-77A-9982"
                          value={vehPlate}
                          onChange={(e) => setVehPlate(e.target.value.toUpperCase())}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Brand & Model *</label>
                        <input 
                          type="text" 
                          className="form-control"
                          required
                          placeholder="e.g. Toyota Camry (Silver)"
                          value={vehBrand}
                          onChange={(e) => setVehBrand(e.target.value)}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Vehicle Type</label>
                        <select 
                          className="form-control"
                          value={vehType}
                          onChange={(e) => setVehType(e.target.value)}
                        >
                          <option value="car">Car / Sedan / SUV</option>
                          <option value="bike">Two-Wheeler / Motorcycle</option>
                          <option value="ev">Electric Vehicle (EV)</option>
                        </select>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, backgroundColor: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.1)', color: 'var(--primary)', fontSize: '0.8rem' }}>
                        <Info size={16} />
                        <span>Parking Slot will be automatically allocated by Admin upon request approval.</span>
                      </div>

                      <button type="submit" className="btn btn-primary animate-hover" style={{ alignSelf: 'flex-start', marginTop: 8 }}>
                        Register Vehicle
                      </button>
                    </form>
                  </div>

                  {/* Right: Registered Vehicles Directory */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>My Registered Vehicles</h3>
                    
                    {vehicles.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                        <Car size={48} style={{ color: 'var(--text-tertiary)', marginBottom: 16, opacity: 0.5 }} />
                        <p style={{ fontWeight: 600 }}>No vehicles registered yet.</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Use the registration form on the left to add your first vehicle.</p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {vehicles.map(v => (
                          <div 
                            key={v.id} 
                            style={{ 
                              border: '1px solid var(--border-color)', 
                              borderRadius: 'var(--radius-md)', 
                              padding: 20,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              backgroundColor: 'var(--bg-secondary)',
                              opacity: v.status === 'pending' ? 0.85 : 1
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                <span style={{ 
                                  fontSize: '0.7rem', 
                                  fontWeight: 800, 
                                  textTransform: 'uppercase', 
                                  padding: '2px 8px', 
                                  borderRadius: 4,
                                  backgroundColor: v.vehicle_type === 'ev' ? 'rgba(16, 185, 129, 0.1)' : v.vehicle_type === 'bike' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                                  color: v.vehicle_type === 'ev' ? 'var(--success)' : v.vehicle_type === 'bike' ? 'var(--warning)' : 'var(--primary)'
                                }}>
                                  {v.vehicle_type === 'ev' ? '⚡ EV' : v.vehicle_type === 'bike' ? '🏍️ Two-Wheeler' : '🚗 Car'}
                                </span>
                                {v.status === 'approved' ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Slot: <strong>{v.parking_slot}</strong></span>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Windshield Tag: <code style={{ color: 'var(--primary)', fontWeight: 800 }}>{v.rfid_tag || '⏳ Generating'}</code></span>
                                  </div>
                                ) : v.status === 'rejected' ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    <span style={{ 
                                      fontSize: '0.7rem', 
                                      fontWeight: 700, 
                                      padding: '2px 8px', 
                                      borderRadius: 4,
                                      backgroundColor: 'rgba(239, 68, 68, 0.1)', 
                                      color: 'var(--danger)',
                                      width: 'fit-content'
                                    }}>
                                      ❌ Rejected
                                    </span>
                                    {v.rejection_reason && (
                                      <span style={{ fontSize: '0.75rem', color: 'var(--danger)', fontWeight: 600 }}>
                                        Reason: {v.rejection_reason}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span style={{ 
                                    fontSize: '0.7rem', 
                                    fontWeight: 700, 
                                    padding: '2px 8px', 
                                    borderRadius: 4,
                                    backgroundColor: 'rgba(245, 158, 11, 0.1)', 
                                    color: 'var(--warning)'
                                  }}>
                                    ⏳ Pending Approval
                                  </span>
                                )}
                              </div>
                              <h4 style={{ fontWeight: 800, fontSize: '1.05rem', margin: 0 }}>{v.brand_model}</h4>
                            </div>

                            {/* Realistic License Plate Badge */}
                            <div style={{ 
                              border: v.status === 'approved' ? '2px solid #374151' : '2px dashed var(--border-color)', 
                              backgroundColor: v.status === 'approved' ? '#f3f4f6' : 'rgba(255,255,255,0.02)', 
                              color: v.status === 'approved' ? '#111827' : 'var(--text-secondary)', 
                              padding: '6px 16px', 
                              borderRadius: 4, 
                              fontWeight: 900, 
                              fontFamily: 'monospace', 
                              fontSize: '1.1rem',
                              letterSpacing: '0.05em',
                              boxShadow: v.status === 'approved' ? '0 2px 5px rgba(0,0,0,0.15)' : 'none',
                              borderLeft: v.status === 'approved' ? '8px solid var(--primary)' : '4px solid var(--border-color)',
                              display: 'flex',
                              alignItems: 'center',
                              height: 'fit-content'
                            }}>
                              {v.license_plate}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 5.5: SOCIETY EVENTS & RECOMMENDATIONS */}
              {activeTab === 'events' && (
                <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: 24 }} className="animate-slide-up">
                  
                  {/* AI Settings Left Column */}
                  <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20, height: 'fit-content' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Sparkles size={20} style={{ color: 'var(--primary)' }} />
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>AI Recommendations</h3>
                    </div>
                    
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                      Select your interests to customize your feed. CivicSphere's recommendation engine matches your selected categories and amenity booking history with upcoming society events.
                    </p>

                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 800, marginBottom: 12 }}>Select Interests</h4>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {[
                          { key: 'wellness', label: 'Wellness & Health', icon: '🧘' },
                          { key: 'sports', label: 'Sports & Fitness', icon: '🎾' },
                          { key: 'social', label: 'Social Gatherings', icon: '🍕' },
                          { key: 'tech', label: 'Technology & Learning', icon: '💻' },
                          { key: 'kids', label: 'Kids & Family', icon: '🎨' }
                        ].map(interest => {
                          const isChecked = residentInterests.includes(interest.key);
                          return (
                            <label 
                              key={interest.key}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 12,
                                padding: '10px 14px',
                                borderRadius: 8,
                                border: isChecked ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                                backgroundColor: isChecked ? 'var(--primary-glow)' : 'var(--bg-tertiary)',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                fontSize: '0.85rem',
                                fontWeight: isChecked ? 700 : 500
                              }}
                            >
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleInterest(interest.key)}
                                style={{
                                  accentColor: 'var(--primary)',
                                  width: 16,
                                  height: 16,
                                  cursor: 'pointer'
                                }}
                              />
                              <span>{interest.icon}</span>
                              <span style={{ flex: 1 }}>{interest.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Events Right Column */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                    
                    {/* Recommendations Section */}
                    <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
                      <div style={{ display: 'flex', justify: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>AI Match Feed</h3>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-tertiary)', padding: '4px 8px', borderRadius: 12, fontWeight: 700 }}>
                          Personalized for you
                        </span>
                      </div>
                      
                      {recommendedEvents.length === 0 ? (
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center', padding: 20 }}>No events loaded.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                          {recommendedEvents.map(event => {
                            const hasHighMatch = event.match_score >= 60;
                            return (
                              <div 
                                key={event.id}
                                className="animate-hover"
                                style={{
                                  padding: 18,
                                  borderRadius: 12,
                                  border: hasHighMatch ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid var(--border-color)',
                                  background: hasHighMatch ? 'linear-gradient(135deg, var(--bg-tertiary), rgba(99, 102, 241, 0.03))' : 'var(--bg-tertiary)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 12,
                                  position: 'relative',
                                  overflow: 'hidden'
                                }}
                              >
                                <div style={{
                                  position: 'absolute',
                                  top: 14,
                                  right: 14,
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6
                                }}>
                                  <span className={`badge badge-${hasHighMatch ? 'success' : 'secondary'}`} style={{
                                    fontSize: '0.75rem',
                                    fontWeight: 800,
                                    padding: '4px 8px',
                                    borderRadius: 6,
                                    background: hasHighMatch ? 'linear-gradient(135deg, #10b981, #059669)' : 'var(--border-color)',
                                    color: 'white',
                                    border: 'none',
                                    boxShadow: hasHighMatch ? '0 4px 10px rgba(16, 185, 129, 0.3)' : 'none'
                                  }}>
                                    {event.match_score}% Match
                                  </span>
                                </div>

                                <div style={{ paddingRight: 80 }}>
                                  <span className={`badge badge-primary`} style={{
                                    fontSize: '0.65rem',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    marginBottom: 6,
                                    display: 'inline-block'
                                  }}>
                                    {event.category}
                                  </span>
                                  <h4 style={{ fontWeight: 800, fontSize: '1.05rem', margin: '2px 0 6px 0' }}>{event.title}</h4>
                                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>{event.description}</p>
                                </div>

                                <div style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  fontSize: '0.75rem',
                                  color: 'var(--text-tertiary)',
                                  borderTop: '1px solid var(--border-color)',
                                  paddingTop: 8,
                                  marginTop: 4
                                }}>
                                  <span>📅 {new Date(event.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
                                  <span>⏰ {event.time}</span>
                                  <span>📍 {event.venue}</span>
                                </div>

                                {hasHighMatch && (
                                  <div style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--primary)',
                                    backgroundColor: 'var(--primary-glow)',
                                    padding: '8px 12px',
                                    borderRadius: 6,
                                    fontWeight: 600,
                                    borderLeft: '3px solid var(--primary)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6
                                  }}>
                                    <Sparkles size={12} />
                                    <span>{event.recommendation_reason}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab: COMMUNITY POLLS */}
              {activeTab === 'polls' && (
                <div className="glass-panel animate-slide-up" style={{ padding: 30, display: 'flex', flexDirection: 'column', gap: 24 }}>
                  <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Community Decisions & Polls</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Participate in society polls. Exactly one vote is allowed per unit (Flat {user?.flat_number || 'N/A'}).
                    </p>
                  </div>

                  {polls.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-secondary)' }}>
                      <BarChart2 size={48} style={{ color: 'var(--text-tertiary)', marginBottom: 16, opacity: 0.5 }} />
                      <p style={{ fontWeight: 600 }}>No community polls available at the moment.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 20 }}>
                      {polls.map(poll => {
                        const hasVoted = user?.flat_number && poll.voted_flats.includes(user.flat_number);
                        
                        return (
                          <div 
                            key={poll.id} 
                            style={{ 
                              border: '1px solid var(--border-color)', 
                              borderRadius: 'var(--radius-md)', 
                              padding: 24,
                              backgroundColor: 'var(--bg-secondary)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 16
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                              <div>
                                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                                  {poll.is_active ? (
                                    <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>Active</span>
                                  ) : (
                                    <span className="badge badge-secondary" style={{ fontSize: '0.65rem' }}>Closed</span>
                                  )}
                                  
                                  {hasVoted && (
                                    <span className="badge badge-primary" style={{ fontSize: '0.65rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                                      <CheckCircle size={10} /> Flat {user.flat_number} Voted
                                    </span>
                                  )}
                                </div>
                                <h3 style={{ fontWeight: 800, fontSize: '1.25rem', margin: 0 }}>{poll.question}</h3>
                                {poll.description && (
                                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 6, marginBottom: 0, lineHeight: 1.5 }}>
                                    {poll.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Option selection / Results section */}
                            {(!poll.is_active || hasVoted) ? (
                              /* Render Results (Percentages & Progress Bars) */
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                                {poll.options.map(opt => {
                                  const count = poll.results[opt] || 0;
                                  const pct = poll.total_votes > 0 ? ((count / poll.total_votes) * 100).toFixed(1) : 0;
                                  return (
                                    <div key={opt} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600 }}>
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
                                {!poll.is_active && (
                                  <p style={{ fontSize: '0.75rem', color: 'var(--danger)', margin: '4px 0 0 0', fontWeight: 600 }}>
                                    🔒 This poll has been closed by the board. Voting is locked.
                                  </p>
                                )}
                              </div>
                            ) : (
                              /* Render Vote Options (Actionable Radio-style buttons) */
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                  Cast Your Flat's Vote:
                                </span>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                                  {poll.options.map(opt => (
                                    <button
                                      key={opt}
                                      onClick={() => handleCastVote(poll.id, opt)}
                                      className="btn btn-secondary animate-hover"
                                      style={{
                                        padding: '10px 20px',
                                        fontSize: '0.85rem',
                                        fontWeight: 700,
                                        borderColor: 'var(--primary)',
                                        color: 'var(--primary)',
                                        borderRadius: 8,
                                        backgroundColor: 'transparent'
                                      }}
                                    >
                                      {opt}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-tertiary)', borderTop: '1px solid var(--border-color)', paddingTop: 10, marginTop: 4 }}>
                              <span>Total Votes: <strong>{poll.total_votes}</strong></span>
                              <span>Published: {new Date(poll.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'profile' && (
                <div className="glass-panel animate-slide-up" style={{ padding: 30, display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 600 }}>
                  <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Settings size={20} style={{ color: 'var(--accent-violet)' }} /> Edit Profile
                    </h3>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Update your account username, email, phone number, and password.
                    </p>
                  </div>

                  <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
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
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">New Password (Optional)</label>
                        <input 
                          type="password" 
                          className="form-control" 
                          placeholder="Leave blank to keep current"
                          value={profilePassword}
                          onChange={(e) => setProfilePassword(e.target.value)}
                        />
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Confirm Password</label>
                        <input 
                          type="password" 
                          className="form-control" 
                          placeholder="Confirm new password"
                          value={profileConfirmPassword}
                          disabled={!profilePassword}
                          required={!!profilePassword}
                          onChange={(e) => setProfileConfirmPassword(e.target.value)}
                        />
                      </div>
                    </div>

                    <button 
                      type="submit" 
                      disabled={isUpdatingProfile} 
                      className="btn btn-primary" 
                      style={{ width: '100%', height: 42, marginTop: 10, fontWeight: 700 }}
                    >
                      {isUpdatingProfile ? "Updating..." : "Save Profile Details"}
                    </button>
                  </form>
                </div>
              )}

            </div>
          )}
        </main>
      </div>

      {/* Payment Method Prompt Modal */}
      {isPaymentModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          backdropFilter: 'blur(8px)'
        }}>
          <div className="glass-panel animate-slide-up" style={{
            padding: 30,
            width: '100%',
            maxWidth: 440,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-secondary)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
            color: 'var(--text-primary)'
          }}>
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: '2rem' }}>💳</span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Select Payment Method</h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Please select your preferred payment method to complete the maintenance transaction.
              </p>
            </div>

            <form onSubmit={handlePayBillSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { value: 'upi', label: 'UPI / Google Pay / PhonePe' },
                  { value: 'card', label: 'Credit / Debit Card' },
                  { value: 'netbanking', label: 'Net Banking' },
                  { value: 'cash', label: 'Cash at Management Office' }
                ].map(opt => (
                  <label 
                    key={opt.value} 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 16px',
                      borderRadius: 'var(--radius-sm)',
                      border: paymentMethod === opt.value ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      cursor: 'pointer',
                      background: paymentMethod === opt.value ? 'var(--primary-glow)' : 'transparent',
                      transition: 'all 0.2s',
                      fontWeight: 600,
                      fontSize: '0.9rem'
                    }}
                  >
                    <input 
                      type="radio" 
                      name="payment_method" 
                      value={opt.value}
                      checked={paymentMethod === opt.value}
                      onChange={() => setPaymentMethod(opt.value)}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="btn btn-secondary"
                  style={{ height: 42 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessingPayment}
                  className="btn btn-primary"
                  style={{ height: 42, background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))' }}
                >
                  {isProcessingPayment ? 'Processing...' : 'Authorize Dues'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Successful Modal */}
      {showPaymentSuccessModal && successBillDetails && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1010,
          backdropFilter: 'blur(8px)'
        }}>
          <div className="glass-panel animate-slide-up" style={{
            padding: 30,
            width: '100%',
            maxWidth: 440,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            border: '1px solid var(--success)',
            backgroundColor: 'var(--bg-secondary)',
            boxShadow: '0 20px 40px rgba(16, 185, 129, 0.1)',
            color: 'var(--text-primary)',
            textAlign: 'center'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--success)',
                border: '2px solid var(--success)'
              }}>
                <CheckCircle size={36} />
              </div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--success)' }}>Payment Successful!</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Your transaction has been processed. An official PDF payment receipt has been sent to your registered email: <strong>{user?.email || 'N/A'}</strong>.
              </p>
            </div>

            <div style={{
              backgroundColor: 'var(--bg-tertiary)',
              padding: 16,
              borderRadius: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontSize: '0.85rem',
              textAlign: 'left'
            }}>
              <div style={{ display: 'flex', justify: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Flat Number:</span>
                <span style={{ fontWeight: 700 }}>Flat {user?.flat_number}</span>
              </div>
              <div style={{ display: 'flex', justify: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Billing Month:</span>
                <span style={{ fontWeight: 700 }}>{successBillDetails.month}</span>
              </div>
              <div style={{ display: 'flex', justify: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Amount Authorized:</span>
                <span style={{ fontWeight: 700 }}>${successBillDetails.amount.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justify: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Payment Method:</span>
                <span style={{ fontWeight: 700, textTransform: 'uppercase' }}>{successBillDetails.method}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}>
              <button
                type="button"
                onClick={() => setShowPaymentSuccessModal(false)}
                className="btn btn-primary"
                style={{ height: 42, width: '100%', background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* First-Time Login Onboarding Modal */}
      {isOnboardingOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          backdropFilter: 'blur(10px)'
        }}>
          <div className="glass-panel animate-slide-up" style={{
            padding: 35,
            width: '90%',
            maxWidth: 500,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-secondary)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.4)',
            color: 'var(--text-primary)',
            borderRadius: 16
          }}>
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 8px auto',
                boxShadow: '0 8px 20px rgba(99, 102, 241, 0.3)'
              }}>
                <Building2 size={28} style={{ color: 'white' }} />
              </div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 900 }}>Welcome Home! 🏡</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: 0 }}>
                Let's set up your profile and billing records for flat <strong>{user?.flat_number}</strong>.
              </p>
            </div>

            {/* Stepper Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--bg-tertiary)', padding: 12, borderRadius: 8, fontSize: '0.75rem', fontWeight: 700 }}>
              <span style={{ color: onboardingStep === 1 ? 'var(--primary)' : 'var(--text-secondary)' }}>1. Occupancy Status</span>
              <span style={{ color: 'var(--text-secondary)' }}>➔</span>
              <span style={{ color: onboardingStep === 2 ? 'var(--primary)' : 'var(--text-secondary)' }}>2. Initial Dues</span>
              <span style={{ color: 'var(--text-secondary)' }}>➔</span>
              <span style={{ color: onboardingStep === 3 ? 'var(--primary)' : 'var(--text-secondary)' }}>3. Personalize Feed</span>
            </div>

            {/* STEP 1: Occupancy check */}
            {onboardingStep === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ padding: 16, borderRadius: 8, backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', justify: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Resident Account:</span>
                    <span style={{ fontWeight: 700 }}>{user?.username}</span>
                  </div>
                  <div style={{ display: 'flex', justify: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Assigned Flat:</span>
                    <span style={{ fontWeight: 700 }}>Flat {user?.flat_number}</span>
                  </div>
                  <div style={{ display: 'flex', justify: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Contact Phone:</span>
                    <span style={{ fontWeight: 700 }}>{user?.phone_number || 'N/A'}</span>
                  </div>
                  <div style={{ display: 'flex', justify: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Family Members:</span>
                    <span style={{ fontWeight: 700 }}>{user?.family_members} Member(s)</span>
                  </div>
                </div>
                <button 
                  onClick={() => setOnboardingStep(2)}
                  className="btn btn-primary animate-hover"
                  style={{ height: 42, background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))', fontWeight: 700 }}
                >
                  Verify & Continue
                </button>
              </div>
            )}

            {/* STEP 2: Dues Check */}
            {onboardingStep === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, textAlign: 'center' }}>
                  The Society Management has initialized your billing ledger with your first month's maintenance bill:
                </p>
                <div style={{ padding: 20, borderRadius: 8, backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>AUGUST 2026 MAINTENANCE</span>
                  <span style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--warning)' }}>$150.00</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Due Date: August 10, 2026</span>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button 
                    onClick={() => setOnboardingStep(1)}
                    className="btn btn-secondary"
                    style={{ flex: 1, height: 42 }}
                  >
                    Back
                  </button>
                  <button 
                    onClick={() => setOnboardingStep(3)}
                    className="btn btn-primary animate-hover"
                    style={{ flex: 2, height: 42, background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))', fontWeight: 700 }}
                  >
                    Acknowledge & Next
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Interests Feed */}
            {onboardingStep === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0, textAlign: 'center' }}>
                  Select interests to customize your AI-recommended society events feed:
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {[
                    { key: 'wellness', label: 'Wellness 🧘' },
                    { key: 'sports', label: 'Sports 🎾' },
                    { key: 'social', label: 'Social 🍕' },
                    { key: 'tech', label: 'Technology 💻' },
                    { key: 'kids', label: 'Kids & Hobbies 🎨' }
                  ].map(interest => {
                    const isChecked = residentInterests.includes(interest.key);
                    return (
                      <button
                        key={interest.key}
                        type="button"
                        onClick={() => handleToggleInterest(interest.key)}
                        style={{
                          padding: '10px 14px',
                          borderRadius: 8,
                          border: isChecked ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                          backgroundColor: isChecked ? 'var(--primary-glow)' : 'var(--bg-tertiary)',
                          color: isChecked ? 'var(--primary)' : 'var(--text-primary)',
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          textAlign: 'center',
                          transition: 'all 0.2s'
                        }}
                      >
                        {interest.label}
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                  <button 
                    type="button"
                    onClick={() => setOnboardingStep(2)}
                    className="btn btn-secondary"
                    style={{ flex: 1, height: 42 }}
                  >
                    Back
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      const onboardedKey = 'civicsphere-onboarded-' + user.username;
                      localStorage.setItem(onboardedKey, 'true');
                      setIsOnboardingOpen(false);
                    }}
                    className="btn btn-primary animate-hover"
                    style={{ flex: 2, height: 42, background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))', fontWeight: 700 }}
                  >
                    Get Started! 🎉
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Booking Cancellation Confirmation Modal */}
      {showCancelConfirmModal && bookingToCancel && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          backdropFilter: 'blur(10px)'
        }}>
          <div className="glass-panel animate-slide-up" style={{
            padding: 30,
            width: '90%',
            maxWidth: 450,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-secondary)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            color: 'var(--text-primary)',
            borderRadius: 16
          }}>
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{
                width: 50,
                height: 50,
                borderRadius: '50%',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: 'var(--danger)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 8px auto',
                fontSize: '1.25rem'
              }}>
                ⚠️
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Cancel Reservation?</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                Are you sure you want to release this time slot reservation? This action cannot be undone.
              </p>
            </div>

            {/* Booking Details Card */}
            <div style={{ 
              padding: 16, 
              borderRadius: 8, 
              backgroundColor: 'var(--bg-tertiary)', 
              border: '1px solid var(--border-color)', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: 6,
              fontSize: '0.85rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Amenity:</span>
                <span style={{ fontWeight: 700, textTransform: 'capitalize' }}>
                  {bookingToCancel.amenity_name.replace('_', ' ')}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Date:</span>
                <span style={{ fontWeight: 700 }}>{bookingToCancel.booking_date}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Time Slot:</span>
                <span style={{ fontWeight: 700 }}>{bookingToCancel.time_slot}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button 
                type="button"
                onClick={() => {
                  setShowCancelConfirmModal(false);
                  setBookingToCancel(null);
                }}
                className="btn btn-secondary"
                style={{ flex: 1, height: 40 }}
              >
                Keep Booking
              </button>
              <button 
                type="button"
                onClick={() => {
                  handleCancelBooking(bookingToCancel.id);
                  setShowCancelConfirmModal(false);
                  setBookingToCancel(null);
                }}
                className="btn btn-danger"
                style={{ 
                  flex: 1.2, 
                  height: 40, 
                  backgroundColor: 'var(--danger)', 
                  borderColor: 'var(--danger)',
                  color: '#ffffff',
                  fontWeight: 700 
                }}
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
