import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' }
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('gymapp_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auth
export const signup         = (data) => API.post('/auth/signup', data);
export const login          = (data) => API.post('/auth/login', data);
export const verifyOTP      = (data) => API.post('/auth/verify-otp', data);
export const resendOTP      = (data) => API.post('/auth/resend-otp', data);
export const adminLogin     = (data) => API.post('/auth/admin/login', data);
export const getMe          = ()     => API.get('/auth/me');
export const logout         = ()     => API.post('/auth/logout');

// Payment
export const createOrder    = (data) => API.post('/payment/create-order', data);
export const verifyPayment  = (data) => API.post('/payment/verify', data);
export const dummyConfirm   = (data) => API.post('/payment/dummy-confirm', data);
export const getMyMembership= ()     => API.get('/payment/my-membership');
export const getRazorpayKey = ()     => API.get('/payment/key');

// Attendance
export const checkIn        = (data) => API.post('/attendance/checkin', data);
export const checkOut       = ()     => API.post('/attendance/checkout');
export const getMyAttendance= (p)    => API.get('/attendance/my', { params: p });

// Achievements
export const getMyAchievements = () => API.get('/achievements/my');
export const markAchievementsSeen = () => API.post('/achievements/mark-seen');
export const triggerAchievementCheck = () => API.post('/achievements/check');

// Messages
export const getCommunityFeed  = (p)       => API.get('/messages/community', { params: p });
export const postCommunity     = (data)    => API.post('/messages/community', data);
export const likePost          = (id)      => API.post(`/messages/community/${id}/like`);
export const deletePost        = (id)      => API.delete(`/messages/community/${id}`);
export const getDMs            = (userId)  => API.get(`/messages/dm/${userId}`);
export const sendDM            = (userId, data) => API.post(`/messages/dm/${userId}`, data);
export const getDMContacts     = ()        => API.get('/messages/dm-contacts');
export const getMembers        = ()        => API.get('/messages/members');

// Progress
export const getMyProgress     = ()     => API.get('/progress/my');
export const addProgressLog    = (data) => API.post('/progress', data);
export const deleteProgressLog = (id)   => API.delete(`/progress/${id}`);

// Profile
export const getProfile       = ()     => API.get('/profile/me');
export const uploadAvatar     = (data) => API.post('/profile/avatar', data);
export const removeAvatar     = ()     => API.delete('/profile/avatar');
export const updateProfile    = (data) => API.patch('/profile/update', data);

// Admin
export const getAdminStats      = ()  => API.get('/admin/stats');
export const getAdminUsers      = (p) => API.get('/admin/users', { params: p });
export const deleteUser         = (id)=> API.delete(`/admin/users/${id}`);
export const getRevenue         = (p) => API.get('/admin/revenue', { params: p });
export const getRevenuePlans    = ()  => API.get('/admin/revenue/plans');
export const getPaymentHistory  = (p) => API.get('/admin/payments', { params: p });
export const getPendingPayments = ()  => API.get('/admin/payments/pending');
export const getExpiringMembers = ()  => API.get('/admin/memberships/expiring');
export const getTodayAttendance = ()  => API.get('/admin/attendance/today');

export default API;