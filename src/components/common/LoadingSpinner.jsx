// Loading Spinner Component
import { motion } from 'framer-motion';

const LoadingSpinner = ({ fullScreen = false, size = 'md', text = '' }) => {
  const sizeClass = size === 'sm' ? 'spinner-sm' : '';

  if (fullScreen) {
    return (
      <div className="spinner-container">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <div className={`spinner ${sizeClass}`} />
          {text && <p className="spinner-text">{text}</p>}
        </motion.div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <div className={`spinner ${sizeClass}`} />
      {text && <span className="spinner-text">{text}</span>}
    </div>
  );
};

export default LoadingSpinner;
