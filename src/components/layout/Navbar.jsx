// Top Navbar Component — Interactive Search, Notifications & Account Menu
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineBell,
  HiOutlineMenu,
  HiOutlineSearch,
  HiOutlineX,
  HiOutlineCheck,
  HiOutlineLogout,
  HiOutlineArrowRight,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { NAV_ITEMS, ROLE_CONFIG } from '../../utils/constants';
import { getInitials } from '../../utils/helpers';
import RoleBadge from '../common/RoleBadge';

const INITIAL_NOTIFICATIONS = [
  { id: 1, title: 'Semester schedule updated', time: '10m ago', unread: true, path: '/courses' },
  { id: 2, title: 'New announcement posted in portal', time: '1h ago', unread: true, path: '/reports' },
  { id: 3, title: 'Your account profile is active', time: '1d ago', unread: false, path: null },
];

const Navbar = ({ pageTitle, onMobileMenuToggle }) => {
  const { userProfile, userRole, logout } = useAuth();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activePopover, setActivePopover] = useState(null); // 'notifications' | 'account' | null
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  const rightRef = useRef(null);
  const searchInputRef = useRef(null);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const navItems = NAV_ITEMS[userRole] || [];
  const filteredNavItems = navItems.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (rightRef.current && !rightRef.current.contains(e.target)) {
        setActivePopover(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcuts: Ctrl+K opens search, Esc closes search/popover
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setActivePopover(null);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setActivePopover(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    toast.success('All notifications marked as read');
  };

  const handleNotificationClick = (notif) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
    );
    setActivePopover(null);
    if (notif.path) {
      navigate(notif.path);
    }
  };

  const handleLogout = async () => {
    try {
      setActivePopover(null);
      await logout();
      navigate('/login');
    } catch (error) {
      toast.error('Failed to sign out');
    }
  };

  const userIdNumber = userProfile?.studentNumber || userProfile?.workerNumber;

  return (
    <>
      <header className="navbar">
        <div className="navbar-left">
          <button
            type="button"
            className="navbar-mobile-toggle"
            onClick={onMobileMenuToggle}
            aria-label="Toggle menu"
            id="mobile-menu-toggle"
          >
            <HiOutlineMenu />
          </button>
          <h1 className="navbar-page-title">{pageTitle}</h1>
        </div>

        <div className="navbar-right" ref={rightRef}>
          {/* Quick Search */}
          <button
            type="button"
            className="navbar-notification-btn"
            title="Quick search (Ctrl+K)"
            aria-label="Open quick search"
            id="navbar-search-btn"
            onClick={() => {
              setSearchOpen(true);
              setActivePopover(null);
            }}
          >
            <HiOutlineSearch />
          </button>

          {/* Notifications */}
          <button
            type="button"
            className="navbar-notification-btn"
            title="Notifications"
            aria-label="Notifications"
            id="navbar-notification-btn"
            onClick={() =>
              setActivePopover((prev) => (prev === 'notifications' ? null : 'notifications'))
            }
          >
            <HiOutlineBell />
            {unreadCount > 0 && <span className="navbar-notification-dot" />}
          </button>

          {/* Role badge */}
          <RoleBadge role={userRole} />

          {/* User avatar */}
          <button
            type="button"
            className="avatar avatar-gradient"
            title={userProfile?.displayName || 'Account'}
            aria-label="Open account menu"
            onClick={() =>
              setActivePopover((prev) => (prev === 'account' ? null : 'account'))
            }
          >
            {userProfile?.profilePicture ? (
              <img src={userProfile.profilePicture} alt="Profile" />
            ) : (
              getInitials(userProfile?.displayName)
            )}
          </button>

          {/* Notifications Popover */}
          {activePopover === 'notifications' && (
            <div className="popover-menu" role="dialog" aria-label="Notifications">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-2) var(--space-2) var(--space-3)', borderBottom: '1px solid var(--border-color-subtle)' }}>
                <span style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)' }}>
                  Notifications {unreadCount > 0 && `(${unreadCount})`}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={markAllRead}
                    style={{ padding: '4px 8px' }}
                  >
                    <HiOutlineCheck /> Mark read
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', marginTop: 'var(--space-2)' }}>
                {notifications.map((notif) => (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleNotificationClick(notif)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 'var(--space-2)',
                      padding: 'var(--space-2) var(--space-3)',
                      borderRadius: 'var(--radius-lg)',
                      textAlign: 'left',
                      width: '100%',
                      background: notif.unread ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: notif.unread ? 'var(--primary-400)' : 'transparent',
                        marginTop: 6,
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 'var(--font-size-xs)', fontWeight: notif.unread ? 'var(--font-weight-semibold)' : 'var(--font-weight-normal)' }}>
                        {notif.title}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 2 }}>
                        {notif.time}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Account Menu Popover */}
          {activePopover === 'account' && (
            <div className="popover-menu" role="dialog" aria-label="Account menu">
              <div style={{ padding: 'var(--space-2) var(--space-3) var(--space-3)', borderBottom: '1px solid var(--border-color-subtle)' }}>
                <div style={{ fontWeight: 'var(--font-weight-semibold)', fontSize: 'var(--font-size-sm)' }}>
                  {userProfile?.displayName || 'User'}
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)', marginTop: 2 }}>
                  {userProfile?.email}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-2)', flexWrap: 'wrap' }}>
                  <RoleBadge role={userRole} />
                  {userIdNumber && (
                    <span style={{ fontSize: 'var(--font-size-xs)', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
                      {userIdNumber}
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', marginTop: 'var(--space-2)' }}>
                <button
                  type="button"
                  className="sidebar-link"
                  onClick={() => {
                    setActivePopover(null);
                    navigate(ROLE_CONFIG[userRole]?.dashboardPath || '/');
                  }}
                >
                  <span>Go to Dashboard</span>
                </button>
                <button
                  type="button"
                  className="sidebar-link"
                  onClick={handleLogout}
                  style={{ color: 'var(--danger-400)' }}
                >
                  <HiOutlineLogout />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Quick Search Modal */}
      {searchOpen && (
        <div className="modal-backdrop" onClick={() => setSearchOpen(false)}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Quick navigation search"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
              <HiOutlineSearch style={{ color: 'var(--primary-400)', fontSize: 'var(--font-size-xl)', flexShrink: 0 }} />
              <input
                ref={searchInputRef}
                type="text"
                className="input-field"
                placeholder="Search pages (e.g. Courses, Grades, Attendance)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <HiOutlineX />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
              {filteredNavItems.length > 0 ? (
                filteredNavItems.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    className="sidebar-link"
                    style={{ justifyContent: 'space-between', width: '100%' }}
                    onClick={() => {
                      navigate(item.path);
                      setSearchOpen(false);
                    }}
                  >
                    <span>{item.label}</span>
                    <HiOutlineArrowRight style={{ color: 'var(--text-tertiary)' }} />
                  </button>
                ))
              ) : (
                <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 'var(--font-size-sm)' }}>
                  No matching pages found
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
