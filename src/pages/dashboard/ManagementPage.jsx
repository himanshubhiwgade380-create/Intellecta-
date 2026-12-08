// Interactive Management Page for role-based navigation sections
import { useState, useMemo, useEffect } from 'react';
import {
  HiOutlinePlus,
  HiOutlineSearch,
  HiOutlineX,
  HiOutlineDownload,
  HiOutlineCheckCircle,
  HiOutlineTrash,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { COLLECTIONS, ROLES } from '../../utils/constants';
import { subscribeCollection } from '../../services/academicService';
import {
  createCollegeRecord,
  createSystemHealthRecord,
  deleteCollegeRecord,
  deleteSystemHealthRecord,
} from '../../services/managementService';
import { createManagedUser, deleteManagedUser } from '../../services/userService';

const REMOTE_COLLECTIONS = {
  users: COLLECTIONS.USERS,
  colleges: COLLECTIONS.COLLEGES,
  'system-health': COLLECTIONS.SYSTEM_HEALTH,
};

const toManagementRows = (section, documents) => documents.map((document) => {
  if (section === 'users') {
    const roleLabels = {
      [ROLES.STUDENT]: 'Student',
      [ROLES.TEACHER]: 'Teacher',
      [ROLES.COLLEGE_ADMIN]: 'College Admin',
      [ROLES.SYSTEM_ADMIN]: 'System Admin',
    };
    return {
      id: document.id,
      col1: document.displayName || document.name || document.email || 'Unnamed User',
      col2: document.studentNumber || document.workerNumber || '—',
      col3: roleLabels[document.role] || document.role || '—',
      col4: document.department || '—',
      status: document.isActive === false ? 'Inactive' : 'Active',
    };
  }
  if (section === 'colleges') {
    return {
      id: document.id,
      col1: document.code || '—',
      col2: document.name || '—',
      col3: document.dean || '—',
      col4: document.students || '—',
      status: document.status || 'Active',
    };
  }
  return {
    id: document.id,
    col1: document.service || '—',
    col2: document.region || '—',
    col3: document.latency || '—',
    col4: document.uptime || '—',
    status: document.status || 'Healthy',
  };
});

const INITIAL_USER_FORM = {
  displayName: '',
  email: '',
  password: '',
  role: ROLES.STUDENT,
  department: '',
};

const SECTION_DATA = {
  courses: {
    filters: ['All', 'Active', 'Upcoming'],
    actionLabel: 'Add Course',
    canCreateRoles: [ROLES.TEACHER, ROLES.COLLEGE_ADMIN, ROLES.SYSTEM_ADMIN],
    columns: ['Code', 'Course Name', 'Instructor', 'Credits', 'Status'],
    fields: [
      { key: 'col1', label: 'Course Code', placeholder: 'e.g. CS-301' },
      { key: 'col2', label: 'Course Name', placeholder: 'e.g. Data Structures' },
      { key: 'col3', label: 'Instructor', placeholder: 'e.g. Dr. Mehta' },
      { key: 'col4', label: 'Credits', placeholder: 'e.g. 4' },
    ],
    rows: [
      { id: 1, col1: 'CS-101', col2: 'Introduction to Programming', col3: 'Dr. Alan Smith', col4: '4', status: 'Active' },
      { id: 2, col1: 'MA-201', col2: 'Linear Algebra', col3: 'Prof. Elena Davis', col4: '3', status: 'Active' },
      { id: 3, col1: 'PH-105', col2: 'Applied Physics', col3: 'Dr. Rajesh Rao', col4: '4', status: 'Active' },
      { id: 4, col1: 'CS-310', col2: 'Database Systems', col3: 'Maria Garcia', col4: '3', status: 'Upcoming' },
    ],
  },
  assignments: {
    filters: ['All', 'Pending', 'Submitted', 'Graded'],
    actionLabel: 'New Assignment',
    canCreateRoles: [ROLES.TEACHER, ROLES.COLLEGE_ADMIN, ROLES.SYSTEM_ADMIN],
    columns: ['Assignment', 'Course', 'Due Date', 'Points', 'Status'],
    fields: [
      { key: 'col1', label: 'Assignment Title', placeholder: 'e.g. Lab Report 4' },
      { key: 'col2', label: 'Course', placeholder: 'e.g. Applied Physics' },
      { key: 'col3', label: 'Due Date', placeholder: 'e.g. Dec 15' },
      { key: 'col4', label: 'Max Points', placeholder: 'e.g. 100' },
    ],
    rows: [
      { id: 1, col1: 'Problem Set #5', col2: 'Linear Algebra', col3: 'Dec 08', col4: '50 pts', status: 'Pending' },
      { id: 2, col1: 'SQL Normalization Lab', col2: 'Database Systems', col3: 'Dec 11', col4: '100 pts', status: 'Pending' },
      { id: 3, col1: 'Kinematics Simulation', col2: 'Applied Physics', col3: 'Dec 02', col4: '40 pts', status: 'Submitted' },
      { id: 4, col1: 'Recursion Worksheet', col2: 'Intro to Programming', col3: 'Nov 25', col4: '100 pts', status: 'Graded' },
    ],
  },
  grades: {
    filters: ['All', 'A', 'B', 'Pending'],
    actionLabel: 'Add Grade',
    canCreateRoles: [ROLES.TEACHER, ROLES.COLLEGE_ADMIN, ROLES.SYSTEM_ADMIN],
    columns: ['Course / Student', 'Assessment', 'Score', 'Grade', 'Status'],
    fields: [
      { key: 'col1', label: 'Course / Student', placeholder: 'e.g. Applied Physics' },
      { key: 'col2', label: 'Assessment', placeholder: 'e.g. Midterm Exam' },
      { key: 'col3', label: 'Score', placeholder: 'e.g. 92%' },
      { key: 'col4', label: 'Letter Grade', placeholder: 'e.g. A' },
    ],
    rows: [
      { id: 1, col1: 'Applied Physics', col2: 'Quiz #3', col3: '94%', col4: 'A', status: 'A' },
      { id: 2, col1: 'Intro to Programming', col2: 'Project 1', col3: '89%', col4: 'A-', status: 'A' },
      { id: 3, col1: 'Linear Algebra', col2: 'Midterm', col3: '84%', col4: 'B+', status: 'B' },
      { id: 4, col1: 'Database Systems', col2: 'Lab 2', col3: '—', col4: '—', status: 'Pending' },
    ],
  },
  schedule: {
    filters: ['All', 'Morning', 'Afternoon'],
    actionLabel: null,
    columns: ['Day', 'Time', 'Subject', 'Room', 'Session'],
    rows: [
      { id: 1, col1: 'Mon / Wed', col2: '09:00 AM', col3: 'Mathematics', col4: 'Room 301', status: 'Morning' },
      { id: 2, col1: 'Mon / Thu', col2: '11:00 AM', col3: 'Applied Physics', col4: 'Lab 2B', status: 'Morning' },
      { id: 3, col1: 'Tue / Thu', col2: '02:00 PM', col3: 'Computer Science', col4: 'Room 405', status: 'Afternoon' },
      { id: 4, col1: 'Friday', col2: '04:00 PM', col3: 'English Literature', col4: 'Room 201', status: 'Afternoon' },
    ],
  },
  classes: {
    filters: ['All', 'Completed', 'In Progress', 'Upcoming'],
    actionLabel: 'Create Class',
    canCreateRoles: [ROLES.TEACHER, ROLES.COLLEGE_ADMIN],
    columns: ['Class', 'Schedule', 'Room', 'Students', 'Status'],
    fields: [
      { key: 'col1', label: 'Class Name', placeholder: 'e.g. Physics 301' },
      { key: 'col2', label: 'Time', placeholder: 'e.g. 11:30 AM' },
      { key: 'col3', label: 'Room', placeholder: 'e.g. Lab 1A' },
      { key: 'col4', label: 'Enrolled Count', placeholder: 'e.g. 24' },
    ],
    rows: [
      { id: 1, col1: 'Physics 101', col2: '08:30 AM', col3: 'Lab 2B', col4: '32', status: 'Completed' },
      { id: 2, col1: 'Physics 202', col2: '10:30 AM', col3: 'Room 305', col4: '28', status: 'In Progress' },
      { id: 3, col1: 'AP Physics', col2: '01:00 PM', col3: 'Lab 3A', col4: '18', status: 'Upcoming' },
    ],
  },
  students: {
    filters: ['All', 'Active', 'Probation'],
    actionLabel: 'Add Student',
    canCreateRoles: [ROLES.TEACHER, ROLES.COLLEGE_ADMIN, ROLES.SYSTEM_ADMIN],
    columns: ['Student ID', 'Full Name', 'Program', 'Attendance', 'Status'],
    fields: [
      { key: 'col1', label: 'Student ID', placeholder: 'e.g. STU-612045' },
      { key: 'col2', label: 'Full Name', placeholder: 'e.g. Aarav Sharma' },
      { key: 'col3', label: 'Program', placeholder: 'e.g. B.Sc. CS' },
      { key: 'col4', label: 'Attendance', placeholder: 'e.g. 95%' },
    ],
    rows: [
      { id: 1, col1: 'STU-483921', col2: 'Alice Johnson', col3: 'B.Sc. Computer Science', col4: '96%', status: 'Active' },
      { id: 2, col1: 'STU-583012', col2: 'Bob Chen', col3: 'B.Sc. Information Tech', col4: '91%', status: 'Active' },
      { id: 3, col1: 'STU-719204', col2: 'Neha Verma', col3: 'M.Sc. Data Science', col4: '89%', status: 'Active' },
      { id: 4, col1: 'STU-340918', col2: 'Liam Patel', col3: 'B.Sc. Computer Science', col4: '72%', status: 'Probation' },
    ],
  },
  attendance: {
    filters: ['All', 'Present', 'Absent'],
    toggleStatus: true,
    columns: ['Student ID', 'Name', 'Class', 'Date', 'Status'],
    rows: [
      { id: 1, col1: 'STU-483921', col2: 'Alice Johnson', col3: 'Physics 202', col4: 'Today', status: 'Present' },
      { id: 2, col1: 'STU-583012', col2: 'Bob Chen', col3: 'Physics 202', col4: 'Today', status: 'Present' },
      { id: 3, col1: 'STU-719204', col2: 'Neha Verma', col3: 'Physics 202', col4: 'Today', status: 'Absent' },
      { id: 4, col1: 'STU-340918', col2: 'Liam Patel', col3: 'Physics 202', col4: 'Today', status: 'Present' },
    ],
  },
  teachers: {
    filters: ['All', 'Active', 'On Leave'],
    actionLabel: 'Assign Teacher',
    canCreateRoles: [ROLES.COLLEGE_ADMIN, ROLES.SYSTEM_ADMIN],
    columns: ['Worker ID', 'Name', 'Department', 'Courses', 'Status'],
    fields: [
      { key: 'col1', label: 'Worker ID', placeholder: 'e.g. WRK-449012' },
      { key: 'col2', label: 'Full Name', placeholder: 'e.g. Dr. Priya Nair' },
      { key: 'col3', label: 'Department', placeholder: 'e.g. Computer Science' },
      { key: 'col4', label: 'Assigned Courses', placeholder: 'e.g. 3' },
    ],
    rows: [
      { id: 1, col1: 'WRK-102847', col2: 'Dr. Alan Smith', col3: 'Physics', col4: '3', status: 'Active' },
      { id: 2, col1: 'WRK-301295', col2: 'Prof. Elena Davis', col3: 'Mathematics', col4: '4', status: 'Active' },
      { id: 3, col1: 'WRK-419820', col2: 'Dr. Rajesh Rao', col3: 'Computer Science', col4: '3', status: 'Active' },
      { id: 4, col1: 'WRK-512093', col2: 'Prof. Sara Lee', col3: 'English', col4: '2', status: 'On Leave' },
    ],
  },
  department: {
    filters: ['All', 'Active'],
    actionLabel: 'Add Program',
    canCreateRoles: [ROLES.COLLEGE_ADMIN, ROLES.SYSTEM_ADMIN],
    columns: ['Program', 'Head', 'Students', 'Capacity', 'Status'],
    fields: [
      { key: 'col1', label: 'Program Name', placeholder: 'e.g. B.Sc. AI & ML' },
      { key: 'col2', label: 'Coordinator', placeholder: 'e.g. Dr. Rao' },
      { key: 'col3', label: 'Enrolled', placeholder: 'e.g. 60' },
      { key: 'col4', label: 'Capacity', placeholder: 'e.g. 80' },
    ],
    rows: [
      { id: 1, col1: 'B.Sc. Computer Science', col2: 'Dr. Alan Smith', col3: '120', col4: '150', status: 'Active' },
      { id: 2, col1: 'B.Sc. Information Technology', col2: 'Maria Garcia', col3: '95', col4: '100', status: 'Active' },
      { id: 3, col1: 'M.Sc. Data Science', col2: 'Prof. Elena Davis', col3: '45', col4: '60', status: 'Active' },
    ],
  },
  enrollment: {
    filters: ['All', 'Pending', 'Approved'],
    toggleApprove: true,
    columns: ['Applicant', 'Student ID', 'Program', 'Submitted', 'Status'],
    rows: [
      { id: 1, col1: 'Rohan Kapoor', col2: 'STU-891203', col3: 'B.Sc. Computer Science', col4: '2h ago', status: 'Pending' },
      { id: 2, col1: 'Maya Lin', col2: 'STU-672310', col3: 'M.Sc. Data Science', col4: '5h ago', status: 'Pending' },
      { id: 3, col1: 'Alice Johnson', col2: 'STU-483921', col3: 'B.Sc. Computer Science', col4: '1d ago', status: 'Approved' },
    ],
  },
  users: {
    filters: ['All', 'Active', 'Inactive'],
    actionLabel: 'Add User',
    canCreateRoles: [ROLES.SYSTEM_ADMIN],
    columns: ['Name', 'ID Number', 'Role', 'Department', 'Status'],
    rows: [],
  },
  colleges: {
    filters: ['All', 'Active'],
    actionLabel: 'Add College',
    canCreateRoles: [ROLES.SYSTEM_ADMIN],
    columns: ['Code', 'College Name', 'Dean', 'Students', 'Status'],
    fields: [
      { key: 'col1', label: 'College Code', placeholder: 'e.g. ENG-01' },
      { key: 'col2', label: 'College Name', placeholder: 'e.g. School of Engineering' },
      { key: 'col3', label: 'Dean', placeholder: 'e.g. Dr. Verma' },
      { key: 'col4', label: 'Students', placeholder: 'e.g. 420' },
    ],
    rows: [],
  },
  'system-health': {
    filters: ['All', 'Healthy', 'Degraded', 'Unhealthy'],
    actionLabel: 'Add Service',
    canCreateRoles: [ROLES.SYSTEM_ADMIN],
    columns: ['Service', 'Region', 'Latency', 'Uptime', 'Status'],
    fields: [
      { key: 'col1', label: 'Service Name', placeholder: 'e.g. Cloud Firestore' },
      { key: 'col2', label: 'Region', placeholder: 'e.g. us-central1' },
      { key: 'col3', label: 'Latency', placeholder: 'e.g. 58 ms' },
      { key: 'col4', label: 'Uptime', placeholder: 'e.g. 99.95%' },
    ],
    rows: [],
  },
  reports: {
    filters: ['All', 'Ready'],
    exportable: true,
    columns: ['Report Name', 'Scope', 'Updated', 'Metric', 'Status'],
    rows: [
      { id: 1, col1: 'Semester Attendance Summary', col2: 'All Active Courses', col3: 'Today', col4: '92% avg', status: 'Ready' },
      { id: 2, col1: 'Grade Distribution', col2: 'Current Term', col3: 'Yesterday', col4: '3.62 GPA', status: 'Ready' },
      { id: 3, col1: 'Enrollment Growth', col2: 'Department Wide', col3: '3 days ago', col4: '+11.4%', status: 'Ready' },
    ],
  },
};

const getStatusPillClass = (status) => {
  const s = (status || '').toLowerCase();
  if (['active', 'present', 'approved', 'graded', 'completed', 'healthy', 'ready', 'a'].includes(s)) {
    return 'status-pill status-pill--success';
  }
  if (['pending', 'upcoming', 'in progress', 'on leave', 'b', 'morning', 'afternoon'].includes(s)) {
    return 'status-pill status-pill--warning';
  }
  if (['absent', 'inactive', 'probation'].includes(s)) {
    return 'status-pill status-pill--danger';
  }
  return 'status-pill status-pill--info';
};

const ManagementPage = ({ section, title, description }) => {
  const { currentUser, userRole } = useAuth();
  const config = SECTION_DATA[section];

  const [rows, setRows] = useState(config?.rows || []);
  const [recordsLoading, setRecordsLoading] = useState(Boolean(REMOTE_COLLECTIONS[section]));
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [formValues, setFormValues] = useState({ col1: '', col2: '', col3: '', col4: '' });
  const [userForm, setUserForm] = useState(INITIAL_USER_FORM);
  const [healthStatus, setHealthStatus] = useState('Healthy');
  const [saving, setSaving] = useState(false);
  const [deletingRowId, setDeletingRowId] = useState(null);

  // Settings state (used when section === 'settings')
  const [settings, setSettings] = useState({
    allowSelfRegistration: true,
    enforceStrongPasswords: true,
    emailNotifications: true,
    maintenanceMode: false,
  });

  // Reset local view state whenever the route section changes
  useEffect(() => {
    setSearch('');
    setActiveFilter('All');
    setModalOpen(false);
    setFormValues({ col1: '', col2: '', col3: '', col4: '' });
    setUserForm(INITIAL_USER_FORM);
    setHealthStatus('Healthy');

    const collectionName = REMOTE_COLLECTIONS[section];
    if (collectionName) {
      setRows([]);
      setRecordsLoading(true);
      return subscribeCollection(
        collectionName,
        (documents) => {
          setRows(toManagementRows(section, documents));
          setRecordsLoading(false);
        },
        (error) => {
          setRecordsLoading(false);
          toast.error(error.message || `Could not load ${title.toLowerCase()}`);
        }
      );
    }

    setRows(SECTION_DATA[section]?.rows || []);
    setRecordsLoading(false);
    return undefined;
  }, [section, title]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesFilter = activeFilter === 'All' || row.status === activeFilter;
      const matchesSearch =
        !query ||
        [row.col1, row.col2, row.col3, row.col4, row.status]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(query));
      return matchesFilter && matchesSearch;
    });
  }, [rows, search, activeFilter]);

  // Special interactive view for Settings
  if (section === 'settings') {
    const items = [
      { key: 'allowSelfRegistration', label: 'Self Registration', desc: 'Allow students and staff to register accounts online' },
      { key: 'enforceStrongPasswords', label: 'Strong Password Policy', desc: 'Require uppercase, lowercase, and numeric characters' },
      { key: 'emailNotifications', label: 'Email Notifications', desc: 'Send automated alerts for grades and announcements' },
      { key: 'maintenanceMode', label: 'Maintenance Mode', desc: 'Temporarily restrict non-admin logins during updates' },
    ];

    return (
      <div>
        <div className="dashboard-welcome">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>

        <div className="glass-card" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          {items.map((item) => (
            <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap', paddingBottom: 'var(--space-4)', borderBottom: '1px solid var(--border-color-subtle)' }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-base)' }}>{item.label}</div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)', marginTop: 4 }}>{item.desc}</div>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${settings[item.key] ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSettings((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
              >
                {settings[item.key] ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => toast.success('System preferences saved!')}
            >
              <HiOutlineCheckCircle /> Save Settings
            </button>
          </div>
        </div>
      </div>
    );
  }

  const canCreate = config?.actionLabel && (!config.canCreateRoles || config.canCreateRoles.includes(userRole));
  const canDelete = userRole === ROLES.SYSTEM_ADMIN
    && ['users', 'colleges', 'system-health'].includes(section);

  const handleToggleRow = (id) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        if (config.toggleStatus) {
          const next = row.status === 'Present' ? 'Absent' : 'Present';
          toast.success(`${row.col2} marked ${next}`);
          return { ...row, status: next };
        }
        if (config.toggleApprove) {
          const next = row.status === 'Approved' ? 'Pending' : 'Approved';
          toast.success(`${row.col1}: ${next}`);
          return { ...row, status: next };
        }
        return row;
      })
    );
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (section === 'users') {
        if (!userForm.displayName.trim() || !userForm.email.trim() || !userForm.password) {
          throw new Error('Name, email, and temporary password are required.');
        }
        const result = await createManagedUser({
          ...userForm,
          displayName: userForm.displayName.trim(),
          email: userForm.email.trim(),
        });
        toast.success(result.message || `User created. Login ID: ${result.identifierNumber}`);
      } else if (section === 'colleges') {
        if (!formValues.col1.trim() || !formValues.col2.trim()) {
          throw new Error('College code and college name are required.');
        }
        await createCollegeRecord({
          code: formValues.col1,
          name: formValues.col2,
          dean: formValues.col3,
          students: formValues.col4,
        });
        toast.success('College created');
      } else if (section === 'system-health') {
        if (!formValues.col1.trim() || !formValues.col2.trim()) {
          throw new Error('Service name and region are required.');
        }
        await createSystemHealthRecord({
          service: formValues.col1,
          region: formValues.col2,
          latency: formValues.col3,
          uptime: formValues.col4,
          status: healthStatus,
        });
        toast.success('System health service created');
      } else {
        if (!formValues.col1.trim() || !formValues.col2.trim()) {
          throw new Error('Please fill in the required fields.');
        }
        const defaultStatus = config.filters.find((filter) => filter !== 'All') || 'Active';
        setRows((prev) => [{
          id: Date.now(),
          col1: formValues.col1.trim(),
          col2: formValues.col2.trim(),
          col3: formValues.col3.trim() || '—',
          col4: formValues.col4.trim() || '—',
          status: defaultStatus,
        }, ...prev]);
        toast.success(`${config.actionLabel} completed!`);
      }

      setModalOpen(false);
      setFormValues({ col1: '', col2: '', col3: '', col4: '' });
      setUserForm(INITIAL_USER_FORM);
      setHealthStatus('Healthy');
    } catch (error) {
      toast.error(error.message || `Could not create ${title.toLowerCase()} record`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRow = async (row) => {
    const label = section === 'colleges' ? row.col2 : row.col1;
    if (!window.confirm(`Permanently delete "${label}"? This cannot be undone.`)) return;

    setDeletingRowId(row.id);
    try {
      if (section === 'users') {
        await deleteManagedUser(row.id);
      } else if (section === 'colleges') {
        await deleteCollegeRecord(row.id);
      } else if (section === 'system-health') {
        await deleteSystemHealthRecord(row.id);
      }
      const deletedLabel = {
        users: 'User account',
        colleges: 'College',
        'system-health': 'System health service',
      }[section] || title;
      toast.success(`${deletedLabel} deleted`);
    } catch (error) {
      toast.error(error.message || `Could not delete ${title.toLowerCase()} record`);
    } finally {
      setDeletingRowId(null);
    }
  };

  const handleExport = () => {
    const headers = config.columns.join(',');
    const csvRows = filteredRows.map((r) =>
      [r.col1, r.col2, r.col3, r.col4, r.status]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[headers, ...csvRows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `intellecta-${section}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('CSV report downloaded!');
  };

  const handleActionColumn = config?.toggleStatus || config?.toggleApprove;

  return (
    <div>
      <div className="dashboard-welcome">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      {/* Toolbar */}
      <div className="page-toolbar">
        <div className="input-with-icon page-toolbar-search">
          <HiOutlineSearch className="input-icon" />
          <input
            type="text"
            className="input-field"
            placeholder={`Search ${title.toLowerCase()}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-pills">
          {(config?.filters || ['All']).map((filter) => (
            <button
              key={filter}
              type="button"
              className={`filter-pill ${activeFilter === filter ? 'active' : ''}`}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          {config?.exportable && (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleExport}>
              <HiOutlineDownload /> Export CSV
            </button>
          )}
          {canCreate && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
              <HiOutlinePlus /> {config.actionLabel}
            </button>
          )}
        </div>
      </div>

      {/* Responsive Data Table */}
      <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                {(config?.columns || []).map((col) => (
                  <th key={col}>{col}</th>
                ))}
                {(handleActionColumn || canDelete) && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {recordsLoading ? (
                <tr>
                  <td colSpan={(config?.columns?.length || 5) + (handleActionColumn || canDelete ? 1 : 0)} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                    <div className="spinner" />
                  </td>
                </tr>
              ) : filteredRows.length > 0 ? (
                filteredRows.map((row) => (
                  <tr key={row.id}>
                    <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{row.col1}</td>
                    <td>{row.col2}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{row.col3}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{row.col4}</td>
                    <td>
                      <span className={getStatusPillClass(row.status)}>{row.status}</span>
                    </td>
                    {handleActionColumn && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleToggleRow(row.id)}
                        >
                          {config.toggleStatus
                            ? row.status === 'Present' ? 'Mark Absent' : 'Mark Present'
                            : row.status === 'Approved' ? 'Set Pending' : 'Approve'}
                        </button>
                      </td>
                    )}
                    {canDelete && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteRow(row)}
                          aria-label={`Delete ${row.col1}`}
                          title={section === 'users' && row.id === currentUser?.uid ? 'You cannot delete your own account' : 'Delete record'}
                          disabled={deletingRowId === row.id || (section === 'users' && row.id === currentUser?.uid)}
                        >
                          <HiOutlineTrash />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={(config?.columns?.length || 5) + (handleActionColumn || canDelete ? 1 : 0)} style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--text-tertiary)' }}>
                    No records match your search or filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Item Modal */}
      {modalOpen && (section === 'users' || config?.fields) && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={config.actionLabel}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
              <h3 style={{ fontSize: 'var(--font-size-xl)' }}>{config.actionLabel}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setModalOpen(false)} aria-label="Close modal">
                <HiOutlineX />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {section === 'users' ? (
                <>
                  <div className="input-group">
                    <label className="input-label" htmlFor="managed-user-name">Full Name *</label>
                    <input
                      id="managed-user-name"
                      type="text"
                      className="input-field"
                      value={userForm.displayName}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, displayName: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label" htmlFor="managed-user-email">Email *</label>
                    <input
                      id="managed-user-email"
                      type="email"
                      className="input-field"
                      value={userForm.email}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, email: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label" htmlFor="managed-user-password">Temporary Password *</label>
                    <input
                      id="managed-user-password"
                      type="password"
                      className="input-field"
                      minLength={6}
                      value={userForm.password}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, password: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label" htmlFor="managed-user-role">Role *</label>
                    <select
                      id="managed-user-role"
                      className="select-field"
                      value={userForm.role}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, role: e.target.value }))}
                    >
                      {Object.entries({
                        [ROLES.STUDENT]: 'Student',
                        [ROLES.TEACHER]: 'Teacher',
                        [ROLES.COLLEGE_ADMIN]: 'College Admin',
                        [ROLES.SYSTEM_ADMIN]: 'System Admin',
                      }).map(([role, label]) => (
                        <option key={role} value={role}>{label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label" htmlFor="managed-user-department">Department</label>
                    <input
                      id="managed-user-department"
                      type="text"
                      className="input-field"
                      value={userForm.department}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, department: e.target.value }))}
                    />
                  </div>
                </>
              ) : config.fields.map((field, index) => (
                <div className="input-group" key={field.key}>
                  <label className="input-label" htmlFor={`modal-${field.key}`}>{field.label}</label>
                  <input
                    id={`modal-${field.key}`}
                    type="text"
                    className="input-field"
                    placeholder={field.placeholder}
                    value={formValues[field.key]}
                    onChange={(e) => setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    required={index < 2}
                  />
                </div>
              ))}
              {section === 'system-health' && (
                <div className="input-group">
                  <label className="input-label" htmlFor="health-status">Status</label>
                  <select
                    id="health-status"
                    className="select-field"
                    value={healthStatus}
                    onChange={(e) => setHealthStatus(e.target.value)}
                  >
                    {['Healthy', 'Degraded', 'Unhealthy'].map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagementPage;
