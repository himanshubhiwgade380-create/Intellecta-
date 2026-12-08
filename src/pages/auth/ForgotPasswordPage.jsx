// Forgot Password Page — Phase 2: Accepts identifier number or email
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiOutlineIdentification, HiOutlineArrowLeft, HiOutlineCheckCircle } from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';

const ForgotPasswordPage = () => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const { forgotPassword } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!input.trim()) {
      toast.error('Please enter your ID number or email');
      return;
    }

    setIsLoading(true);
    try {
      await forgotPassword(input.trim());
      setEmailSent(true);
      toast.success('Password reset email sent!');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <motion.div
        className="auth-container"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="auth-card">
          {/* Header */}
          <div className="auth-header">
            <div className="auth-logo">
              <div className="auth-logo-icon">I</div>
              <span className="auth-logo-text gradient-text">Intellecta</span>
            </div>

            {emailSent ? (
              <>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', duration: 0.5 }}
                  style={{
                    fontSize: '3rem',
                    color: 'var(--success-400)',
                    marginBottom: 'var(--space-4)',
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  <HiOutlineCheckCircle />
                </motion.div>
                <h2 className="auth-title">Check your email</h2>
                <p className="auth-subtitle">
                  We&apos;ve sent a password reset link to the email associated with your account.
                </p>
              </>
            ) : (
              <>
                <h2 className="auth-title">Reset your password</h2>
                <p className="auth-subtitle">
                  Enter your Student/Worker number or email to receive a reset link
                </p>
              </>
            )}
          </div>

          {!emailSent ? (
            <form className="auth-form" onSubmit={handleSubmit} id="forgot-password-form">
              <div className="input-group">
                <label className="input-label" htmlFor="forgot-input">
                  ID Number or Email
                </label>
                <div className="input-with-icon">
                  <HiOutlineIdentification className="input-icon" />
                  <input
                    id="forgot-input"
                    type="text"
                    className="input-field"
                    placeholder="STU-123456 or you@email.com"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
                <span className="input-helper">
                  Enter your student/worker number (e.g. STU-123456) or your registered email
                </span>
              </div>

              <div className="auth-actions">
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={isLoading}
                  id="forgot-submit-btn"
                >
                  {isLoading ? (
                    <>
                      <div className="spinner spinner-sm" />
                      Sending...
                    </>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="auth-actions" style={{ marginTop: 'var(--space-4)' }}>
              <button
                className="btn btn-secondary btn-lg"
                onClick={() => { setEmailSent(false); setInput(''); }}
                style={{ width: '100%' }}
              >
                Try a different ID or email
              </button>
            </div>
          )}

          <div style={{ marginTop: 'var(--space-6)' }}>
            <div className="auth-link-row">
              <HiOutlineArrowLeft />
              <Link to={ROUTES.LOGIN}>Back to sign in</Link>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPasswordPage;
