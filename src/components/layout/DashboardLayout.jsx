// Dashboard Layout — Wraps dashboard pages with Sidebar + Navbar
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

// Map route paths to page titles
const pageTitles = {
  '/dashboard/student': 'Student Dashboard',
  '/dashboard/teacher': 'Teacher Dashboard',
  '/dashboard/college-admin': 'College Admin Dashboard',
  '/dashboard/system-admin': 'System Admin Dashboard',
  '/courses': 'Courses',
  '/subjects': 'Subjects',
  '/timetable': 'Timetable',
  '/doubts': 'Student Doubts',
  '/classes': 'Classes',
  '/students': 'Students',
  '/teachers': 'Staff & Teachers',
  '/assignments': 'Assignments',
  '/grades': 'Grades',
  '/attendance': 'Attendance',
  '/reports': 'Reports',
  '/schedule': 'Schedule',
  '/settings': 'Settings',
  '/users': 'User Management',
  '/colleges': 'Colleges',
  '/department': 'Department',
  '/enrollment': 'Enrollment',
  '/system-health': 'System Health',
};

const pageTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.25, ease: 'easeOut' },
};

const DashboardLayout = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const pageTitle = pageTitles[location.pathname] || 'Dashboard';

  return (
    <div className="app-layout">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />

      <div className={`main-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Navbar
          pageTitle={pageTitle}
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
        />

        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            className="page-content"
            {...pageTransition}
          >
            <Outlet />
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default DashboardLayout;
