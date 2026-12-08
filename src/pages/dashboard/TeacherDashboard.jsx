// Teacher Dashboard
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineUsers,
  HiOutlineAcademicCap,
  HiOutlineClipboardCheck,
  HiOutlineDocumentReport,
  HiOutlineClock,
  HiOutlineChartBar,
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

const TeacherDashboard = () => {
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const greeting = getGreeting();
  const firstName = userProfile?.displayName?.split(' ')[0] || 'Teacher';

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Welcome */}
      <motion.div className="dashboard-welcome" variants={itemVariants}>
        <h1>{greeting}, <span className="gradient-text">{firstName}</span> 📚</h1>
        <p>Manage your classes, track student progress, and stay organized.</p>
      </motion.div>

      {/* Stats */}
      <motion.div className="dashboard-stats" variants={itemVariants}>
        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/classes')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/classes')}>
          <div className="stat-icon stat-icon--primary">
            <HiOutlineAcademicCap />
          </div>
          <div className="stat-content">
            <div className="stat-value">5</div>
            <div className="stat-label">Active Classes</div>
            <div className="stat-change stat-change--up">3 today</div>
          </div>
        </div>

        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/students')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/students')}>
          <div className="stat-icon stat-icon--success">
            <HiOutlineUsers />
          </div>
          <div className="stat-content">
            <div className="stat-value">142</div>
            <div className="stat-label">Total Students</div>
            <div className="stat-change stat-change--up">↑ 12 new this month</div>
          </div>
        </div>

        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/assignments')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/assignments')}>
          <div className="stat-icon stat-icon--warning">
            <HiOutlineClipboardCheck />
          </div>
          <div className="stat-content">
            <div className="stat-value">8</div>
            <div className="stat-label">Pending Reviews</div>
            <div className="stat-change stat-change--down">3 urgent</div>
          </div>
        </div>

        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/grades')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/grades')}>
          <div className="stat-icon stat-icon--info">
            <HiOutlineChartBar />
          </div>
          <div className="stat-content">
            <div className="stat-value">87%</div>
            <div className="stat-label">Class Average</div>
            <div className="stat-change stat-change--up">↑ 3% improvement</div>
          </div>
        </div>
      </motion.div>

      {/* Content Grid */}
      <div className="dashboard-grid">
        {/* Today's Classes */}
        <motion.div variants={itemVariants}>
          <div className="section-header">
            <h3 className="section-title">Today&apos;s Classes</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/classes')}>View All</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {[
              { time: '08:30 AM', class: 'Physics 101', students: 32, room: 'Lab 2B', status: 'Completed' },
              { time: '10:30 AM', class: 'Physics 202', students: 28, room: 'Room 305', status: 'In Progress' },
              { time: '01:00 PM', class: 'AP Physics', students: 18, room: 'Lab 3A', status: 'Upcoming' },
            ].map((cls, i) => (
              <div key={i} className="glass-card" style={{ padding: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                  <div style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)' }}>{cls.class}</div>
                  <span style={{
                    fontSize: 'var(--font-size-xs)',
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                    background: cls.status === 'Completed' ? 'rgba(34,197,94,0.15)' :
                                cls.status === 'In Progress' ? 'rgba(99,102,241,0.15)' : 'rgba(148,163,184,0.15)',
                    color: cls.status === 'Completed' ? 'var(--success-400)' :
                           cls.status === 'In Progress' ? 'var(--primary-400)' : 'var(--text-secondary)',
                  }}>{cls.status}</span>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><HiOutlineClock /> {cls.time}</span>
                  <span>{cls.room}</span>
                  <span>{cls.students} students</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div variants={itemVariants}>
          <div className="section-header">
            <h3 className="section-title">Quick Actions</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {[
              { icon: HiOutlineClipboardCheck, label: 'Take Attendance', desc: 'Mark today\'s attendance', color: 'var(--primary-400)', path: '/attendance' },
              { icon: HiOutlineDocumentReport, label: 'Create Assignment', desc: 'Set up a new assignment', color: 'var(--success-400)', path: '/assignments' },
              { icon: HiOutlineChartBar, label: 'Enter Grades', desc: 'Update student grades', color: 'var(--warning-400)', path: '/grades' },
              { icon: HiOutlineUsers, label: 'View Reports', desc: 'Class performance overview', color: 'var(--info-400)', path: '/reports' },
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

export default TeacherDashboard;
