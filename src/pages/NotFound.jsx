// 404 Not Found Page
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiOutlineHome } from 'react-icons/hi';
import { ROUTES } from '../utils/constants';

const NotFound = () => {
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
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', duration: 0.6, bounce: 0.4 }}
            style={{
              fontSize: '5rem',
              fontWeight: 'var(--font-weight-extrabold)',
              marginBottom: 'var(--space-4)',
              lineHeight: 1,
            }}
            className="gradient-text"
          >
            404
          </motion.div>

          <h2 style={{ fontSize: 'var(--font-size-2xl)', marginBottom: 'var(--space-3)' }}>
            Page not found
          </h2>
          <p style={{
            color: 'var(--text-secondary)',
            fontSize: 'var(--font-size-sm)',
            marginBottom: 'var(--space-8)',
            maxWidth: 320,
            margin: '0 auto var(--space-8)',
          }}>
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>

          <Link to={ROUTES.HOME} className="btn btn-primary" style={{ width: '100%', display: 'inline-flex' }}>
            <HiOutlineHome /> Back to Home
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default NotFound;
