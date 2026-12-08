// Unauthorized Page — Shown when user lacks the required role
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiOutlineShieldExclamation, HiOutlineArrowLeft, HiOutlineHome } from 'react-icons/hi';
import { useAuth } from '../hooks/useAuth';
import { ROLE_CONFIG } from '../utils/constants';

const Unauthorized = () => {
  const { userRole } = useAuth();
  const navigate = useNavigate();
  const dashboardPath = ROLE_CONFIG[userRole]?.dashboardPath || '/';

  return (
    <div className="auth-page">
      <motion.div
        className="auth-container"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{ textAlign: 'center' }}
      >
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', duration: 0.7 }}
            style={{
              fontSize: '4rem',
              color: 'var(--warning-400)',
              marginBottom: 'var(--space-6)',
            }}
          >
            <HiOutlineShieldExclamation />
          </motion.div>

          <h2 style={{ fontSize: 'var(--font-size-2xl)', marginBottom: 'var(--space-3)' }}>
            Access Denied
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-8)', maxWidth: 320, margin: '0 auto var(--space-8)' }}>
            You don&apos;t have permission to view this page. Please contact your administrator if you believe this is an error.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <button
              className="btn btn-primary"
              onClick={() => navigate(dashboardPath)}
              style={{ width: '100%' }}
            >
              <HiOutlineHome /> Go to My Dashboard
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => navigate(-1)}
              style={{ width: '100%' }}
            >
              <HiOutlineArrowLeft /> Go Back
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Unauthorized;
