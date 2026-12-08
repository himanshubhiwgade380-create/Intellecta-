 // Register Page — Phase 2: 4 Roles + Number Assignment
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineMail,
  HiOutlineLockClosed,
  HiOutlineEye,
  HiOutlineEyeOff,
  HiOutlineUser,
  HiOutlineAcademicCap,
  HiOutlineOfficeBuilding,
  HiOutlineCheckCircle,
  HiOutlineClipboardCopy,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { ROLES, ROLE_CONFIG, ROUTES } from '../../utils/constants';
import { isValidEmail, validatePassword } from '../../utils/helpers';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: ROLES.STUDENT,
    department: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [assignedNumber, setAssignedNumber] = useState('');

  const { register } = useAuth();
  const navigate = useNavigate();

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.displayName.trim()) {
      newErrors.displayName = 'Full name is required';
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    const passwordCheck = validatePassword(formData.password);
    if (!passwordCheck.valid) {
      newErrors.password = passwordCheck.message;
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setIsLoading(true);
    try {
      const { identifierNumber } = await register(
        formData.email,
        formData.password,
        formData.displayName.trim(),
        formData.role,
        formData.department.trim()
      );

      setAssignedNumber(identifierNumber);
      setRegistrationComplete(true);
      toast.success('Account created successfully!');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const copyNumber = () => {
    navigator.clipboard.writeText(assignedNumber);
    toast.success('Number copied to clipboard!');
  };

  const goToDashboard = () => {
    const dashboardPath = ROLE_CONFIG[formData.role]?.dashboardPath || ROUTES.HOME;
    navigate(dashboardPath, { replace: true });
  };

  // Determine if the selected role needs a department
  const showDepartment = formData.role !== ROLES.STUDENT;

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

            <AnimatePresence mode="wait">
              {registrationComplete ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                >
                  <div style={{
                    fontSize: '3rem',
                    color: 'var(--success-400)',
                    display: 'flex',
                    justifyContent: 'center',
                    marginBottom: 'var(--space-4)',
                  }}>
                    <HiOutlineCheckCircle />
                  </div>
                  <h2 className="auth-title">Account Created!</h2>
                  <p className="auth-subtitle">Save your ID number — you&apos;ll use it to sign in</p>
                </motion.div>
              ) : (
                <motion.div key="form-header">
                  <h2 className="auth-title">Create your account</h2>
                  <p className="auth-subtitle">Join Intellecta to get started</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            {registrationComplete ? (
              /* ===== Success State: Show Assigned Number ===== */
              <motion.div
                key="success-content"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
              >
                {/* Assigned Number Display */}
                <div style={{
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '2px dashed var(--primary-500)',
                  borderRadius: 'var(--radius-xl)',
                  padding: 'var(--space-6)',
                  textAlign: 'center',
                  marginBottom: 'var(--space-6)',
                }}>
                  <div style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--text-tertiary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    marginBottom: 'var(--space-2)',
                  }}>
                    Your {assignedNumber.startsWith('STU') ? 'Student' : 'Worker'} Number
                  </div>
                  <div style={{
                    fontSize: 'var(--font-size-3xl)',
                    fontWeight: 'var(--font-weight-extrabold)',
                    fontFamily: 'monospace',
                    letterSpacing: '0.1em',
                    marginBottom: 'var(--space-3)',
                  }} className="gradient-text">
                    {assignedNumber}
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={copyNumber}
                    style={{ gap: 'var(--space-2)' }}
                  >
                    <HiOutlineClipboardCopy /> Copy Number
                  </button>
                </div>

                {/* Role Info */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  marginBottom: 'var(--space-6)',
                }}>
                  <span className={`role-badge ${ROLE_CONFIG[formData.role]?.badgeClass}`}>
                    <span className="role-badge-dot" />
                    {ROLE_CONFIG[formData.role]?.label}
                  </span>
                </div>

                <div style={{
                  background: 'rgba(245, 158, 11, 0.1)',
                  border: '1px solid rgba(245, 158, 11, 0.2)',
                  borderRadius: 'var(--radius-lg)',
                  padding: 'var(--space-4)',
                  marginBottom: 'var(--space-6)',
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--warning-400)',
                  textAlign: 'center',
                }}>
                  ⚠️ Write down your ID number! You&apos;ll need it to log in.
                </div>

                <button
                  className="btn btn-primary btn-lg"
                  onClick={goToDashboard}
                  style={{ width: '100%' }}
                  id="goto-dashboard-btn"
                >
                  Go to Dashboard →
                </button>
              </motion.div>
            ) : (
              /* ===== Registration Form ===== */
              <motion.form
                key="form-content"
                className="auth-form"
                onSubmit={handleSubmit}
                id="register-form"
              >
                {/* Full Name */}
                <div className="input-group">
                  <label className="input-label" htmlFor="register-name">Full Name</label>
                  <div className="input-with-icon">
                    <HiOutlineUser className="input-icon" />
                    <input
                      id="register-name"
                      type="text"
                      className={`input-field ${errors.displayName ? 'input-error' : ''}`}
                      placeholder="John Doe"
                      value={formData.displayName}
                      onChange={(e) => updateField('displayName', e.target.value)}
                      autoComplete="name"
                    />
                  </div>
                  {errors.displayName && <span className="input-error-text">{errors.displayName}</span>}
                </div>

                {/* Email */}
                <div className="input-group">
                  <label className="input-label" htmlFor="register-email">Email Address</label>
                  <div className="input-with-icon">
                    <HiOutlineMail className="input-icon" />
                    <input
                      id="register-email"
                      type="email"
                      className={`input-field ${errors.email ? 'input-error' : ''}`}
                      placeholder="you@example.com"
                      value={formData.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      autoComplete="email"
                    />
                  </div>
                  <span className="input-helper">Used for password recovery only — you&apos;ll sign in with your assigned number</span>
                  {errors.email && <span className="input-error-text">{errors.email}</span>}
                </div>

                {/* Role Selection */}
                <div className="input-group">
                  <label className="input-label" htmlFor="register-role">I am a...</label>
                  <div className="input-with-icon">
                    <HiOutlineAcademicCap className="input-icon" />
                    <select
                      id="register-role"
                      className="select-field"
                      value={formData.role}
                      onChange={(e) => updateField('role', e.target.value)}
                      style={{ paddingLeft: 'var(--space-12)' }}
                    >
                      <option value={ROLES.STUDENT}>Student</option>
                      <option value={ROLES.TEACHER}>Teacher</option>
                      <option value={ROLES.COLLEGE_ADMIN}>College Administrator</option>
                      <option value={ROLES.SYSTEM_ADMIN}>System Administrator</option>
                    </select>
                  </div>
                </div>

                {/* Department (shown for non-student roles) */}
                <AnimatePresence>
                  {showDepartment && (
                    <motion.div
                      className="input-group"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <label className="input-label" htmlFor="register-department">Department</label>
                      <div className="input-with-icon">
                        <HiOutlineOfficeBuilding className="input-icon" />
                        <input
                          id="register-department"
                          type="text"
                          className="input-field"
                          placeholder="e.g. Computer Science"
                          value={formData.department}
                          onChange={(e) => updateField('department', e.target.value)}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Password */}
                <div className="input-group">
                  <label className="input-label" htmlFor="register-password">Password</label>
                  <div className="input-with-icon" style={{ position: 'relative' }}>
                    <HiOutlineLockClosed className="input-icon" />
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      className={`input-field ${errors.password ? 'input-error' : ''}`}
                      placeholder="Min. 8 characters"
                      value={formData.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                    >
                      {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                    </button>
                  </div>
                  {errors.password && <span className="input-error-text">{errors.password}</span>}
                </div>

                {/* Confirm Password */}
                <div className="input-group">
                  <label className="input-label" htmlFor="register-confirm-password">Confirm Password</label>
                  <div className="input-with-icon">
                    <HiOutlineLockClosed className="input-icon" />
                    <input
                      id="register-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      className={`input-field ${errors.confirmPassword ? 'input-error' : ''}`}
                      placeholder="Re-enter your password"
                      value={formData.confirmPassword}
                      onChange={(e) => updateField('confirmPassword', e.target.value)}
                      autoComplete="new-password"
                    />
                  </div>
                  {errors.confirmPassword && <span className="input-error-text">{errors.confirmPassword}</span>}
                </div>

                {/* Number assignment info */}
                <div style={{
                  background: 'rgba(99, 102, 241, 0.08)',
                  border: '1px solid rgba(99, 102, 241, 0.15)',
                  borderRadius: 'var(--radius-lg)',
                  padding: 'var(--space-3) var(--space-4)',
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--text-secondary)',
                }}>
                  💡 A unique {formData.role === ROLES.STUDENT ? 'Student Number (STU-XXXXXX)' : 'Worker Number (WRK-XXXXXX)'} will be automatically assigned to you upon registration.
                </div>

                {/* Submit */}
                <div className="auth-actions">
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    disabled={isLoading}
                    id="register-submit-btn"
                  >
                    {isLoading ? (
                      <>
                        <div className="spinner spinner-sm" />
                        Creating account...
                      </>
                    ) : (
                      'Create Account'
                    )}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Login link */}
          {!registrationComplete && (
            <div style={{ marginTop: 'var(--space-6)' }}>
              <div className="auth-link-row">
                <span>Already have an account?</span>
                <Link to={ROUTES.LOGIN}>Sign in</Link>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default RegisterPage;
