// App.jsx — Root component with routing configuration (Phase 2: 4-role system)
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { useAuth } from './hooks/useAuth';
import { ROLES, ROLE_CONFIG, ROUTES } from './utils/constants';

// Guards
import ProtectedRoute from './components/guards/ProtectedRoute';
import RoleGuard from './components/guards/RoleGuard';

// Layout
import DashboardLayout from './components/layout/DashboardLayout';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

// Dashboard pages
import StudentDashboard from './pages/dashboard/StudentDashboard';
import TeacherDashboard from './pages/dashboard/TeacherDashboard';
import CollegeAdminDashboard from './pages/dashboard/CollegeAdminDashboard';
import SystemAdminDashboard from './pages/dashboard/AdminDashboard';
import ManagementPage from './pages/dashboard/ManagementPage';
import StaffPage from './pages/dashboard/StaffPage';
import SubjectsPage from './pages/dashboard/SubjectsPage';
import TimetablePage from './pages/dashboard/TimetablePage';
import DoubtsPage from './pages/dashboard/DoubtsPage';

// Utility pages
import Unauthorized from './pages/Unauthorized';
import NotFound from './pages/NotFound';

// Home redirect — sends user to their role-specific dashboard
const HomeRedirect = () => {
  const { userRole, loading, currentUser } = useAuth();

  if (loading) return null;

  if (!currentUser) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  const dashboardPath = ROLE_CONFIG[userRole]?.dashboardPath || ROUTES.LOGIN;
  return <Navigate to={dashboardPath} replace />;
};

// Guest route — only accessible when NOT logged in
const GuestRoute = ({ children }) => {
  const { currentUser, loading, userRole } = useAuth();

  if (loading) return null;

  if (currentUser) {
    const dashboardPath = ROLE_CONFIG[userRole]?.dashboardPath || '/';
    return <Navigate to={dashboardPath} replace />;
  }

  return children;
};

const App = () => {
  return (
    <Router>
      <AuthProvider>
        {/* Toast notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1E293B',
              color: '#F8FAFC',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '12px',
              fontSize: '14px',
              fontFamily: 'Inter, sans-serif',
            },
            success: {
              iconTheme: { primary: '#4ADE80', secondary: '#1E293B' },
            },
            error: {
              iconTheme: { primary: '#F87171', secondary: '#1E293B' },
            },
          }}
        />

        <Routes>
          {/* Public / Guest routes */}
          <Route
            path={ROUTES.LOGIN}
            element={
              <GuestRoute>
                <LoginPage />
              </GuestRoute>
            }
          />
          <Route
            path={ROUTES.REGISTER}
            element={
              <GuestRoute>
                <RegisterPage />
              </GuestRoute>
            }
          />
          <Route
            path={ROUTES.FORGOT_PASSWORD}
            element={
              <GuestRoute>
                <ForgotPasswordPage />
              </GuestRoute>
            }
          />

          {/* Home redirect */}
          <Route path={ROUTES.HOME} element={<HomeRedirect />} />

          {/* Protected dashboard routes */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            {/* Student */}
            <Route
              path={ROUTES.STUDENT_DASHBOARD}
              element={
                <RoleGuard allowedRoles={[ROLES.STUDENT]}>
                  <StudentDashboard />
                </RoleGuard>
              }
            />

            {/* Teacher */}
            <Route
              path={ROUTES.TEACHER_DASHBOARD}
              element={
                <RoleGuard allowedRoles={[ROLES.TEACHER]}>
                  <TeacherDashboard />
                </RoleGuard>
              }
            />

            {/* College Admin */}
            <Route
              path={ROUTES.COLLEGE_ADMIN_DASHBOARD}
              element={
                <RoleGuard allowedRoles={[ROLES.COLLEGE_ADMIN]}>
                  <CollegeAdminDashboard />
                </RoleGuard>
              }
            />

            {/* System Admin */}
            <Route
              path={ROUTES.SYSTEM_ADMIN_DASHBOARD}
              element={
                <RoleGuard allowedRoles={[ROLES.SYSTEM_ADMIN]}>
                  <SystemAdminDashboard />
                </RoleGuard>
              }
            />

            {/* Live Firebase-connected Academic Pages */}
            <Route path="/subjects" element={<SubjectsPage />} />
            <Route path="/timetable" element={<TimetablePage />} />
            <Route path="/doubts" element={<DoubtsPage />} />

            {/* Shared management pages */}
            <Route path="/courses" element={<ManagementPage section="courses" title="Courses" description="Manage courses and learning content." />} />
            <Route path="/assignments" element={<ManagementPage section="assignments" title="Assignments" description="Create and review assignments." />} />
            <Route path="/reports" element={<ManagementPage section="reports" title="Reports" description="View academic and system reports." />} />
            <Route
              path="/grades"
              element={<RoleGuard allowedRoles={[ROLES.STUDENT, ROLES.TEACHER, ROLES.COLLEGE_ADMIN, ROLES.SYSTEM_ADMIN]}><ManagementPage section="grades" title="Grades" description="View and manage academic grades." /></RoleGuard>}
            />
            <Route
              path="/schedule"
              element={<RoleGuard allowedRoles={[ROLES.STUDENT]}><TimetablePage /></RoleGuard>}
            />

            {/* Teacher pages */}
            <Route
              path="/classes"
              element={<RoleGuard allowedRoles={[ROLES.TEACHER]}><ManagementPage section="classes" title="My Classes" description="Manage your classes and students." /></RoleGuard>}
            />
            <Route
              path="/students"
              element={<RoleGuard allowedRoles={[ROLES.TEACHER, ROLES.COLLEGE_ADMIN]}><ManagementPage section="students" title="Students" description="View and manage student records." /></RoleGuard>}
            />
            <Route
              path="/attendance"
              element={<RoleGuard allowedRoles={[ROLES.TEACHER, ROLES.COLLEGE_ADMIN]}><ManagementPage section="attendance" title="Attendance" description="Record and review attendance." /></RoleGuard>}
            />
            <Route
              path="/teachers"
              element={<RoleGuard allowedRoles={[ROLES.COLLEGE_ADMIN, ROLES.SYSTEM_ADMIN]}><StaffPage /></RoleGuard>}
            />

            {/* College admin pages */}
            <Route
              path="/department"
              element={<RoleGuard allowedRoles={[ROLES.COLLEGE_ADMIN]}><ManagementPage section="department" title="Department" description="Manage your college department." /></RoleGuard>}
            />
            <Route
              path="/enrollment"
              element={<RoleGuard allowedRoles={[ROLES.COLLEGE_ADMIN]}><ManagementPage section="enrollment" title="Enrollment" description="Manage course enrollment." /></RoleGuard>}
            />

            {/* System admin pages */}
            <Route
              path="/users"
              element={<RoleGuard allowedRoles={[ROLES.SYSTEM_ADMIN]}><ManagementPage section="users" title="User Management" description="Manage users and account access." /></RoleGuard>}
            />
            <Route
              path="/colleges"
              element={<RoleGuard allowedRoles={[ROLES.SYSTEM_ADMIN]}><ManagementPage section="colleges" title="Colleges" description="Manage colleges and institutions." /></RoleGuard>}
            />
            <Route
              path="/system-health"
              element={<RoleGuard allowedRoles={[ROLES.SYSTEM_ADMIN]}><ManagementPage section="system-health" title="System Health" description="Manage service health records and status." /></RoleGuard>}
            />
            <Route
              path="/settings"
              element={<RoleGuard allowedRoles={[ROLES.SYSTEM_ADMIN]}><ManagementPage section="settings" title="Settings" description="Configure system preferences and access." /></RoleGuard>}
            />
          </Route>

          {/* Utility routes */}
          <Route path={ROUTES.UNAUTHORIZED} element={<Unauthorized />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
};

export default App;
