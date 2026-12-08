// Sidebar Navigation Component
import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  HiOutlineHome,
  HiOutlineBookOpen,
  HiOutlineClipboardList,
  HiOutlineChartBar,
  HiOutlineCalendar,
  HiOutlineAcademicCap,
  HiOutlineUsers,
  HiOutlineClipboardCheck,
  HiOutlineDocumentReport,
  HiOutlineCog,
  HiOutlineLogout,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineOfficeBuilding,
  HiOutlineShieldCheck,
  HiOutlineServer,
  HiOutlineX,
  HiOutlineChatAlt2,
  HiOutlineUserGroup,
} from 'react-icons/hi';
import { useAuth } from '../../hooks/useAuth';
import { NAV_ITEMS } from '../../utils/constants';
import { getInitials } from '../../utils/helpers';

// Map icon names to actual icon components
const iconMap = {
  HiOutlineHome,
  HiOutlineBookOpen,
  HiOutlineClipboardList,
  HiOutlineChartBar,
  HiOutlineCalendar,
  HiOutlineAcademicCap,
  HiOutlineUsers,
  HiOutlineClipboardCheck,
  HiOutlineDocumentReport,
  HiOutlineCog,
  HiOutlineOfficeBuilding,
  HiOutlineShieldCheck,
  HiOutlineServer,
  HiOutlineChatAlt2,
  HiOutlineUserGroup,
};

const Sidebar = ({ collapsed, onToggle, mobileOpen, onMobileClose }) => {
  const { userProfile, userRole, logout } = useAuth();
  const navigate = useNavigate();
  const navItems = NAV_ITEMS[userRole] || [];

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onMobileClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onMobileClose]);

  return (
    <>
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {/* Toggle button */}
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <HiOutlineChevronRight /> : <HiOutlineChevronLeft />}
        </button>

        {/* Header / Brand */}
        <div className="sidebar-header">
          <div className="sidebar-logo">I</div>
          <span className="sidebar-brand gradient-text">Intellecta</span>
          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={onMobileClose}
            aria-label="Close navigation menu"
          >
            <HiOutlineX />
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          <span className="sidebar-section-label">Menu</span>
          {navItems.map((item) => {
            const IconComponent = iconMap[item.icon] || HiOutlineHome;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'active' : ''}`
                }
                onClick={onMobileClose}
                title={collapsed ? item.label : undefined}
              >
                <span className="sidebar-link-icon">
                  <IconComponent />
                </span>
                <span className="sidebar-link-text">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer — User info + Logout */}
        <div className="sidebar-footer">
          <div className="sidebar-user" onClick={handleLogout} title="Sign out">
            <div className="avatar avatar-gradient avatar-sm">
              {userProfile?.profilePicture ? (
                <img src={userProfile.profilePicture} alt="Profile" />
              ) : (
                getInitials(userProfile?.displayName)
              )}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">
                {userProfile?.displayName || 'User'}
              </div>
              <div className="sidebar-user-role">{userRole}</div>
            </div>
            <HiOutlineLogout
              style={{
                marginLeft: 'auto',
                color: 'var(--text-tertiary)',
                fontSize: '1.1rem',
                flexShrink: 0,
              }}
            />
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="sidebar-overlay active" onClick={onMobileClose} />
      )}
    </>
  );
};

export default Sidebar;
