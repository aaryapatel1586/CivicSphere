import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto attach auth token
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('civicsphere-token');
    if (token) {
      config.headers.Authorization = `Token ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const noticeAPI = {
  getAll: () => api.get('/notices/'),
  create: (data) => api.post('/notices/', data),
  delete: (id) => api.delete(`/notices/${id}/`),
};

export const maintenanceAPI = {
  getAll: () => api.get('/maintenance/'),
  create: (data) => api.post('/maintenance/', data),
  update: (id, data) => api.patch(`/maintenance/${id}/`, data),
  accept: (id) => api.post(`/maintenance/${id}/accept/`),
  start: (id) => api.post(`/maintenance/${id}/start/`),
  complete: (id, data) => api.post(`/maintenance/${id}/complete/`, data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  }),
};

export const visitorAPI = {
  getAll: () => api.get('/visitors/'),
  createPass: (data) => api.post('/visitors/', data),
  checkout: (id) => api.post(`/visitors/${id}/checkout/`),
  verifyPasscode: (passCode, action = '') => 
    api.post('/visitors/verify-passcode/', { pass_code: passCode, action }),
};

export const bookingAPI = {
  getAll: () => api.get('/bookings/'),
  create: (data) => api.post('/bookings/', data),
  cancel: (id) => api.post(`/bookings/${id}/cancel/`),
  approve: (id) => api.post(`/bookings/${id}/approve/`),
  reject: (id, reason) => api.post(`/bookings/${id}/reject/`, { reason }),
};

export const adminAPI = {
  getApprovals: () => api.get('/admin/approvals/'),
  approve: (id) => api.post(`/admin/approvals/${id}/`, { action: 'approve' }),
  reject: (id) => api.post(`/admin/approvals/${id}/`, { action: 'reject' }),
};

export const aiAPI = {
  chat: (prompt) => api.post('/ai/chat/', { prompt }),
  generateNotice: (title, keywords, tone) => 
    api.post('/ai/generate-notice/', { title, keywords, tone }),
  classifyRequest: (description) => 
    api.post('/ai/classify-request/', { description }),
  optimizeOperations: () => api.post('/ai/optimize-operations/'),
};

export const vehicleAPI = {
  getAll: () => api.get('/vehicles/'),
  create: (data) => api.post('/vehicles/', data),
  suggestSlot: (residentId) => api.get(`/vehicles/suggest-slot/?resident_id=${residentId}`),
  approve: (id, parkingSlot) => api.post(`/vehicles/${id}/approve/`, { parking_slot: parkingSlot }),
  reject: (id, reason) => api.post(`/vehicles/${id}/reject/`, { reason }),
};

export const guardAPI = {
  updateShift: (shiftType, password) => api.post('/auth/update-shift/', { shift_type: shiftType, password }),
};

export const guardLeaveAPI = {
  getAll: () => api.get('/guard-leaves/'),
  requestLeave: (data) => api.post('/guard-leaves/', data),
  approve: (id, substituteGuardId) => api.post(`/guard-leaves/${id}/approve/`, { substitute_guard_id: substituteGuardId }),
  reject: (id, reason) => api.post(`/guard-leaves/${id}/reject/`, { rejection_reason: reason }),
  getSubstitutes: (id) => api.get(`/guard-leaves/${id}/substitutes/`),
};

export const billingAPI = {
  getAll: () => api.get('/bills/'),
  payBill: (id) => api.post(`/bills/${id}/pay/`),
  audit: () => api.post('/bills/audit/'),
  downloadBill: (id) => api.get(`/bills/${id}/download/`, { responseType: 'blob' }),
  getAuditPending: () => api.get('/bills/audit-pending/'),
  auditSingle: (id) => api.post(`/bills/${id}/audit-single/`),
  getConfig: () => api.get('/bills/config/'),
  updateConfig: (data) => api.post('/bills/config/', data),
};

export const eventAPI = {
  getAll: () => api.get('/events/'),
  getRecommendations: () => api.get('/events/recommendations/'),
  updateInterests: (interests) => api.post('/events/update-interests/', { interests }),
};

export const notificationAPI = {
  getAll: () => api.get('/notifications/'),
  create: (data) => api.post('/notifications/', data),
  markRead: (id) => api.post(`/notifications/${id}/mark-read/`),
  markAllRead: () => api.post('/notifications/mark-all-read/'),
};

export const rfidAPI = {
  getScanLogs: () => api.get('/rfid-scan/'),
  simulateScan: (data) => api.post('/rfid-scan/simulate/', data),
};

export const pollAPI = {
  getAll: () => api.get('/polls/'),
  create: (data) => api.post('/polls/', data),
  vote: (pollId, option) => api.post(`/polls/${pollId}/vote/`, { option }),
  toggleActive: (pollId) => api.post(`/polls/${pollId}/toggle-active/`),
};

export const handoverAPI = {
  getAll: () => api.get('/handover-logs/'),
  create: (data) => api.post('/handover-logs/', data),
};

export const workerAPI = {
  getWorkers: (category = '') => api.get(category ? `/auth/workers/?category=${category}` : '/auth/workers/'),
  updateProfile: (data) => api.patch('/auth/update-profile/', data),
  getLeaves: () => api.get('/worker-leaves/'),
  requestLeave: (data) => api.post('/worker-leaves/', data),
  approveLeave: (id, substituteWorkerId) => api.post(`/worker-leaves/${id}/approve/`, { substitute_worker_id: substituteWorkerId }),
  rejectLeave: (id, reason) => api.post(`/worker-leaves/${id}/reject/`, { rejection_reason: reason }),
  getLeaveSubstitutes: (id) => api.get(`/worker-leaves/${id}/substitutes/`),
};

export const profileAPI = {
  update: (data) => api.patch('/auth/update-profile/', data),
};

export const guardAttendanceAPI = {
  getHistory: (guardId = '') => api.get(guardId ? `/guard-attendance/?guard_id=${guardId}` : '/guard-attendance/'),
  checkIn: (reason = '') => api.post('/guard-attendance/check-in/', { check_in_reason: reason }),
  checkOut: (reason = '') => api.post('/guard-attendance/check-out/', { check_out_reason: reason }),
};

export const workerAttendanceAPI = {
  getHistory: (workerId = '') => api.get(workerId ? `/worker-attendance/?worker_id=${workerId}` : '/worker-attendance/'),
  checkIn: (workerId, reason = '') => api.post('/worker-attendance/check-in/', { worker_id: workerId, check_in_reason: reason }),
  checkOut: (workerId, reason = '') => api.post('/worker-attendance/check-out/', { worker_id: workerId, check_out_reason: reason }),
};

export default api;
