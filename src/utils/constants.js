// Application Constants — Phase 2: 4-Role System with Number-Based Login

// User Roles
export const ROLES = {
  STUDENT: 'student',
  TEACHER: 'teacher',
  COLLEGE_ADMIN: 'college_admin',
  SYSTEM_ADMIN: 'system_admin',
};

// Identifier types
export const IDENTIFIER_TYPES = {
  STUDENT_NUMBER: 'student_number',
  WORKER_NUMBER: 'worker_number',
};

// Map roles to their identifier type
export const ROLE_IDENTIFIER_TYPE = {
  [ROLES.STUDENT]: IDENTIFIER_TYPES.STUDENT_NUMBER,
  [ROLES.TEACHER]: IDENTIFIER_TYPES.WORKER_NUMBER,
  [ROLES.COLLEGE_ADMIN]: IDENTIFIER_TYPES.WORKER_NUMBER,
  [ROLES.SYSTEM_ADMIN]: IDENTIFIER_TYPES.WORKER_NUMBER,
};

// Identifier number prefixes
export const ID_PREFIXES = {
  [IDENTIFIER_TYPES.STUDENT_NUMBER]: 'STU',
  [IDENTIFIER_TYPES.WORKER_NUMBER]: 'WRK',
};

// Role display configuration
export const ROLE_CONFIG = {
  [ROLES.STUDENT]: {
    label: 'Student',
    color: '#3B82F6',
    badgeClass: 'role-badge--student',
    dashboardPath: '/dashboard/student',
  },
  [ROLES.TEACHER]: {
    label: 'Teacher',
    color: '#22C55E',
    badgeClass: 'role-badge--teacher',
    dashboardPath: '/dashboard/teacher',
  },
  [ROLES.COLLEGE_ADMIN]: {
    label: 'College Admin',
    color: '#F59E0B',
    badgeClass: 'role-badge--college-admin',
    dashboardPath: '/dashboard/college-admin',
  },
  [ROLES.SYSTEM_ADMIN]: {
    label: 'System Admin',
    color: '#EF4444',
    badgeClass: 'role-badge--system-admin',
    dashboardPath: '/dashboard/system-admin',
  },
};

// Route paths
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  UNAUTHORIZED: '/unauthorized',
  STUDENT_DASHBOARD: '/dashboard/student',
  TEACHER_DASHBOARD: '/dashboard/teacher',
  COLLEGE_ADMIN_DASHBOARD: '/dashboard/college-admin',
  SYSTEM_ADMIN_DASHBOARD: '/dashboard/system-admin',
  TEACHERS: '/teachers',
  SUBJECTS: '/subjects',
  TIMETABLE: '/timetable',
  DOUBTS: '/doubts',
};

// Firestore collection names
export const COLLECTIONS = {
  USERS: 'users',
  IDENTIFIER_MAP: 'identifier_map',
  STAFF: 'staff',
  SUBJECTS: 'subjects',
  TEACHER_SUBJECTS: 'teacherSubjects',
  TIMETABLE: 'timetable',
  DOUBTS: 'doubts',
  DOUBT_REPLIES: 'doubtReplies',
  COURSES: 'courses',
  CLASSES: 'classes',
  ASSIGNMENTS: 'assignments',
  GRADES: 'grades',
  ATTENDANCE: 'attendance',
  NOTIFICATIONS: 'notifications',
  COLLEGES: 'colleges',
  SYSTEM_HEALTH: 'systemHealth',
};

// Navigation items per role
export const NAV_ITEMS = {
  [ROLES.STUDENT]: [
    { label: 'Dashboard', path: ROUTES.STUDENT_DASHBOARD, icon: 'HiOutlineHome' },
    { label: 'Subjects', path: ROUTES.SUBJECTS, icon: 'HiOutlineBookOpen' },
    { label: 'Timetable', path: ROUTES.TIMETABLE, icon: 'HiOutlineCalendar' },
    { label: 'Ask Doubts', path: ROUTES.DOUBTS, icon: 'HiOutlineChatAlt2' },
    { label: 'Assignments', path: '/assignments', icon: 'HiOutlineClipboardList' },
    { label: 'Grades', path: '/grades', icon: 'HiOutlineChartBar' },
  ],
  [ROLES.TEACHER]: [
    { label: 'Dashboard', path: ROUTES.TEACHER_DASHBOARD, icon: 'HiOutlineHome' },
    { label: 'Subjects', path: ROUTES.SUBJECTS, icon: 'HiOutlineBookOpen' },
    { label: 'Timetable', path: ROUTES.TIMETABLE, icon: 'HiOutlineCalendar' },
    { label: 'Student Doubts', path: ROUTES.DOUBTS, icon: 'HiOutlineChatAlt2' },
    { label: 'My Classes', path: '/classes', icon: 'HiOutlineAcademicCap' },
    { label: 'Students', path: '/students', icon: 'HiOutlineUsers' },
    { label: 'Attendance', path: '/attendance', icon: 'HiOutlineClipboardCheck' },
  ],
  [ROLES.COLLEGE_ADMIN]: [
    { label: 'Dashboard', path: ROUTES.COLLEGE_ADMIN_DASHBOARD, icon: 'HiOutlineHome' },
    { label: 'Staff & Teachers', path: ROUTES.TEACHERS, icon: 'HiOutlineUsers' },
    { label: 'Subjects', path: ROUTES.SUBJECTS, icon: 'HiOutlineBookOpen' },
    { label: 'Timetable', path: ROUTES.TIMETABLE, icon: 'HiOutlineCalendar' },
    { label: 'Student Doubts', path: ROUTES.DOUBTS, icon: 'HiOutlineChatAlt2' },
    { label: 'Students', path: '/students', icon: 'HiOutlineAcademicCap' },
    { label: 'Enrollment', path: '/enrollment', icon: 'HiOutlineClipboardList' },
    { label: 'Reports', path: '/reports', icon: 'HiOutlineDocumentReport' },
  ],
  [ROLES.SYSTEM_ADMIN]: [
    { label: 'Dashboard', path: ROUTES.SYSTEM_ADMIN_DASHBOARD, icon: 'HiOutlineHome' },
    { label: 'Staff & Teachers', path: ROUTES.TEACHERS, icon: 'HiOutlineUsers' },
    { label: 'Subjects', path: ROUTES.SUBJECTS, icon: 'HiOutlineBookOpen' },
    { label: 'Timetable', path: ROUTES.TIMETABLE, icon: 'HiOutlineCalendar' },
    { label: 'Student Doubts', path: ROUTES.DOUBTS, icon: 'HiOutlineChatAlt2' },
    { label: 'Users', path: '/users', icon: 'HiOutlineUserGroup' },
    { label: 'Colleges', path: '/colleges', icon: 'HiOutlineOfficeBuilding' },
    { label: 'System Health', path: '/system-health', icon: 'HiOutlineShieldCheck' },
    { label: 'Settings', path: '/settings', icon: 'HiOutlineCog' },
  ],
};

// Valid roles array (for validation)
export const VALID_ROLES = Object.values(ROLES);

// Admin roles (any admin level)
export const ADMIN_ROLES = [ROLES.COLLEGE_ADMIN, ROLES.SYSTEM_ADMIN];

// Check if a role is any kind of admin
export const isAdminRole = (role) => ADMIN_ROLES.includes(role);
