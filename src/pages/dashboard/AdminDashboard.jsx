// System Admin Dashboard — Platform-wide administration
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineUsers,
  HiOutlineAcademicCap,
  HiOutlineBookOpen,
  HiOutlineShieldCheck,
  HiOutlineTrendingUp,
  HiOutlineCog,
  HiOutlineUserAdd,
  HiOutlineDocumentReport,
  HiOutlineOfficeBuilding,
  HiOutlineServer,
} from 'react-icons/hi';
import { useAuth } from '../../hooks/useAuth';
import { getGreeting } from '../../utils/helpers';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const SystemAdminDashboard = () => {
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const greeting = getGreeting();
  const firstName = userProfile?.displayName?.split(' ')[0] || 'Admin';
  const workerNumber = userProfile?.workerNumber || 'WRK-XXXXXX';

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Welcome */}
      <motion.div className="dashboard-welcome" variants={itemVariants}>
        <h1>{greeting}, <span className="gradient-text">{firstName}</span> 🛡️</h1>
        <p>System-wide administration and platform health • {workerNumber}</p>
      </motion.div>

      {/* Stats */}
      <motion.div className="dashboard-stats" variants={itemVariants}>
        <div className="glass-card stat-card">
          <div className="stat-icon stat-icon--primary">
            <HiOutlineUsers />
          </div>
          <div className="stat-content">
            <div className="stat-value">1,247</div>
            <div className="stat-label">Total Students</div>
            <div className="stat-change stat-change--up">↑ 86 this semester</div>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon stat-icon--success">
            <HiOutlineAcademicCap />
          </div>
          <div className="stat-content">
            <div className="stat-value">68</div>
            <div className="stat-label">Teachers</div>
            <div className="stat-change stat-change--up">↑ 5 new hires</div>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon stat-icon--warning">
            <HiOutlineOfficeBuilding />
          </div>
          <div className="stat-content">
            <div className="stat-value">8</div>
            <div className="stat-label">Colleges</div>
            <div className="stat-change stat-change--up">All active</div>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon stat-icon--info">
            <HiOutlineShieldCheck />
          </div>
          <div className="stat-content">
            <div className="stat-value">99.8%</div>
            <div className="stat-label">System Uptime</div>
            <div className="stat-change stat-change--up">Healthy</div>
          </div>
        </div>
      </motion.div>

      {/* Content Grid */}
      <div className="dashboard-grid">
        {/* Recent Registrations */}
        <motion.div variants={itemVariants}>
          <div className="section-header">
            <h3 className="section-title">Recent Registrations</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/users')}>
              View All Users
            </button>
          </div>

          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    {['Name', 'ID Number', 'Role', 'Joined'].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: 'Alice Johnson', id: 'STU-483921', role: 'student', joined: 'Today' },
                    { name: 'Dr. Smith', id: 'WRK-102847', role: 'teacher', joined: 'Yesterday' },
                    { name: 'Bob Chen', id: 'STU-583012', role: 'student', joined: '2 days ago' },
                    { name: 'Maria Garcia', id: 'WRK-204851', role: 'college_admin', joined: '3 days ago' },
                    { name: 'Prof. Davis', id: 'WRK-301295', role: 'teacher', joined: '4 days ago' },
                  ].map((user, i) => {
                    const roleClasses = {
                      student: 'role-badge--student',
                      teacher: 'role-badge--teacher',
                      college_admin: 'role-badge--college-admin',
                      system_admin: 'role-badge--system-admin',
                    };
                    const roleLabels = {
                      student: 'Student',
                      teacher: 'Teacher',
                      college_admin: 'College Admin',
                      system_admin: 'System Admin',
                    };
                    return (
                      <tr key={i}>
                        <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{user.name}</td>
                        <td style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{user.id}</td>
                        <td>
                          <span className={`role-badge ${roleClasses[user.role]}`}>
                            <span className="role-badge-dot" />
                            {roleLabels[user.role]}
                          </span>
                        </td>
                        <td style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>{user.joined}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>

        {/* System Admin Quick Actions */}
        <motion.div variants={itemVariants}>
          <div className="section-header">
            <h3 className="section-title">System Tools</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {[
              { icon: HiOutlineUserAdd, label: 'Add User', desc: 'Create new user account', color: 'var(--primary-400)', path: '/users' },
              { icon: HiOutlineOfficeBuilding, label: 'Manage Colleges', desc: 'Add or configure colleges', color: 'var(--success-400)', path: '/colleges' },
              { icon: HiOutlineServer, label: 'System Health', desc: 'Monitor platform status', color: 'var(--info-400)', path: '/system-health' },
              { icon: HiOutlineDocumentReport, label: 'System Reports', desc: 'Analytics & insights', color: 'var(--warning-400)', path: '/reports' },
              { icon: HiOutlineCog, label: 'Settings', desc: 'System configuration', color: 'var(--text-secondary)', path: '/settings' },
            ].map((action, i) => (
              <button key={i} type="button" className="glass-card interactive-card" onClick={() => navigate(action.path)} style={{
                padding: 'var(--space-4)',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                cursor: 'pointer',
                textAlign: 'left',
                width: '100%',
              }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 'var(--radius-lg)',
                  background: `${action.color}15`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: action.color,
                  fontSize: 'var(--font-size-lg)',
                  flexShrink: 0,
                }}>
                  <action.icon />
                </div>
                <div>
                  <div style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)', color: 'var(--text-primary)' }}>{action.label}</div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>{action.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default SystemAdminDashboard;
