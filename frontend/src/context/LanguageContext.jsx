import React, { createContext, useContext } from 'react';

const LanguageContext = createContext();

const translations = {
  en: {
    // Nav & Sidebar
    dashboard: "Dashboard",
    overview: "Overview",
    notices: "Notice Board",
    maintenance: "Maintenance Requests",
    bookings: "Amenity Bookings",
    visitors: "Visitor Passes",
    analytics: "Smart Analytics",
    settings: "Settings",
    logout: "Log Out",
    welcome: "Welcome back",
    role_admin: "Administrator",
    role_resident: "Resident",
    role_security: "Security Guard",
    gate_terminal: "Gate Security Terminal",

    // New keys
    ai_assistant: "AI Assistant Chatbot",
    notices_section: "Active Notices",
    notice_generator: "AI Notice Generator",
    emergency_contacts: "Emergency Contacts",
    pre_approved_guests: "Pre-Approved Guests",
    gate_scanner: "AI OCR Plate Scanner",
    vehicle_logs: "Access Logs History",
    run_optimizer: "Run AI Operations Optimizer",
    booking_approval: "Manage Bookings",
    approvals: "Pending Approvals",

    // Overview Cards
    total_residents: "Total Residents",
    residents_sub: "Registered households",
    active_maintenance: "Active Maintenance",
    maintenance_sub: "Tickets in progress",
    active_bookings: "Active Bookings",
    bookings_sub: "Approved reservations",
    guests_inside: "Guests Inside Today",
    guests_sub: "Checked-in visitors",
    flat_no: "Flat Number",
    family_members: "Family Members",
    phone_no: "Phone Number",

    // Buttons & Actions
    btn_approve: "Approve",
    btn_reject: "Reject",
    btn_cancel: "Cancel",
    btn_submit: "Submit",
    btn_send: "Send",
    btn_generating: "Generating...",
    btn_loading: "Loading...",
    btn_generate_pass: "Generate Visitor Pass",
    btn_log_ticket: "Log Maintenance Ticket",
    btn_book_amenity: "Book Amenity Slot",

    // Forms
    form_title: "Title",
    form_desc: "Description",
    form_category: "Category",
    form_priority: "Priority",
    form_select_amenity: "Select Amenity",
    form_select_date: "Select Date",
    form_select_slot: "Select Time Slot",
    guest_name: "Guest Name",
    guest_phone: "Guest Phone",
    guest_purpose: "Purpose of Visit",
    guest_vehicle: "Vehicle Number (Optional)",

    // Placeholders
    ph_write_msg: "Write a message...",
    ph_describe_issue: "Describe your maintenance issue in detail...",
    ph_keywords: "Enter notice keywords...",

    // General Words
    status: "Status",
    date: "Date",
    time: "Time",
    action: "Action",
    reason: "Reason",
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    cancelled: "Cancelled",
    resolved: "Resolved",
    in_progress: "In Progress",
    urgent: "Urgent",
    high: "High",
    medium: "Medium",
    low: "Low",

    // Added Form/Categories/Amenities Translation Keys
    electrical: "Electrical",
    plumbing: "Plumbing",
    security: "Security",
    cleanup: "Cleanup",
    others: "Others",
    gym: "Gymnasium",
    pool: "Swimming Pool",
    hall: "Community Hall",
    tennis: "Tennis Court",
    submit_maintenance: "Submit Maintenance Request",
    issue_headline: "Issue Headline",
    filed_complaints: "Filed Complaints",
    book_amenity: "Book Amenity Slot",
    my_bookings: "My Amenity Bookings",
    generate_pass: "Generate Visitor Pass",
    pass_details: "Visitor Pass Details",
    pre_approved_list: "Pre-Approved Guests",
    passcode_checkin: "Passcode Check-in",
    visitor_passcode: "Visitor Passcode",
    manual_entry: "Manual Entry Check-in",
    visitor_name: "Visitor Name",
    visitor_phone: "Visitor Phone",
    destination_unit: "Destination Flat/Unit",
    vehicle_no: "Vehicle Number",
    purpose: "Purpose of Visit",
    active_guests: "Guests Checked In",
    emergency_broadcast: "Trigger Emergency Alert",
    emergency_desc: "Select alert type to broadcast sirens to all resident panels",
    draft_announcement: "Draft New Announcement",
    notice_title: "Notice Title",
    posted_notices: "Posted Notices",
    concept_subject: "Subject / Topic",
    keywords_bullet: "Keywords / Bullet Points",
    tone_choice: "Tone Choice",
    ai_drafter: "AI Notice Drafter",
    ai_drafter_desc: "Input key concepts. AI will draft a formal announcement."
  }
};

export const LanguageProvider = ({ children }) => {
  const language = 'en';

  const setLanguage = (lang) => {
    // No-op to support any legacy/remaining calls safely
  };

  const t = (key) => {
    return translations['en']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
