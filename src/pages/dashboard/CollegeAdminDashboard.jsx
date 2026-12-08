// College Admin Dashboard
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineUsers,
  HiOutlineAcademicCap,
  HiOutlineBookOpen,
  HiOutlineOfficeBuilding,
  HiOutlineClipboardList,
  HiOutlineDocumentReport,
  HiOutlineTrendingUp,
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

const CollegeAdminDashboard = () => {
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const greeting = getGreeting();
  const firstName = userProfile?.displayName?.split(' ')[0] || 'Admin';
  const department = userProfile?.department || 'Your Department';
  const workerNumber = userProfile?.workerNumber || 'WRK-XXXXXX';

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Welcome */}
      <motion.div className="dashboard-welcome" variants={itemVariants}>
        <h1>{greeting}, <span className="gradient-text">{firstName}</span> 🏛️</h1>
        <p>College administration overview for <strong>{department}</strong> • {workerNumber}</p>
      </motion.div>

      {/* Stats */}
      <motion.div className="dashboard-stats" variants={itemVariants}>
        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/students')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/students')}>
          <div className="stat-icon stat-icon--primary">
            <HiOutlineUsers />
          </div>
          <div className="stat-content">
            <div className="stat-value">485</div>
            <div className="stat-label">Students Enrolled</div>
            <div className="stat-change stat-change--up">↑ 32 this semester</div>
          </div>
        </div>

        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/teachers')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/teachers')}>
          <div className="stat-icon stat-icon--success">
            <HiOutlineAcademicCap />
          </div>
          <div className="stat-content">
            <div className="stat-value">24</div>
            <div className="stat-label">Department Teachers</div>
            <div className="stat-change stat-change--up">Full capacity</div>
          </div>
        </div>

        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/subjects')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/subjects')}>
          <div className="stat-icon stat-icon--warning">
            <HiOutlineBookOpen />
          </div>
          <div className="stat-content">
            <div className="stat-value">18</div>
            <div className="stat-label">Active Courses</div>
            <div className="stat-change stat-change--up">3 new this term</div>
          </div>
        </div>

        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/reports')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/reports')}>
          <div className="stat-icon stat-icon--info">
            <HiOutlineTrendingUp />
          </div>
          <div className="stat-content">
            <div className="stat-value">91%</div>
            <div className="stat-label">Pass Rate</div>
            <div className="stat-change stat-change--up">↑ 4% improvement</div>
          </div>
        </div>
      </motion.div>

      {/* Content Grid */}
      <div className="dashboard-grid">
        {/* Department Overview */}
        <motion.div variants={itemVariants}>
          <div className="section-header">
            <h3 className="section-title">Enrollment Overview</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/reports')}>Full Report</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {[
              { program: 'B.Sc. Computer Science', students: 120, capacity: 150, color: 'var(--primary-400)' },
              { program: 'B.Sc. Information Technology', students: 95, capacity: 100, color: 'var(--success-400)' },
              { program: 'M.Sc. Data Science', students: 45, capacity: 60, color: 'var(--warning-400)' },
              { program: 'M.Sc. Cybersecurity', students: 38, capacity: 50, color: 'var(--info-400)' },
            ].map((prog, i) => {
              const fillPercent = Math.round((prog.students / prog.capacity) * 100);
              return (
                <div key={i} className="glass-card" style={{ padding: 'var(--space-4)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                    <span style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)' }}>{prog.program}</span>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>{prog.students}/{prog.capacity}</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--slate-700)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%',
                      width: `${fillPercent}%`,
                      background: prog.color,
                      borderRadius: 3,
                      transition: 'width 0.5s ease',
                    }} />
                  </div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginTop: 'var(--space-1)' }}>
                    {fillPercent}% capacity
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Admin Actions */}
        <motion.div variants={itemVariants}>
          <div className="section-header">
            <h3 className="section-title">Admin Actions</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {[
              { icon: HiOutlineClipboardList, label: 'Manage Enrollment', desc: 'Approve or review applications', color: 'var(--primary-400)', path: '/enrollment' },
              { icon: HiOutlineUsers, label: 'Teacher Assignments', desc: 'Assign teachers to courses', color: 'var(--success-400)', path: '/teachers' },
              { icon: HiOutlineDocumentReport, label: 'Department Reports', desc: 'Performance & analytics', color: 'var(--warning-400)', path: '/reports' },
              { icon: HiOutlineOfficeBuilding, label: 'Department Settings', desc: 'Manage department config', color: 'var(--text-secondary)', path: '/department' },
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

export default CollegeAdminDashboard;
