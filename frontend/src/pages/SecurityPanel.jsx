import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import { visitorAPI, vehicleAPI, guardAPI, notificationAPI, rfidAPI, handoverAPI, guardLeaveAPI, guardAttendanceAPI, workerAPI, workerAttendanceAPI } from '../services/api';
import { 
  Building2, Key, UserCheck, Eye, LogOut, Sun, Moon, 
  ShieldAlert, Phone, UserPlus, Users, Flame, HeartPulse, ShieldMinus,
  Camera, CheckCircle, AlertTriangle, Sparkles, Car, Shield, FileText, CalendarDays, Settings, Briefcase
} from 'lucide-react';

export default function SecurityPanel() {
  const { user, logout, setUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const { showToast } = useNotification();

  const [activeTab, setActiveTab] = useState('checkin');
  const [shiftType, setShiftType] = useState(user?.shift_type || 'day');
  const [isControlRoomUnlocked, setIsControlRoomUnlocked] = useState(user?.control_room_unlocked || false);

  // Profile settings states
  const [profileUsername, setProfileUsername] = useState(user?.username || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone_number || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dayShiftPasscodeState, setDayShiftPasscodeState] = useState(user?.day_shift_passcode || 'dayguard');
  const [nightShiftPasscodeState, setNightShiftPasscodeState] = useState(user?.night_shift_passcode || 'nightguard');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Shift Handover Log states
  const [handoverLogs, setHandoverLogs] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  // Attendance states
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [showLateCheckInModal, setShowLateCheckInModal] = useState(false);
  const [lateCheckInReason, setLateCheckInReason] = useState('Traffic delay'); // Preset/suggested reason default
  const [showEarlyCheckOutModal, setShowEarlyCheckOutModal] = useState(false);
  const [earlyCheckOutReason, setEarlyCheckOutReason] = useState('Handover completed early'); // Preset default

  const fetchHandoverLogs = async () => {
    try {
      const res = await handoverAPI.getAll();
      setHandoverLogs(res.data);
    } catch (err) {
      console.error("Error fetching shift handover logs:", err);
    }
  };

  const checkLateStatus = () => {
    const now = new Date();
    const hrs = now.getHours();
    const mins = now.getMinutes();
    
    if (shiftType === 'day') {
      if (hrs > 8 || (hrs === 8 && mins > 15)) {
        return true;
      }
    } else {
      if (hrs > 20 || (hrs === 20 && mins > 15) || hrs < 8) {
        return true;
      }
    }
    return false;
  };

  const checkEarlyCheckOutStatus = () => {
    const now = new Date();
    const hrs = now.getHours();
    const mins = now.getMinutes();
    
    if (shiftType === 'day') {
      if (hrs < 19 || (hrs === 19 && mins < 45)) {
        return true;
      }
    } else {
      if (hrs > 20 || hrs < 7 || (hrs === 7 && mins < 45)) {
        return true;
      }
    }
    return false;
  };

  const fetchAttendance = async () => {
    try {
      const res = await guardAttendanceAPI.getHistory();
      setAttendanceHistory(res.data);
      
      const todayStr = new Date().toISOString().split('T')[0];
      const todayRecord = res.data.find(rec => rec.date === todayStr);
      setTodayAttendance(todayRecord || null);
    } catch (err) {
      console.error("Error fetching guard attendance history:", err);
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
      const res = await guardAttendanceAPI.checkIn(lateCheckInReason);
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
      const res = await guardAttendanceAPI.checkOut(earlyCheckOutReason);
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

  const handleAddHandoverNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) {
      return;
    }
    setIsSubmittingNote(true);
    try {
      await handoverAPI.create({ note: newNote.trim() });
      setNewNote('');
      showToast("Shift handover note pinned!", "success");
      fetchHandoverLogs();
    } catch (err) {
      showToast("Failed to post note.", "error");
    }
    setIsSubmittingNote(false);
  };

  // Shift Change Authentication modal states
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [pendingShiftType, setPendingShiftType] = useState('day');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Leave requests states
  const [leavesList, setLeavesList] = useState([]);
  const [leaveDate, setLeaveDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('Medical Emergency');
  const [leaveDescription, setLeaveDescription] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);
  const [leavesThisMonth, setLeavesThisMonth] = useState(0);

  // Worker Check-In/Out states
  const [workersList, setWorkersList] = useState([]);
  const [workerAttendanceToday, setWorkerAttendanceToday] = useState([]);
  const [isLoadingWorkers, setIsLoadingWorkers] = useState(false);
  const [selectedWorkerForCheck, setSelectedWorkerForCheck] = useState(null);
  const [showWorkerLateModal, setShowWorkerLateModal] = useState(false);
  const [showWorkerEarlyModal, setShowWorkerEarlyModal] = useState(false);
  const [workerLateReason, setWorkerLateReason] = useState('Traffic delay');
  const [workerEarlyReason, setWorkerEarlyReason] = useState('Completed assigned duties');
  const [preApprovedGuests, setPreApprovedGuests] = useState([]);
  const isWorkerRegularStaff = (worker) => {
    return worker.category === 'cleaning' || worker.category === 'gardener' || worker.category === 'gardening';
  };

  const isCheckInLate = (worker) => {
    if (!isWorkerRegularStaff(worker)) return false;
    const now = new Date();
    const hrs = now.getHours();
    const mins = now.getMinutes();
    if (hrs > 8 || (hrs === 8 && mins > 15)) {
      return true;
    }
    return false;
  };

  const isCheckOutEarly = (worker) => {
    if (!isWorkerRegularStaff(worker)) return false;
    const now = new Date();
    const hrs = now.getHours();
    const mins = now.getMinutes();
    if (hrs < 19 || (hrs === 19 && mins < 45)) {
      return true;
    }
    return false;
  };

  const fetchWorkersData = async () => {
    setIsLoadingWorkers(true);
    try {
      const workersRes = await workerAPI.getWorkers();
      setWorkersList(workersRes.data);
      
      const attendanceRes = await workerAttendanceAPI.getHistory();
      const todayStr = new Date().toISOString().split('T')[0];
      const todayAttendance = attendanceRes.data.filter(rec => rec.date === todayStr);
      setWorkerAttendanceToday(todayAttendance);
    } catch (err) {
      console.error("Error fetching workers or attendance logs:", err);
      showToast("Failed to load worker data.", "error");
    }
    setIsLoadingWorkers(false);
  };

  const handleWorkerCheckInSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!selectedWorkerForCheck) return;

    try {
      const reason = isCheckInLate(selectedWorkerForCheck) ? workerLateReason : '';
      await workerAttendanceAPI.checkIn(selectedWorkerForCheck.id, reason);
      showToast(`${selectedWorkerForCheck.first_name || selectedWorkerForCheck.username} checked in!`, "success");
      setShowWorkerLateModal(false);
      setSelectedWorkerForCheck(null);
      fetchWorkersData();
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to check in worker.";
      showToast(msg, "error");
    }
  };

  const handleWorkerCheckOutSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!selectedWorkerForCheck) return;

    try {
      const reason = isCheckOutEarly(selectedWorkerForCheck) ? workerEarlyReason : '';
      await workerAttendanceAPI.checkOut(selectedWorkerForCheck.id, reason);
      showToast(`${selectedWorkerForCheck.first_name || selectedWorkerForCheck.username} checked out!`, "success");
      setShowWorkerEarlyModal(false);
      setSelectedWorkerForCheck(null);
      fetchWorkersData();
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to check out worker.";
      showToast(msg, "error");
    }
  };

  const triggerWorkerCheckIn = (worker) => {
    setSelectedWorkerForCheck(worker);
    if (isCheckInLate(worker)) {
      setWorkerLateReason('Traffic delay');
      setShowWorkerLateModal(true);
    } else {
      // Direct check-in if not late or is technical worker
      // We wrap it in a pseudo-submit
      setTimeout(() => {
        workerAttendanceAPI.checkIn(worker.id, '').then(() => {
          showToast(`${worker.first_name || worker.username} checked in!`, "success");
          fetchWorkersData();
        }).catch(err => {
          const msg = err.response?.data?.error || "Failed to check in worker.";
          showToast(msg, "error");
        });
      }, 50);
    }
  };

  const triggerWorkerCheckOut = (worker) => {
    setSelectedWorkerForCheck(worker);
    if (isCheckOutEarly(worker)) {
      setWorkerEarlyReason('Completed assigned duties');
      setShowWorkerEarlyModal(true);
    } else {
      // Direct check-out if not early or is technical worker
      setTimeout(() => {
        workerAttendanceAPI.checkOut(worker.id, '').then(() => {
          showToast(`${worker.first_name || worker.username} checked out!`, "success");
          fetchWorkersData();
        }).catch(err => {
          const msg = err.response?.data?.error || "Failed to check out worker.";
          showToast(msg, "error");
        });
      }, 50);
    }
  };

  const fetchLeaves = async () => {
    try {
      const res = await guardLeaveAPI.getAll();
      setLeavesList(res.data);
      
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const monthlyCount = res.data.filter(l => {
        if (l.status === 'rejected') return false;
        const d = new Date(l.leave_date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      }).length;
      setLeavesThisMonth(monthlyCount);
    } catch (err) {
      showToast("Failed to fetch leaves.", "error");
    }
  };

  const handleRequestLeave = async (e) => {
    e.preventDefault();
    if (!leaveDate) {
      showToast("Please select a date.", "error");
      return;
    }
    
    if (leavesThisMonth >= 4 && !leaveDescription.trim()) {
      showToast("A detailed explanation is required since you have exceeded the limit of 4 leaves.", "error");
      return;
    }

    setIsSubmittingLeave(true);
    try {
      const payload = {
        leave_date: leaveDate,
        return_date: returnDate || leaveDate,
        reason: leaveReason,
        description: leaveDescription,
      };
      await guardLeaveAPI.requestLeave(payload);
      // Success toast removed per user request
      setLeaveDate('');
      setReturnDate('');
      setLeaveDescription('');
      fetchLeaves();
    } catch (err) {
      const errMsg = err.response?.data?.description?.[0] || err.response?.data?.non_field_errors?.[0] || "Failed to request leave.";
      showToast(errMsg, "error");
    }
    setIsSubmittingLeave(false);
  };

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
        phone_number: profilePhone,
        day_shift_passcode: dayShiftPasscodeState,
        night_shift_passcode: nightShiftPasscodeState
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

  // Verify passcode states
  const [passcode, setPasscode] = useState('');
  const [verifiedVisitor, setVerifiedVisitor] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState('');

  // Manual check-in states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [flat, setFlat] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [purpose, setPurpose] = useState('');
  const [manualTotalVisitors, setManualTotalVisitors] = useState(1);
  const [manualGroupMembers, setManualGroupMembers] = useState([]);

  const handleManualTotalVisitorsChange = (val) => {
    const num = Math.max(1, parseInt(val) || 1);
    setManualTotalVisitors(num);
    setManualGroupMembers(prev => {
      const needed = num - 1;
      if (prev.length === needed) return prev;
      if (prev.length < needed) {
        return [...prev, ...Array(needed - prev.length).fill('')];
      }
      return prev.slice(0, needed);
    });
  };

  // Logs list
  const [activeGuests, setActiveGuests] = useState([]);
  const [loading, setLoading] = useState(false);

  // Emergency Broadcast trigger simulation
  const [emergencyAlert, setEmergencyAlert] = useState(null);

  const [residentVehicles, setResidentVehicles] = useState([]);
  const [vehicleSearch, setVehicleSearch] = useState('');

  const fetchResidentVehicles = async () => {
    try {
      const res = await vehicleAPI.getAll();
      setResidentVehicles(Array.isArray(res.data) ? res.data : (res.data?.results || []));
    } catch (err) {
      console.error("Error loading resident vehicles:", err);
      setResidentVehicles([]);
    }
  };
  const [scanLogs, setScanLogs] = useState([]);
  const [barrierState, setBarrierState] = useState('closed');
  const [simulateTagId, setSimulateTagId] = useState('');
  const [simulatePlate, setSimulatePlate] = useState('');
  const [isSimulatingScan, setIsSimulatingScan] = useState(false);

  const fetchScanLogs = async () => {
    try {
      const res = await rfidAPI.getScanLogs();
      setScanLogs(Array.isArray(res.data) ? res.data : (res.data?.results || []));
    } catch (err) {
      console.error("Error loading scan logs:", err);
      setScanLogs([]);
    }
  };

  const handleSimulateScan = async (e) => {
    e.preventDefault();
    if (!simulateTagId && !simulatePlate) {
      showToast("Please enter a Tag ID or License Plate to scan.", "error");
      return;
    }
    setIsSimulatingScan(true);
    try {
      const res = await rfidAPI.simulateScan({
        tag_id: simulateTagId || undefined,
        license_plate: simulatePlate || undefined
      });
      
      const { status, command, guest_name, resident_flat } = res.data;
      if (command === 'open_gate') {
        if (status === 'override') {
          if (guest_name) {
            showToast(`Access Granted: Pre-registered Guest ${guest_name} vehicle recognized visiting Flat ${resident_flat}!`, "success");
          } else {
            showToast("Manual Override: Access Granted for Pending Resident Vehicle!", "success");
          }
        } else {
          showToast("Access Granted: Resident Vehicle Authorized!", "success");
        }
        setBarrierState('opening');
        setTimeout(() => {
          setBarrierState('open');
        }, 1500);
        setTimeout(() => {
          setBarrierState('closed');
        }, 6000);
      } else {
        showToast("Access Denied: Vehicle unauthorized or pending approval.", "error");
        setBarrierState('denied');
        setTimeout(() => {
          setBarrierState('closed');
        }, 5000);
      }
      
      setSimulateTagId('');
      setSimulatePlate('');
      fetchScanLogs();
      fetchResidentVehicles();
    } catch (err) {
      showToast("RFID Simulation failed.", "error");
    }
    setIsSimulatingScan(false);
  };

  const handleManualOverrideScan = async (vehicle) => {
    setIsSimulatingScan(true);
    try {
      const res = await rfidAPI.simulateScan({
        tag_id: vehicle.rfid_tag || undefined,
        license_plate: vehicle.license_plate || undefined,
        override: true
      });
      
      const { status, command } = res.data;
      if (command === 'open_gate') {
        showToast(`Manual Override: Access Granted for Flat ${vehicle.resident_flat} (${vehicle.resident_name})`, "success");
        setBarrierState('opening');
        setTimeout(() => {
          setBarrierState('open');
        }, 1500);
        setTimeout(() => {
          setBarrierState('closed');
        }, 6000);
      } else {
        showToast("Manual Override failed.", "error");
      }
      fetchScanLogs();
      fetchResidentVehicles();
    } catch (err) {
      showToast("Manual Override failed.", "error");
    }
    setIsSimulatingScan(false);
  };

  // Load scan logs and resident vehicles when active tab is vehicles or worker_gate
  useEffect(() => {
    if (activeTab === 'vehicles') {
      fetchScanLogs();
      fetchResidentVehicles();
    }
    if (activeTab === 'worker_gate') {
      fetchWorkersData();
    }
  }, [activeTab]);
  const fetchActiveGuests = async () => {
    setLoading(true);
    try {
      const res = await visitorAPI.getAll();
      setActiveGuests(res.data.filter(g => g.status === 'inside'));
      setPreApprovedGuests(res.data.filter(g => g.status === 'pre_approved' && g.vehicle_number));
    } catch (err) {
      console.error("Error loading visitor logs:", err);
    }
    setLoading(false);
  };

  const fetchVehicleLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await vehicleAPI.getAll();
      setVehicleLogs(res.data);
    } catch (err) {
      console.error(err);
    }
    setLoadingLogs(false);
  };

  const handleTriggerShiftChange = (newShift) => {
    if (newShift === shiftType) return;
    setPendingShiftType(newShift);
    setAuthPassword('');
    setAuthError('');
    setIsShiftModalOpen(true);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsAuthenticating(true);
    try {
      const res = await guardAPI.updateShift(pendingShiftType, authPassword);
      setShiftType(res.data.shift_type);
      
      const updatedUser = { ...user, shift_type: res.data.shift_type };
      sessionStorage.setItem('civicsphere-user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      setIsShiftModalOpen(false);
    } catch (err) {
      const errMsg = err.response?.data?.error || "Authentication failed. Please check your password.";
      setAuthError(errMsg);
    }
    setIsAuthenticating(false);
  };

  useEffect(() => {
    fetchActiveGuests();
    fetchVehicleLogs();
    fetchHandoverLogs();
    fetchAttendance();
    fetchWorkersData();
  }, []);

  const handleScanPlate = async () => {
    setScanningState('scanning');
    setScannedLog(null);
    
    setTimeout(async () => {
      const mockPlates = [
        { plate: "MH-12-AB-1234", owner: "Aarya Patel", flat: "A-102", type: "Car", isResident: true },
        { plate: "GJ-01-XY-5678", owner: "Karan Shah", flat: "B-304", type: "Bike", isResident: true },
        { plate: "DL-03-CC-8888", owner: "Raj Sharma (Guest)", flat: "C-101", type: "Car", isResident: false },
        { plate: "KA-51-ZZ-0909", owner: "Unknown Vehicle", flat: "", type: "Truck", isResident: false }
      ];
      
      const selected = mockPlates[Math.floor(Math.random() * mockPlates.length)];
      
      try {
        const res = await vehicleAPI.create({
          plate_number: selected.plate,
          owner_name: selected.owner,
          flat_number: selected.flat,
          vehicle_type: selected.type,
          is_resident: selected.isResident,
          confidence_score: parseFloat((95 + Math.random() * 4.9).toFixed(2))
        });
        setScannedLog(res.data);
        fetchVehicleLogs();
      } catch (err) {
        showToast("Error logging scanned vehicle access log.", "error");
      }
      setScanningState('done');
    }, 1800);
  };

  const getSecurityTabLabel = (id) => {
    const labels = {
      en: {
        checkin: "Verify Passcode",
        manual: "Manual Entry",
        inside: "Guests Inside",
        emergency: "Emergency Alert",
        ocr: "AI OCR Scanner"
      }
    };
    return labels['en']?.[id] || id;
  };

  // Verify code
  const handleVerifyPasscode = async (e) => {
    e.preventDefault();
    setVerifyError('');
    setVerifySuccess('');
    setVerifiedVisitor(null);

    if (!passcode) return;
    try {
      const res = await visitorAPI.verifyPasscode(passcode);
      if (res.data.valid) {
        setVerifiedVisitor(res.data.visitor);
        setVerifySuccess("Passcode verified successfully!");
      }
    } catch (err) {
      setVerifyError(err.response?.data?.error || "Passcode verification failed.");
    }
  };

  // Perform passcode checkin
  const handlePasscodeCheckin = async () => {
    if (!verifiedVisitor) return;
    const vehicleNum = verifiedVisitor.vehicle_number;
    try {
      const res = await visitorAPI.verifyPasscode(passcode, 'checkin');
      setVerifySuccess(res.data.message || 'Check-in registered successfully!');
      setVerifiedVisitor(null);
      setPasscode('');
      fetchActiveGuests();
      
      // Automatically trigger gate opening override if pre-registered guest has a vehicle
      if (vehicleNum) {
        rfidAPI.simulateScan({ license_plate: vehicleNum, override: true }).then(() => {
          setBarrierState('opening');
          setTimeout(() => {
            setBarrierState('open');
          }, 1500);
          setTimeout(() => {
            setBarrierState('closed');
          }, 6000);
          fetchScanLogs();
        }).catch(err => console.error("RFID simulation error for pre-registered guest:", err));
      }
    } catch (err) {
      setVerifyError(err.response?.data?.error || "Error checking in guest.");
    }
  };

  // Perform Manual entry checkin
  const handleManualCheckin = async (e) => {
    e.preventDefault();
    if (!name || !phone || !flat || !purpose) {
      showToast("Please fill all required fields.", "error");
      return;
    }

    try {
      const res = await visitorAPI.createPass({
        name,
        phone,
        flat_number: flat,
        vehicle_number: vehicle || null,
        purpose,
        total_visitors: manualTotalVisitors,
        group_members: manualGroupMembers.filter(m => m.trim()).join(', ') || null
      });
      // Show assigned parking slot toast if any!
      if (res.data.parking_slot) {
        showToast(`Manual visitor checked in! Reserved Parking Slot: ${res.data.parking_slot}`, "success");
      } else {
        showToast("Manual visitor checked in successfully!", "success");
      }
      
      // Automatically trigger gate opening override if manual visitor has a vehicle
      if (vehicle) {
        rfidAPI.simulateScan({ license_plate: vehicle, override: true }).then(() => {
          setBarrierState('opening');
          setTimeout(() => {
            setBarrierState('open');
          }, 1500);
          setTimeout(() => {
            setBarrierState('closed');
          }, 6000);
          fetchScanLogs();
        }).catch(err => console.error("RFID simulation error for manual guest:", err));
      }
      
      // Reset form
      setName('');
      setPhone('');
      setFlat('');
      setVehicle('');
      setPurpose('');
      setManualTotalVisitors(1);
      setManualGroupMembers([]);
      fetchActiveGuests();
      setActiveTab('inside');
    } catch (err) {
      showToast("Error checking in manual visitor.", "error");
    }
  };

  // Perform checkout
  const handleCheckout = async (id) => {
    try {
      await visitorAPI.checkout(id);
      fetchActiveGuests();
    } catch (err) {
      console.error(err);
    }
  };

  // Trigger emergency broadcast
  const triggerEmergency = async (type) => {
    const alerts = {
      fire: "🔥 FIRE EMERGENCY BROADCAST SENT: All residents and fire fighters alerted. Evacuate common lobbies immediately.",
      medical: "🚑 MEDICAL EMERGENCY BROADCAST SENT: First responders and gate staff directed to unit location. Emergency access cleared.",
      security: "🚨 INTRUDER ALERT / SECURITY THREAT BROADCAST SENT: Security gates sealed. Residents requested to stay inside and lock doors."
    };
    
    try {
      await notificationAPI.create({
        title: `🚨 Emergency Alert: ${type.toUpperCase()}`,
        message: alerts[type],
        notification_type: 'emergency'
      });
    } catch (err) {
      console.error("Error triggering emergency alarm in backend:", err);
    }
    
    setEmergencyAlert(alerts[type]);
    // Clear alert after 8 seconds
    setTimeout(() => {
      setEmergencyAlert(null);
    }, 8000);
  };

  if (!isControlRoomUnlocked) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-primary)',
        padding: 20
      }}>
        {/* Floating Top Header */}
        <div style={{ position: 'absolute', top: 20, right: 20, display: 'flex', gap: 12 }}>
          <button onClick={logout} className="btn btn-secondary" style={{ padding: '8px 16px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <LogOut size={16} /> Back to Login
          </button>
        </div>

        <div className="glass-panel animate-slide-up" style={{
          width: '100%',
          maxWidth: 620,
          padding: 40,
          display: 'flex',
          flexDirection: 'column',
          gap: 30,
          border: '1px solid var(--border-color)',
          textAlign: 'center'
        }}>
          <div>
            <div style={{
              background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))',
              padding: 14,
              borderRadius: 12,
              color: 'white',
              display: 'inline-flex',
              alignItems: 'center',
              marginBottom: 16
            }}>
              <Building2 size={32} />
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>CivicSphere Security Terminal</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 6 }}>
              Enter your shift access passcode to authorize control-room access.
            </p>
          </div>

          {/* Authentication Section */}
          <form onSubmit={async (e) => {
            e.preventDefault();
            setAuthError('');
            setIsAuthenticating(true);
            try {
              // Pass null for shift_type to let the backend auto-detect based on the passcode
              const res = await guardAPI.updateShift(null, authPassword);
              setShiftType(res.data.shift_type);
              
              const updatedUser = { ...user, shift_type: res.data.shift_type, control_room_unlocked: true };
              sessionStorage.setItem('civicsphere-user', JSON.stringify(updatedUser));
              setUser(updatedUser);
              setIsControlRoomUnlocked(true);
            } catch (err) {
              const errMsg = err.response?.data?.error || "Authentication failed: Incorrect passcode.";
              setAuthError(errMsg);
            }
            setIsAuthenticating(false);
          }} style={{ display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'left' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Shift Passcode *</label>
              <input 
                type="password"
                required
                className="form-control"
                placeholder="Enter Day (dayguard) or Night (nightguard) passcode"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
              />
            </div>

            {authError && (
              <div style={{ color: 'var(--danger)', fontSize: '0.8rem', padding: '10px 14px', backgroundColor: 'var(--danger-bg)', borderRadius: 6, fontWeight: 600 }}>
                ⚠️ {authError}
              </div>
            )}

            <button 
              type="submit" 
              disabled={isAuthenticating}
              className="btn btn-primary" 
              style={{ width: '100%', height: 46, background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))' }}
            >
              {isAuthenticating ? 'Verifying Shift Authorization...' : 'Sign In to Terminal Control Room'}
            </button>
          </form>
        </div>
      </div>
    );
  }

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

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { id: 'handover', label: 'Shift Handover Log', icon: <FileText size={18} /> },
              { id: 'checkin', label: 'Verify Passcode', icon: <Key size={18} /> },
              { id: 'worker_gate', label: 'Worker Gate Logs', icon: <Briefcase size={18} /> },
              { id: 'manual', label: 'Manual Entry', icon: <UserPlus size={18} /> },
              { id: 'inside', label: 'Guests Inside', icon: <Users size={18} />, badge: activeGuests.length },
              { id: 'vehicles', label: 'RFID Gate & Vehicles', icon: <Car size={18} /> },
              { id: 'emergency', label: 'Emergency Alert', icon: <ShieldAlert size={18} /> },
              { id: 'leaves', label: 'Leave Requests', icon: <CalendarDays size={18} /> },
              { id: 'profile', label: 'Edit Profile', icon: <Settings size={18} /> },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'handover') fetchHandoverLogs();
                  if (tab.id === 'inside') fetchActiveGuests();
                  if (tab.id === 'worker_gate') fetchWorkersData();
                  if (tab.id === 'vehicles') {
                    fetchResidentVehicles();
                    fetchScanLogs();
                  }
                  if (tab.id === 'leaves') fetchLeaves();
                }}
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
                  <span className="badge badge-warning" style={{ padding: '2px 6px', fontSize: '0.65rem' }}>{tab.badge}</span>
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

      {/* Main Security Area */}
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        height: '100vh', 
        overflowY: 'auto',
        transition: 'all 0.5s ease',
        background: shiftType === 'night' ? 'radial-gradient(circle at top right, rgba(30, 27, 75, 0.25), var(--bg-primary))' : 'var(--bg-primary)'
      }}>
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
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Gate Security Terminal</h1>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              Welcome back, Guard {user?.username} | Gate 1 Active | 
              <span style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                gap: 4, 
                padding: '2px 8px', 
                borderRadius: 12, 
                fontSize: '0.65rem', 
                fontWeight: 800,
                backgroundColor: shiftType === 'day' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(99, 102, 241, 0.15)',
                color: shiftType === 'day' ? '#f59e0b' : '#818cf8',
                border: shiftType === 'day' ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(99, 102, 241, 0.3)'
              }}>
                {shiftType === 'day' ? '☀️ ACTIVE DAY DUTY' : '🌙 ACTIVE NIGHT DUTY'}
              </span>
            </p>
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
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, var(--secondary), var(--primary))', display: 'flex', alignItems: 'center', justify: 'center', color: 'white', fontWeight: 800 }}>
                <span style={{ margin: 'auto' }}>S</span>
              </div>
              <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>Security Guard</span>
            </div>
          </div>
        </header>

        <main className="main-content" style={{ flex: 1, padding: 30 }}>
          {emergencyAlert && (
            <div className="glass-panel animate-slide-up" style={{ 
              borderColor: 'var(--danger)', 
              background: 'var(--danger-bg)', 
              color: 'var(--danger)', 
              padding: 20, 
              marginBottom: 24,
              borderRadius: 'var(--radius-md)',
              fontWeight: 700,
              fontSize: '0.95rem',
              display: 'flex',
              gap: 16,
              alignItems: 'center'
            }}>
              <ShieldAlert size={28} />
              <span>{emergencyAlert}</span>
            </div>
          )}


          {/* Tab 0: SHIFT HANDOVER LOG */}
          {activeTab === 'handover' && (
            <div className="glass-panel animate-slide-up" style={{ padding: 30, maxWidth: 650, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
                <FileText size={28} style={{ color: 'var(--primary)' }} />
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0 }}>Shift Handover Notebook 📓</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                    Pass critical status updates and logs to the next shift guard. Notes are archived after 24 hours.
                  </p>
                </div>
              </div>

              {/* Note Input Form */}
              <form onSubmit={handleAddHandoverNote} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700 }}>Write Shift Note</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    placeholder="e.g. Note: Elevator in Wing A is Under maintenance today. Water tanker arriving at 4 PM"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    style={{ fontSize: '0.9rem', resize: 'none' }}
                    required
                  />
                </div>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ height: 40, fontWeight: 700, alignSelf: 'flex-end', padding: '0 24px' }}
                  disabled={isSubmittingNote}
                >
                  {isSubmittingNote ? 'Pinning...' : 'Pin Note to Board'}
                </button>
              </form>

              {/* Active Notes List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 10 }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Active Notes Board</span>
                  <span className="badge badge-primary" style={{ fontSize: '0.75rem', padding: '2px 6px' }}>{handoverLogs.length}</span>
                </h3>

                {handoverLogs.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                    <p style={{ fontWeight: 600, margin: 0 }}>Notebook is empty. No active notes in the last 24 hours.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {handoverLogs.map(log => {
                      const logTime = new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                      const logDate = new Date(log.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });
                      return (
                        <div 
                          key={log.id} 
                          className="glass-panel"
                          style={{ 
                            padding: 16, 
                            borderRadius: 'var(--radius-md)', 
                            backgroundColor: 'var(--bg-secondary)', 
                            border: '1px solid var(--border-color)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8
                          }}
                        >
                          <p style={{ fontSize: '0.9rem', margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.5, fontWeight: 600 }}>
                            {log.note}
                          </p>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-tertiary)', borderTop: '1px solid var(--border-color)', paddingTop: 10, marginTop: 4 }}>
                            <span style={{ fontWeight: 700 }}>✍️ Guard {log.guard_username}</span>
                            <span>{logDate}, {logTime}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 1: VERIFY PASSCODE */}
          {activeTab === 'checkin' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 24 }}>
              {/* Passcode Submission Card */}
              <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>{t('passcode_checkin')}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Enter the 6-digit visitor pass code generated by the resident.
                </p>

                <form onSubmit={handleVerifyPasscode} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t('visitor_passcode')}</label>
                    <input 
                      type="text" 
                      className="form-control"
                      maxLength={6}
                      required
                      placeholder="e.g. 982341"
                      style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '0.15em', textAlign: 'center', height: 60 }}
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ height: 46 }}>
                    {t('btn_submit')}
                  </button>
                </form>

                {verifyError && (
                  <div style={{ color: 'var(--danger)', fontSize: '0.85rem', padding: 12, backgroundColor: 'var(--danger-bg)', borderRadius: 8, fontWeight: 600 }}>
                    ⚠️ {verifyError}
                  </div>
                )}

                {verifySuccess && (
                  <div style={{ color: 'var(--success)', fontSize: '0.85rem', padding: 12, backgroundColor: 'var(--success-bg)', borderRadius: 8, fontWeight: 600 }}>
                    ✅ {verifySuccess}
                  </div>
                )}
              </div>

              {/* Verify Result display */}
              <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                {verifiedVisitor ? (
                  <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 style={{ fontWeight: 800, fontSize: '1.1rem' }}>{t('pass_details')}</h4>
                      <span className="badge badge-success">{t('approved')}</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.9rem' }}>
                      <div style={{ display: 'flex', justify: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{t('visitor_name')}:</span>
                        <span style={{ fontWeight: 700 }}>{verifiedVisitor.name}</span>
                      </div>
                      <div style={{ display: 'flex', justify: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{t('visitor_phone')}:</span>
                        <span style={{ fontWeight: 700 }}>{verifiedVisitor.phone}</span>
                      </div>
                      <div style={{ display: 'flex', justify: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{t('destination_unit')}:</span>
                        <span style={{ fontWeight: 700 }}>Flat {verifiedVisitor.flat_number}</span>
                      </div>
                      <div style={{ display: 'flex', justify: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{t('purpose')}:</span>
                        <span style={{ fontWeight: 700 }}>{verifiedVisitor.purpose}</span>
                      </div>
                      <div style={{ display: 'flex', justify: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Total Visitors:</span>
                        <span style={{ fontWeight: 700 }}>{verifiedVisitor.total_visitors} member(s)</span>
                      </div>
                      {verifiedVisitor.group_members && (
                        <div style={{ display: 'flex', justify: 'space-between', flexDirection: 'column', alignItems: 'flex-start', borderTop: '1px dashed var(--border-color)', paddingTop: 4, marginTop: 4 }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Group Members:</span>
                          <span style={{ fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{verifiedVisitor.group_members}</span>
                        </div>
                      )}
                      {verifiedVisitor.vehicle_number && (
                        <div style={{ display: 'flex', justify: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{t('vehicle_no')}:</span>
                          <span style={{ fontWeight: 700, fontFamily: 'monospace' }}>{verifiedVisitor.vehicle_number}</span>
                        </div>
                      )}
                      {verifiedVisitor.parking_slot && (
                        <div style={{ display: 'flex', justify: 'space-between', backgroundColor: 'rgba(16, 185, 129, 0.1)', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--success)', marginTop: 8 }}>
                          <span style={{ color: 'var(--success)', fontWeight: 800 }}>🚗 Guest Parking Slot:</span>
                          <span style={{ color: 'var(--success)', fontWeight: 900 }}>{verifiedVisitor.parking_slot}</span>
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={handlePasscodeCheckin}
                      className="btn"
                      style={{ backgroundColor: 'var(--success)', color: 'white', fontWeight: 700, width: '100%', height: 46 }}
                    >
                      <UserCheck size={18} /> Register Gate Check-In
                    </button>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px 0' }}>
                    <Key size={48} style={{ color: 'var(--text-tertiary)', marginBottom: 12 }} />
                    <p style={{ fontWeight: 600 }}>Enter passcode in the panel to display visitor details.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: MANUAL ENTRY */}
          {activeTab === 'manual' && (
            <div className="glass-panel" style={{ padding: 30, maxWidth: 600, margin: '0 auto' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 20 }}>{t('manual_entry')}</h2>

              <form onSubmit={handleManualCheckin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">{t('visitor_name')} *</label>
                  <input 
                    type="text" 
                    className="form-control"
                    required
                    placeholder="e.g. Samuel Wilson"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">{t('visitor_phone')} *</label>
                  <input 
                    type="text" 
                    className="form-control"
                    required
                    placeholder="e.g. 555-0192-384"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t('destination_unit')} *</label>
                    <input 
                      type="text" 
                      className="form-control"
                      required
                      placeholder="e.g. A-102"
                      value={flat}
                      onChange={(e) => setFlat(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t('vehicle_no')}</label>
                    <input 
                      type="text" 
                      className="form-control"
                      placeholder="e.g. NY-99-A"
                      value={vehicle}
                      onChange={(e) => setVehicle(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">{t('purpose')} *</label>
                  <input 
                    type="text" 
                    className="form-control"
                    required
                    placeholder="e.g. Delivery, Plumbing Repair, Guest"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Total Guest Members</label>
                  <input 
                    type="number" 
                    min="1" 
                    className="form-control"
                    value={manualTotalVisitors}
                    onChange={(e) => handleManualTotalVisitorsChange(e.target.value)}
                  />
                </div>

                {manualTotalVisitors > 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, border: '1px dashed var(--border-color)', borderRadius: 8, backgroundColor: 'var(--bg-secondary)' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Enter Additional Guest Names:</span>
                    {manualGroupMembers.map((member, idx) => (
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
                            const updated = [...manualGroupMembers];
                            updated[idx] = e.target.value;
                            setManualGroupMembers(updated);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 46 }}>
                  {t('btn_submit')}
                </button>
              </form>
            </div>
          )}

          {/* Tab 3: GUESTS INSIDE */}
          {activeTab === 'inside' && (
            <div className="glass-panel" style={{ padding: 30 }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: 20 }}>Guests Currently Inside premises ({activeGuests.length})</h2>
              {activeGuests.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0' }}>
                  <Users size={48} style={{ color: 'var(--text-tertiary)', marginBottom: 12 }} />
                  <p style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>No guests registered inside society right now.</p>
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      <th style={{ padding: 12 }}>Visitor</th>
                      <th style={{ padding: 12, textAlign: 'center' }}>Total Members</th>
                      <th style={{ padding: 12 }}>Phone</th>
                      <th style={{ padding: 12 }}>Flat Unit</th>
                      <th style={{ padding: 12 }}>Vehicle</th>
                      <th style={{ padding: 12 }}>Entry Time</th>
                      <th style={{ padding: 12, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeGuests.map(guest => (
                      <tr key={guest.id} style={{ borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                        <td style={{ padding: 12, fontWeight: 700 }}>
                          <div>{guest.name}</div>
                          {guest.group_members && (
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 500, marginTop: 2 }}>
                              Group: {guest.group_members}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: 12, fontWeight: 700, textAlign: 'center' }}>
                          <span className="badge badge-secondary" style={{ padding: '4px 8px', fontSize: '0.8rem' }}>
                            {guest.total_visitors || 1}
                          </span>
                        </td>
                        <td style={{ padding: 12 }}>{guest.phone}</td>
                        <td style={{ padding: 12, fontWeight: 600 }}>Flat {guest.flat_number}</td>
                        <td style={{ padding: 12, fontFamily: 'monospace' }}>{guest.vehicle_number || 'N/A'}</td>
                        <td style={{ padding: 12 }}>{new Date(guest.check_in_time).toLocaleTimeString()}</td>
                        <td style={{ padding: 12, textAlign: 'right' }}>
                          <button 
                            onClick={() => handleCheckout(guest.id)}
                            className="btn btn-danger" 
                            style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                          >
                            Check-Out
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Tab: RESIDENT VEHICLES & RFID GATE CONTROL */}
          {activeTab === 'vehicles' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.3fr', gap: 24 }} className="animate-slide-up">
              
              {/* Left Column: RFID Boom Barrier Terminal */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                
                {/* Visual Boom Barrier Simulator Card */}
                <div className="glass-panel" style={{ padding: 24, border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Shield size={20} style={{ color: 'var(--primary)' }} />
                    RFID Windshield Gate Monitor
                  </h3>
                  
                  {/* Gate Graphic */}
                  <div style={{ 
                    height: 180, 
                    backgroundColor: 'var(--bg-primary)', 
                    borderRadius: 8, 
                    border: '1px solid var(--border-color)', 
                    position: 'relative', 
                    overflow: 'hidden', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    justifyContent: 'flex-end',
                    padding: 16
                  }}>
                    {/* Status Light */}
                    <div style={{ position: 'absolute', top: 16, right: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ 
                        width: 12, 
                        height: 12, 
                        borderRadius: '50%', 
                        backgroundColor: barrierState === 'open' ? 'var(--success)' : barrierState === 'opening' ? 'var(--warning)' : barrierState === 'denied' ? 'var(--danger)' : 'var(--danger)',
                        boxShadow: barrierState === 'open' ? '0 0 10px var(--success)' : barrierState === 'opening' ? '0 0 10px var(--warning)' : '0 0 10px var(--danger)',
                        display: 'inline-block'
                      }}></span>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                        {barrierState}
                      </span>
                    </div>

                    {/* Boom Barrier Hinge / Post */}
                    <div style={{ 
                      width: 24, 
                      height: 50, 
                      backgroundColor: '#374151', 
                      position: 'absolute', 
                      bottom: 0, 
                      left: 40,
                      borderRadius: '4px 4px 0 0',
                      zIndex: 10
                    }}></div>

                    {/* Boom Arm */}
                    <div style={{ 
                      width: 160, 
                      height: 10, 
                      background: 'repeating-linear-gradient(45deg, #f59e0b, #f59e0b 10px, #1f2937 10px, #1f2937 20px)', 
                      position: 'absolute', 
                      bottom: 24, 
                      left: 50,
                      transformOrigin: '0% 50%',
                      transform: barrierState === 'open' ? 'rotate(-90deg)' : barrierState === 'opening' ? 'rotate(-45deg)' : 'rotate(0deg)',
                      transition: 'transform 1s ease-in-out',
                      borderRadius: 5,
                      boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
                    }}></div>

                    {/* Ground Line */}
                    <div style={{ width: '100%', height: 4, backgroundColor: '#4b5563' }}></div>
                  </div>

                  {/* Status Banner */}
                  <div style={{ 
                    padding: 12, 
                    borderRadius: 6, 
                    backgroundColor: barrierState === 'open' ? 'rgba(16, 185, 129, 0.1)' : barrierState === 'opening' ? 'rgba(245, 158, 11, 0.1)' : barrierState === 'denied' ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-primary)',
                    border: '1px solid ' + (barrierState === 'open' ? 'var(--success)' : barrierState === 'opening' ? 'var(--warning)' : barrierState === 'denied' ? 'var(--danger)' : 'var(--border-color)'),
                    textAlign: 'center',
                    fontWeight: 800,
                    fontSize: '0.85rem'
                  }}>
                    {barrierState === 'open' && <span style={{ color: 'var(--success)' }}>🟢 BOOM BARRIER OPENED - PROCEED SAFELY</span>}
                    {barrierState === 'opening' && <span style={{ color: 'var(--warning)' }}>🟡 AUTOMATED MOTOR DETECTED TAG - OPENING...</span>}
                    {barrierState === 'denied' && <span style={{ color: 'var(--danger)' }}>🔴 ACCESS DENIED - TAG NOT APPROVED / REJECTED</span>}
                    {barrierState === 'closed' && <span style={{ color: 'var(--text-secondary)' }}>⚪ SCANNER ACTIVE - Windshield Sticker approach scan pending...</span>}
                  </div>
                </div>

                {/* RFID wind shield tag scanner simulator tool */}
                <div className="glass-panel" style={{ padding: 24, border: '1px solid var(--border-color)' }}>
                  <h4 style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 14 }}>
                    Windshield RFID Tag Simulator
                  </h4>
                  <form onSubmit={handleSimulateScan} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                          Simulate Windshield Tag ID
                        </label>
                        <input 
                          type="text" 
                          className="form-control"
                          placeholder="e.g. RF-A101"
                          value={simulateTagId}
                          onChange={(e) => setSimulateTagId(e.target.value)}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                          Simulate License Plate
                        </label>
                        <input 
                          type="text" 
                          className="form-control"
                          placeholder="e.g. TX-77A-9982"
                          value={simulatePlate}
                          onChange={(e) => setSimulatePlate(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Preloaded test chips */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                          🚗 Resident Vehicles (Click to Autofill):
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {(Array.isArray(residentVehicles) ? residentVehicles : []).map((v, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setSimulateTagId(v.rfid_tag || '');
                                setSimulatePlate(v.license_plate || '');
                              }}
                              className="animate-hover"
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '4px 8px',
                                borderRadius: 6,
                                border: '1px solid ' + (v.status === 'approved' ? 'var(--border-color)' : '#f59e0b'),
                                backgroundColor: v.status === 'approved' ? 'var(--bg-primary)' : 'rgba(245, 158, 11, 0.05)',
                                color: v.status === 'approved' ? 'var(--text-secondary)' : '#d97706',
                                cursor: 'pointer'
                              }}
                            >
                              Flat {v.resident_flat} ({v.status === 'approved' ? 'Approved' : 'Pending'}): {v.license_plate}
                            </button>
                          ))}
                        </div>
                      </div>

                      {preApprovedGuests.length > 0 && (
                        <div>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                            🎟️ Pre-Registered Guest Vehicles (Click to Autofill):
                          </span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {preApprovedGuests.map((visitor, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setSimulateTagId('');
                                  setSimulatePlate(visitor.vehicle_number);
                                }}
                                className="animate-hover"
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  padding: '4px 8px',
                                  borderRadius: 6,
                                  border: '1px solid var(--primary)',
                                  backgroundColor: 'rgba(99, 102, 241, 0.05)',
                                  color: 'var(--primary)',
                                  cursor: 'pointer'
                                }}
                              >
                                {visitor.name} (Flat {visitor.flat_number}): {visitor.vehicle_number}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <button 
                      type="submit" 
                      disabled={isSimulatingScan}
                      className="btn btn-primary"
                      style={{ width: '100%', height: 40 }}
                    >
                      {isSimulatingScan ? 'Processing RFID Tag...' : 'Simulate RFID Gate Approach'}
                    </button>
                  </form>
                </div>
              </div>

              {/* Right Column: Live RFID Gate Logs & Resident Vehicle Database */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                
                {/* Live RFID Logs */}
                <div className="glass-panel" style={{ padding: 24, border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>
                      Gate RFID Scanner Logs
                    </h3>
                  </div>
                  
                  {(!Array.isArray(scanLogs) || scanLogs.length === 0) ? (
                    <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-secondary)' }}>
                      <Eye size={28} style={{ opacity: 0.4, marginBottom: 8 }} />
                      <p style={{ fontSize: '0.8rem', fontWeight: 600 }}>No windshield scans captured yet.</p>
                    </div>
                  ) : (
                    <div style={{ maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(Array.isArray(scanLogs) ? scanLogs : []).slice(0, 5).map(log => (
                        <div 
                          key={log.id} 
                          style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center', 
                            padding: 10, 
                            borderRadius: 6, 
                            backgroundColor: 'var(--bg-primary)', 
                            borderLeft: '4px solid ' + (log.status === 'authorized' ? 'var(--success)' : 'var(--danger)')
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 800 }}>
                              {log.brand_model !== 'N/A' ? log.brand_model : `Plate: ${log.license_plate}`}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                              Flat {log.resident_flat} • Tag: <code style={{ color: 'var(--primary)' }}>{log.tag_id}</code>
                            </span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                            <span style={{ 
                              fontSize: '0.65rem', 
                              fontWeight: 700, 
                              padding: '2px 6px', 
                              borderRadius: 4, 
                              backgroundColor: log.status === 'authorized' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                              color: log.status === 'authorized' ? 'var(--success)' : 'var(--danger)'
                            }}>
                              {log.status === 'authorized' ? 'AUTHORIZED' : 'ACCESS DENIED'}
                            </span>
                            <span style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)' }}>
                              {new Date(log.created_at).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Resident windshield sticker database registry */}
                <div className="glass-panel" style={{ padding: 24, border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Registered Windshield Stickers</h3>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: 0 }}>Active RFID vehicle database</p>
                    </div>
                    <input 
                      type="text" 
                      className="form-control"
                      placeholder="Search sticker info..."
                      style={{ width: 180, height: 32, fontSize: '0.75rem' }}
                      value={vehicleSearch}
                      onChange={(e) => setVehicleSearch(e.target.value)}
                    />
                  </div>

                  <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                    {(Array.isArray(residentVehicles) ? residentVehicles : []).filter(v => {
                      const query = vehicleSearch.toLowerCase();
                      return (
                        (v.license_plate || '').toLowerCase().includes(query) ||
                        (v.brand_model || '').toLowerCase().includes(query) ||
                        (v.resident_flat || '').toLowerCase().includes(query) ||
                        (v.rfid_tag || '').toLowerCase().includes(query) ||
                        (v.resident_name || '').toLowerCase().includes(query)
                      );
                    }).length === 0 ? (
                      <p style={{ textAlign: 'center', fontSize: '0.8rem', padding: '20px 0', color: 'var(--text-secondary)', fontWeight: 600 }}>No stickers match query.</p>
                    ) : (
                      <table className="table" style={{ width: '100%', fontSize: '0.8rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                            <th style={{ padding: 8 }}>Flat & Owner</th>
                            <th style={{ padding: 8 }}>Plate</th>
                            <th style={{ padding: 8 }}>RFID Tag ID</th>
                            <th style={{ padding: 8 }}>Status</th>
                            <th style={{ padding: 8, textAlign: 'right' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(Array.isArray(residentVehicles) ? residentVehicles : []).filter(v => {
                            const query = vehicleSearch.toLowerCase();
                            return (
                              (v.license_plate || '').toLowerCase().includes(query) ||
                              (v.brand_model || '').toLowerCase().includes(query) ||
                              (v.resident_flat || '').toLowerCase().includes(query) ||
                              (v.rfid_tag || '').toLowerCase().includes(query) ||
                              (v.resident_name || '').toLowerCase().includes(query)
                            );
                          }).map(v => (
                            <tr key={v.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                              <td style={{ padding: 8 }}>
                                <div style={{ fontWeight: 700 }}>Flat {v.resident_flat}</div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{v.resident_name}</div>
                              </td>
                              <td style={{ padding: 8 }}>
                                <span style={{ 
                                  border: '1px solid #4b5563', 
                                  backgroundColor: '#f3f4f6', 
                                  color: '#111827', 
                                  padding: '2px 6px', 
                                  borderRadius: 4, 
                                  fontWeight: 800, 
                                  fontFamily: 'monospace',
                                  fontSize: '0.75rem'
                                }}>
                                  {v.license_plate}
                                </span>
                              </td>
                              <td style={{ padding: 8, fontFamily: 'monospace', color: 'var(--primary)', fontWeight: 800 }}>
                                {v.rfid_tag || '⏳ Unassigned'}
                              </td>
                              <td style={{ padding: 8 }}>
                                <span style={{ 
                                  fontSize: '0.7rem', 
                                  fontWeight: 700,
                                  color: v.status === 'approved' ? 'var(--success)' : 'var(--warning)'
                                }}>
                                  {v.status === 'approved' ? 'Active' : 'Pending'}
                                </span>
                              </td>
                              <td style={{ padding: 8, textAlign: 'right' }}>
                                <button 
                                  onClick={() => handleManualOverrideScan(v)} 
                                  className="btn animate-hover" 
                                  style={{ 
                                    padding: '4px 8px', 
                                    fontSize: '0.7rem', 
                                    fontWeight: 700, 
                                    backgroundColor: v.status === 'approved' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(245, 158, 11, 0.1)', 
                                    color: v.status === 'approved' ? 'var(--primary)' : '#d97706', 
                                    border: '1px solid ' + (v.status === 'approved' ? 'var(--primary)' : '#f59e0b'), 
                                    borderRadius: 6 
                                  }}
                                >
                                  🔓 Override Open
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

              </div>
              
            </div>
          )}

          {/* Tab 4: EMERGENCY ALERT */}
          {activeTab === 'emergency' && (
            <div className="glass-panel" style={{ padding: 30, textAlign: 'center' }}>
              <ShieldAlert size={48} style={{ color: 'var(--danger)', margin: '0 auto 16px auto' }} />
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{t('emergency_broadcast')}</h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: 460, margin: '8px auto 24px auto', fontSize: '0.9rem' }}>
                {t('emergency_desc')}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, maxWidth: 680, margin: '0 auto' }}>
                <button 
                  onClick={() => triggerEmergency('fire')}
                  className="glass-panel" 
                  style={{ 
                    padding: 24, 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    gap: 12, 
                    border: '1px solid var(--danger)',
                    cursor: 'pointer',
                    background: 'none'
                  }}
                >
                  <Flame size={32} style={{ color: 'red' }} />
                  <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'red' }}>Fire Outbreak</span>
                </button>

                <button 
                  onClick={() => triggerEmergency('medical')}
                  className="glass-panel" 
                  style={{ 
                    padding: 24, 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    gap: 12, 
                    border: '1px solid var(--success)',
                    cursor: 'pointer',
                    background: 'none'
                  }}
                >
                  <HeartPulse size={32} style={{ color: 'green' }} />
                  <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'green' }}>Medical Crisis</span>
                </button>

                <button 
                  onClick={() => triggerEmergency('security')}
                  className="glass-panel" 
                  style={{ 
                    padding: 24, 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    gap: 12, 
                    border: '1px solid var(--warning)',
                    cursor: 'pointer',
                    background: 'none'
                  }}
                >
                  <ShieldMinus size={32} style={{ color: 'orange' }} />
                  <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'orange' }}>Intruder Breach</span>
                </button>
              </div>
            </div>
          )}

          {/* Tab 5: LEAVE REQUESTS */}
          {activeTab === 'leaves' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 30, alignItems: 'start' }}>
                {/* Leave Form */}
                <div className="glass-panel" style={{ padding: 24 }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CalendarDays size={20} style={{ color: 'var(--accent-violet)' }} /> Request Leave
                  </h3>
                  
                  <form onSubmit={handleRequestLeave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">From Date</label>
                        <input 
                          type="date" 
                          className="form-control" 
                          required
                          value={leaveDate}
                          min={new Date().toISOString().split('T')[0]}
                          onChange={(e) => {
                            setLeaveDate(e.target.value);
                            if (!returnDate || returnDate < e.target.value) {
                              setReturnDate(e.target.value);
                            }
                          }}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Return Date</label>
                        <input 
                          type="date" 
                          className="form-control" 
                          required
                          value={returnDate}
                          min={leaveDate || new Date().toISOString().split('T')[0]}
                          onChange={(e) => setReturnDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Brief Reason</label>
                      <select 
                        className="form-control" 
                        value={leaveReason}
                        onChange={(e) => setLeaveReason(e.target.value)}
                      >
                        <option value="Medical Emergency">Medical Emergency</option>
                        <option value="Family Outing / Vacation">Family Outing / Vacation</option>
                        <option value="Personal Business">Personal Business</option>
                        <option value="Other Obligations">Other Obligations</option>
                      </select>
                    </div>

                    {/* Exceeded 4 leaves notification & Description field */}
                    {leavesThisMonth >= 4 && (
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <div style={{ 
                          padding: '10px 14px', 
                          backgroundColor: 'rgba(239, 68, 68, 0.1)', 
                          border: '1px solid rgba(239, 68, 68, 0.2)', 
                          borderRadius: 8, 
                          color: 'var(--danger)', 
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          marginBottom: 10
                        }}>
                          ⚠️ You have taken/requested {leavesThisMonth} leaves this month (Limit: 4). A detailed explanation description is required.
                        </div>
                        <label className="form-label">Detailed Explanation</label>
                        <textarea 
                          className="form-control" 
                          rows="3"
                          placeholder="Please provide a reason/explanation for exceeding the limit..."
                          required
                          value={leaveDescription}
                          onChange={(e) => setLeaveDescription(e.target.value)}
                        />
                      </div>
                    )}

                    <button 
                      type="submit" 
                      disabled={isSubmittingLeave} 
                      className="btn btn-primary" 
                      style={{ width: '100%', height: 42, fontWeight: 700 }}
                    >
                      {isSubmittingLeave ? "Submitting..." : "Submit Leave Request"}
                    </button>
                  </form>
                </div>

                {/* Info and Statistics card */}
                <div className="glass-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Leaves Limit & Usage</h3>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', backgroundColor: 'var(--primary-glow)', borderRadius: 10 }}>
                    <div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Leaves Taken This Month</span>
                      <h4 style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--primary)' }}>{leavesThisMonth} / 4</h4>
                    </div>
                  </div>
                </div>
              </div>

              {/* Leaves History Table */}
              <div className="glass-panel" style={{ padding: 24 }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 16 }}>Leave Requests History</h3>
                
                {leavesList.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No leave requests found.</p>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                          <th style={{ padding: 12 }}>Leave Period</th>
                          <th style={{ padding: 12 }}>Reason</th>
                          <th style={{ padding: 12 }}>Substitute Guard</th>
                          <th style={{ padding: 12 }}>Status</th>
                          <th style={{ padding: 12 }}>Admin Notes / Rejection Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leavesList.map(l => (
                          <tr key={l.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: 12, fontWeight: 600 }}>
                               {l.leave_date === l.return_date || !l.return_date ? l.leave_date : `${l.leave_date} to ${l.return_date}`}
                             </td>
                            <td style={{ padding: 12 }}>
                              <div>{l.reason}</div>
                              {l.description && (
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                                  <strong>Desc:</strong> {l.description}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: 12 }}>
                              {l.substitute_username ? (
                                <span className="badge badge-success" style={{ padding: '4px 8px', borderRadius: 4, backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'rgb(16, 185, 129)' }}>
                                  Covered by {l.substitute_username}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--text-tertiary)' }}>Not assigned</span>
                              )}
                            </td>
                            <td style={{ padding: 12 }}>
                              <span className={`badge ${
                                l.status === 'approved' ? 'badge-success' :
                                l.status === 'rejected' ? 'badge-danger' : 'badge-warning'
                              }`} style={{ 
                                padding: '4px 8px', 
                                borderRadius: 4,
                                backgroundColor: l.status === 'approved' ? 'rgba(16, 185, 129, 0.1)' : l.status === 'rejected' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                                color: l.status === 'approved' ? 'rgb(16, 185, 129)' : l.status === 'rejected' ? 'rgb(239, 68, 68)' : 'rgb(245, 158, 11)'
                              }}>
                                {l.status === 'approved' ? 'Approved' :
                                 l.status === 'rejected' ? 'Rejected' : 'Pending'}
                              </span>
                            </td>
                            <td style={{ padding: 12, color: l.status === 'rejected' ? 'var(--danger)' : 'var(--text-secondary)' }}>
                              {l.rejection_reason || '-'}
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

          {/* Tab 6: EDIT PROFILE */}
          {activeTab === 'profile' && (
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
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{shiftType === 'day' ? 'Day Shift Passcode' : 'Night Shift Passcode'}</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      required
                      value={shiftType === 'day' ? dayShiftPasscodeState : nightShiftPasscodeState}
                      onChange={(e) => {
                        if (shiftType === 'day') {
                          setDayShiftPasscodeState(e.target.value);
                        } else {
                          setNightShiftPasscodeState(e.target.value);
                        }
                      }}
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
                      <label className="form-label">Confirm New Password</label>
                      <input 
                        type="password" 
                        className="form-control" 
                        placeholder="Confirm password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={isUpdatingProfile} 
                    className="btn btn-primary" 
                    style={{ width: '100%', height: 42, fontWeight: 700, marginTop: 10 }}
                  >
                    {isUpdatingProfile ? "Saving Changes..." : "Update Profile"}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Tab 7: ATTENDANCE HISTORY */}
          {activeTab === 'attendance' && (
            <div className="glass-panel animate-slide-up" style={{ padding: 24 }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: 16 }}>Attendance Log History</h3>
              
              {attendanceHistory.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No attendance records found.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                        <th style={{ padding: 12 }}>Date</th>
                        <th style={{ padding: 12 }}>Duty Shift</th>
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
                          <td style={{ padding: 12 }}>
                            <span style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: 4, 
                              padding: '2px 8px', 
                              borderRadius: 12, 
                              fontSize: '0.65rem', 
                              fontWeight: 800,
                              backgroundColor: rec.shift_type === 'day' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                              color: rec.shift_type === 'day' ? '#f59e0b' : '#818cf8'
                            }}>
                              {rec.shift_type === 'day' ? '☀️ Day' : '🌙 Night'}
                            </span>
                          </td>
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

          {/* Tab: WORKER GATE LOGS */}
          {activeTab === 'worker_gate' && (
            <div className="glass-panel animate-slide-up" style={{ padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>Gate Worker Entry & Exit Log</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                    Log arriving and departing staff, cleaners, gardeners, and technical specialists at the main entry gate.
                  </p>
                </div>
                <button 
                  onClick={fetchWorkersData} 
                  disabled={isLoadingWorkers}
                  className="btn btn-secondary animate-hover" 
                  style={{ padding: '8px 16px', fontSize: '0.8rem' }}
                >
                  🔄 Refresh List
                </button>
              </div>

              {isLoadingWorkers ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Loading worker roster...</p>
              ) : workersList.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No workers found in society directory.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                        <th style={{ padding: 12 }}>Name</th>
                        <th style={{ padding: 12 }}>Specialty</th>
                        <th style={{ padding: 12 }}>Gate Check-In</th>
                        <th style={{ padding: 12 }}>Gate Check-Out</th>
                        <th style={{ padding: 12 }}>Today's Status</th>
                        <th style={{ padding: 12, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workersList.map(worker => {
                        const att = workerAttendanceToday.find(a => a.worker === worker.id);
                        const isReg = isWorkerRegularStaff(worker);
                        return (
                          <tr key={worker.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: 12, fontWeight: 700 }}>
                              {worker.first_name || worker.username}
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                                @{worker.username}
                              </div>
                            </td>
                            <td style={{ padding: 12 }}>
                              <span className="badge" style={{ 
                                padding: '4px 8px', 
                                borderRadius: 4, 
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                backgroundColor: isReg ? 'rgba(16, 185, 129, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                                color: isReg ? 'rgb(16, 185, 129)' : 'rgb(99, 102, 241)'
                              }}>
                                {worker.category ? worker.category.toUpperCase() : 'GENERAL'}
                              </span>
                              <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                                {isReg ? '📋 Regular Daily Shift' : '🔧 Task-On-Call Duty'}
                              </div>
                            </td>
                            <td style={{ padding: 12, fontWeight: 600, color: att?.check_in_time ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                              {att?.check_in_time || '--:--'}
                            </td>
                            <td style={{ padding: 12, fontWeight: 600, color: att?.check_out_time ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                              {att?.check_out_time || '--:--'}
                            </td>
                            <td style={{ padding: 12 }}>
                              {att ? (
                                <span className="badge" style={{
                                  padding: '4px 8px',
                                  borderRadius: 4,
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  backgroundColor: att.status === 'present' ? 'rgba(16, 185, 129, 0.1)' : 
                                                   att.status === 'late' ? 'rgba(245, 158, 11, 0.1)' : 
                                                   att.status === 'leave' ? 'rgba(239, 68, 68, 0.1)' : 
                                                   att.status === 'covered_duty' ? 'rgba(139, 92, 246, 0.1)' : 'rgba(156, 163, 175, 0.1)',
                                  color: att.status === 'present' ? 'rgb(16, 185, 129)' : 
                                         att.status === 'late' ? 'rgb(245, 158, 11)' : 
                                         att.status === 'leave' ? 'rgb(239, 68, 68)' : 
                                         att.status === 'covered_duty' ? 'rgb(139, 92, 246)' : 'var(--text-secondary)'
                                }}>
                                  {att.status === 'present' ? 'Present' : 
                                   att.status === 'late' ? 'Late Arrival' : 
                                   att.status === 'leave' ? 'On Leave' : 
                                   att.status === 'covered_duty' ? 'Covered Shift' : 'Absent'}
                                </span>
                              ) : (
                                <span className="badge" style={{ padding: '4px 8px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 700, backgroundColor: 'rgba(156, 163, 175, 0.1)', color: 'var(--text-secondary)' }}>
                                  Awaiting Entry
                                </span>
                              )}
                              {att?.check_in_reason && (
                                <div style={{ fontSize: '0.7rem', color: 'var(--warning)', marginTop: 4 }}>
                                  <strong>Reason:</strong> {att.check_in_reason}
                                </div>
                              )}
                              {att?.check_out_reason && (
                                <div style={{ fontSize: '0.7rem', color: 'var(--danger)', marginTop: 2 }}>
                                  <strong>Early Out:</strong> {att.check_out_reason}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: 12, textAlign: 'right' }}>
                              {!att && (
                                <button
                                  onClick={() => triggerWorkerCheckIn(worker)}
                                  className="btn btn-primary animate-hover"
                                  style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: 6 }}
                                >
                                  📥 Log Check-In
                                </button>
                              )}
                              {att && !att.check_out_time && (
                                <button
                                  onClick={() => triggerWorkerCheckOut(worker)}
                                  className="btn btn-danger animate-hover"
                                  style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: 6 }}
                                >
                                  📤 Log Check-Out
                                </button>
                              )}
                              {att && att.check_out_time && (
                                <span className="badge badge-success" style={{ padding: '6px 12px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700 }}>
                                  Checked Out
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </main>


        {/* Worker Late Check-In Reason Modal */}
        {showWorkerLateModal && (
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
                ⚠️ Worker Late Arrival Reason
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
                Worker is checking in past the shift start time. Please select a reason for late entry at the gate.
              </p>
              <form onSubmit={handleWorkerCheckInSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {[
                    "Traffic delay / transit jam",
                    "Public transport bus delay",
                    "Personal emergency",
                    "Medical issue / checkup",
                    "Heavy rain / bad weather",
                    "Other (Write below)"
                  ].map(reason => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setWorkerLateReason(reason)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid var(--border-color)',
                        backgroundColor: workerLateReason === reason ? 'var(--primary-glow)' : 'var(--bg-secondary)',
                        color: workerLateReason === reason ? 'var(--primary)' : 'var(--text-primary)',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        transition: 'all 0.2s'
                      }}
                    >
                      {reason}
                    </button>
                  ))}
                </div>

                {workerLateReason === 'Other (Write below)' && (
                  <div className="form-group">
                    <label className="form-label">Specify Custom Reason</label>
                    <textarea
                      className="form-control"
                      rows="2"
                      required
                      placeholder="Specify custom reason..."
                      onChange={(e) => setWorkerLateReason(e.target.value)}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 10 }}>
                  <button 
                    type="button" 
                    onClick={() => {
                      setShowWorkerLateModal(false);
                      setSelectedWorkerForCheck(null);
                    }} 
                    className="btn btn-secondary"
                    style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    style={{ padding: '8px 16px', fontSize: '0.85rem', fontWeight: 700 }}
                  >
                    Confirm & Check In
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Worker Early Check-Out Reason Modal */}
        {showWorkerEarlyModal && (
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
                ⚠️ Worker Early Exit Warning
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
                Worker is leaving before the scheduled shift end. Please select an early check-out reason.
              </p>
              <form onSubmit={handleWorkerCheckOutSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {[
                    "Completed daily assigned chores",
                    "Relieved by supervisor / early relief",
                    "Emergency personal errand",
                    "Feeling sick / medical issue",
                    "Other (Write below)"
                  ].map(reason => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setWorkerEarlyReason(reason)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: '1px solid var(--border-color)',
                        backgroundColor: workerEarlyReason === reason ? 'var(--danger-bg)' : 'var(--bg-secondary)',
                        color: workerEarlyReason === reason ? 'var(--danger)' : 'var(--text-primary)',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        transition: 'all 0.2s'
                      }}
                    >
                      {reason}
                    </button>
                  ))}
                </div>

                {workerEarlyReason === 'Other (Write below)' && (
                  <div className="form-group">
                    <label className="form-label">Specify Custom Reason</label>
                    <textarea
                      className="form-control"
                      rows="2"
                      required
                      placeholder="Specify custom reason..."
                      onChange={(e) => setWorkerEarlyReason(e.target.value)}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 10 }}>
                  <button 
                    type="button" 
                    onClick={() => {
                      setShowWorkerEarlyModal(false);
                      setSelectedWorkerForCheck(null);
                    }} 
                    className="btn btn-secondary"
                    style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn btn-danger"
                    style={{ padding: '8px 16px', fontSize: '0.85rem', fontWeight: 700 }}
                  >
                    Confirm & Check Out
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
