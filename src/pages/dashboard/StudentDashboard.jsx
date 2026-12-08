// Student Dashboard
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineBookOpen,
  HiOutlineClipboardList,
  HiOutlineChartBar,
  HiOutlineCalendar,
  HiOutlineClock,
  HiOutlineAcademicCap,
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

const StudentDashboard = () => {
  const { userProfile } = useAuth();
  const navigate = useNavigate();
  const greeting = getGreeting();
  const firstName = userProfile?.displayName?.split(' ')[0] || 'Student';

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Welcome */}
      <motion.div className="dashboard-welcome" variants={itemVariants}>
        <h1>{greeting}, <span className="gradient-text">{firstName}</span> 👋</h1>
        <p>Here&apos;s what&apos;s happening with your studies today.</p>
      </motion.div>

      {/* Stats */}
      <motion.div className="dashboard-stats" variants={itemVariants}>
        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/subjects')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/subjects')}>
          <div className="stat-icon stat-icon--primary">
            <HiOutlineBookOpen />
          </div>
          <div className="stat-content">
            <div className="stat-value">6</div>
            <div className="stat-label">Enrolled Courses</div>
            <div className="stat-change stat-change--up">↑ 2 this semester</div>
          </div>
        </div>

        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/assignments')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/assignments')}>
          <div className="stat-icon stat-icon--warning">
            <HiOutlineClipboardList />
          </div>
          <div className="stat-content">
            <div className="stat-value">4</div>
            <div className="stat-label">Pending Assignments</div>
            <div className="stat-change stat-change--down">2 due this week</div>
          </div>
        </div>

        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/grades')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/grades')}>
          <div className="stat-icon stat-icon--success">
            <HiOutlineChartBar />
          </div>
          <div className="stat-content">
            <div className="stat-value">3.8</div>
            <div className="stat-label">Current GPA</div>
            <div className="stat-change stat-change--up">↑ 0.2 from last term</div>
          </div>
        </div>

        <div className="glass-card stat-card interactive-card" onClick={() => navigate('/timetable')} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/timetable')}>
          <div className="stat-icon stat-icon--info">
            <HiOutlineCalendar />
          </div>
          <div className="stat-content">
            <div className="stat-value">92%</div>
            <div className="stat-label">Attendance Rate</div>
            <div className="stat-change stat-change--up">Above average</div>
          </div>
        </div>
      </motion.div>

      {/* Content Grid */}
      <div className="dashboard-grid">
        {/* Upcoming Classes */}
        <motion.div variants={itemVariants}>
          <div className="section-header">
            <h3 className="section-title">Today&apos;s Schedule</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/timetable')}>
              View Full Schedule
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {[
              { time: '09:00 AM', subject: 'Mathematics', room: 'Room 301', color: 'var(--primary-400)' },
              { time: '11:00 AM', subject: 'Physics', room: 'Lab 2B', color: 'var(--success-400)' },
              { time: '02:00 PM', subject: 'Computer Science', room: 'Room 405', color: 'var(--warning-400)' },
              { time: '04:00 PM', subject: 'English Literature', room: 'Room 201', color: 'var(--info-400)' },
            ].map((cls, i) => (
              <div key={i} className="glass-card" style={{ padding: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
                <div style={{
                  width: 4,
                  height: 40,
                  borderRadius: 2,
                  background: cls.color,
                  flexShrink: 0,
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)' }}>{cls.subject}</div>
                  <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>{cls.room}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--text-secondary)', fontSize: 'var(--font-size-xs)' }}>
                  <HiOutlineClock />
                  {cls.time}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div variants={itemVariants}>
          <div className="section-header">
            <h3 className="section-title">Recent Activity</h3>
          </div>

          <div className="glass-card" style={{ padding: 'var(--space-5)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
              {[
                { icon: HiOutlineChartBar, text: 'Received grade A in Physics Quiz', time: '2h ago', color: 'var(--success-400)' },
                { icon: HiOutlineClipboardList, text: 'Submitted Math Assignment #5', time: '5h ago', color: 'var(--primary-400)' },
                { icon: HiOutlineAcademicCap, text: 'Enrolled in Advanced Chemistry', time: '1 day ago', color: 'var(--warning-400)' },
                { icon: HiOutlineBookOpen, text: 'Completed Chapter 8 reading', time: '2 days ago', color: 'var(--info-400)' },
              ].map((activity, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
                  <div style={{
                    width: 32,
                    height: 32,
                    borderRadius: 'var(--radius-lg)',
                    background: `${activity.color}15`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: activity.color,
                    flexShrink: 0,
                    fontSize: 'var(--font-size-base)',
                  }}>
                    <activity.icon />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 'var(--font-size-sm)', lineHeight: 'var(--line-height-normal)' }}>{activity.text}</div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginTop: 2 }}>{activity.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default StudentDashboard;
