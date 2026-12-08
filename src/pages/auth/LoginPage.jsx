// Login Page — Phase 2: Number-Based Login
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HiOutlineIdentification,
  HiOutlineLockClosed,
  HiOutlineEye,
  HiOutlineEyeOff,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_CONFIG, ROUTES } from '../../utils/constants';

const LoginPage = () => {
  const [identifierNumber, setIdentifierNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { loginByNumber, loginByEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect destination after login
  const from = location.state?.from?.pathname || null;

  // Auto-format identifier when typing STU/WRK ID; leave emails untouched
  const handleIdentifierChange = (e) => {
    const raw = e.target.value;
    const looksLikeId = /^(s(t(u(-?\d{0,6})?)?)?|w(r(k(-?\d{0,6})?)?)?)$/i.test(raw) || /^[a-z]{3}\d{1,6}$/i.test(raw);

    if (looksLikeId) {
      let value = raw.toUpperCase();
      if (value.length >= 4 && !value.includes('-') && /^(STU|WRK)\d+$/.test(value)) {
        value = value.slice(0, 3) + '-' + value.slice(3, 9);
      }
      setIdentifierNumber(value);
      return;
    }

    setIdentifierNumber(raw);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedInput = identifierNumber.trim();
    if (!trimmedInput || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    const isEmailInput = trimmedInput.includes('@');

    // Validate ID format unless user entered an email address
    if (!isEmailInput && !/^(STU|WRK)-\d{6}$/.test(trimmedInput)) {
      toast.error('Invalid ID format. Use STU-XXXXXX, WRK-XXXXXX, or your email');
      return;
    }

    setIsLoading(true);
    try {
      if (isEmailInput) {
        await loginByEmail(trimmedInput, password);
        toast.success('Welcome back!');
      } else {
        const { identifierData } = await loginByNumber(trimmedInput, password);
        const roleLabel = ROLE_CONFIG[identifierData.role]?.label || 'User';
        toast.success(`Welcome back! Signed in as ${roleLabel}`);
      }

      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(ROUTES.HOME, { replace: true });
      }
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
          {/* Logo */}
          <div className="auth-header">
            <div className="auth-logo">
              <div className="auth-logo-icon">I</div>
              <span className="auth-logo-text gradient-text">Intellecta</span>
            </div>
            <h2 className="auth-title">Welcome back</h2>
            <p className="auth-subtitle">Sign in with your student or worker number</p>
          </div>

          {/* Form */}
          <form className="auth-form" onSubmit={handleSubmit} id="login-form">
            {/* Identifier Number or Email */}
            <div className="input-group">
              <label className="input-label" htmlFor="login-identifier">
                Student / Worker Number or Email
              </label>
              <div className="input-with-icon">
                <HiOutlineIdentification className="input-icon" />
                <input
                  id="login-identifier"
                  type="text"
                  className="input-field"
                  placeholder="STU-123456, WRK-123456, or email"
                  value={identifierNumber}
                  onChange={handleIdentifierChange}
                  autoComplete="username"
                  maxLength={100}
                  required
                />
              </div>
              <span className="input-helper">
                Use STU-XXXXXX, WRK-XXXXXX, or your registered email
              </span>
            </div>

            {/* Password */}
            <div className="input-group">
              <label className="input-label" htmlFor="login-password">Password</label>
              <div className="input-with-icon" style={{ position: 'relative' }}>
                <HiOutlineLockClosed className="input-icon" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input-field"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                </button>
              </div>
              <div className="auth-forgot-link">
                <Link to={ROUTES.FORGOT_PASSWORD}>Forgot password?</Link>
              </div>
            </div>

            {/* Submit */}
            <div className="auth-actions">
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={isLoading}
                id="login-submit-btn"
              >
                {isLoading ? (
                  <>
                    <div className="spinner spinner-sm" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </div>
          </form>

          {/* Register link */}
          <div style={{ marginTop: 'var(--space-6)' }}>
            <div className="auth-link-row">
              <span>Don&apos;t have an account?</span>
              <Link to={ROUTES.REGISTER}>Create one</Link>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;
