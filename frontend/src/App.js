import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, AdminRoute, GuestRoute } from './components/ProtectedRoute';

import SignupPage       from './pages/SignupPage';
import LoginPage        from './pages/LoginPage';
import OTPPage          from './pages/OTPPage';
import AdminLoginPage   from './pages/AdminLoginPage';
import HomePage         from './pages/HomePage';
import ClassBookingPage from './pages/ClassBookingPage';
import MembershipPage   from './pages/MembershipPage';
import WorkoutPlansPage from './pages/WorkoutPlansPage';
import ProgressPage     from './pages/ProgressPage';
import AttendancePage   from './pages/AttendancePage';
import AchievementsPage from './pages/AchievementsPage';
import CommunityPage    from './pages/CommunityPage';
import AdminHomePage    from './pages/AdminHomePage';

import './index.css';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/signup"       element={<GuestRoute><SignupPage /></GuestRoute>} />
          <Route path="/login"        element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/verify-otp"   element={<OTPPage />} />
          <Route path="/admin/login"  element={<GuestRoute><AdminLoginPage /></GuestRoute>} />
          <Route path="/home"         element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
          <Route path="/classes"      element={<ProtectedRoute><ClassBookingPage /></ProtectedRoute>} />
          <Route path="/membership"   element={<ProtectedRoute><MembershipPage /></ProtectedRoute>} />
          <Route path="/workouts"     element={<ProtectedRoute><WorkoutPlansPage /></ProtectedRoute>} />
          <Route path="/progress"     element={<ProtectedRoute><ProgressPage /></ProtectedRoute>} />
          <Route path="/attendance"   element={<ProtectedRoute><AttendancePage /></ProtectedRoute>} />
          <Route path="/achievements" element={<ProtectedRoute><AchievementsPage /></ProtectedRoute>} />
          <Route path="/community"    element={<ProtectedRoute><CommunityPage /></ProtectedRoute>} />
          <Route path="/admin/home"   element={<AdminRoute><AdminHomePage /></AdminRoute>} />
          <Route path="*"             element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
