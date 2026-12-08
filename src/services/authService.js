// Authentication Service — Phase 2
// Handles Firebase Auth operations with number-based login
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { ROLE_IDENTIFIER_TYPE, VALID_ROLES } from '../utils/constants';
import {
  createUserDocument,
  createIdentifierMapping,
  lookupIdentifier,
  generateIdentifierForRole,
  updateLastLogin,
} from './userService';

/**
 * Register a new user with email/password, auto-generate identifier number,
 * and create all required Firestore documents.
 *
 * @param {string} email
 * @param {string} password
 * @param {string} displayName
 * @param {string} role - 'student' | 'teacher' | 'college_admin' | 'system_admin'
 * @param {string} department - Department name (optional)
 * @returns {Promise<{credential: object, identifierNumber: string}>}
 */
export const registerUser = async (email, password, displayName, role, department = '') => {
  // Validate role
  if (!VALID_ROLES.includes(role)) {
    throw new Error(`Invalid role: ${role}`);
  }

  try {
    // 1. Generate unique identifier number
    const identifierNumber = await generateIdentifierForRole(role);
    const idType = ROLE_IDENTIFIER_TYPE[role];

    // 2. Create Firebase Auth user
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    const user = credential.user;

    // 3. Update display name in Auth profile
    await updateProfile(user, { displayName });

    // 4. Build user document data
    const userData = {
      email: user.email,
      displayName,
      role,
      department,
      profilePicture: '',
      isActive: true,
      lastLoginAt: null,
    };

    // Add the appropriate identifier field
    if (idType === 'student_number') {
      userData.studentNumber = identifierNumber;
    } else {
      userData.workerNumber = identifierNumber;
    }

    // 5. Create Firestore user document
    await createUserDocument(user.uid, userData);

    // 6. Create identifier mapping for number-based login
    await createIdentifierMapping(
      identifierNumber,
      user.uid,
      user.email,
      role,
      idType
    );

    return { credential, identifierNumber, userData: { uid: user.uid, ...userData } };
  } catch (error) {
    throw handleAuthError(error);
  }
};

/**
 * Sign in a user using their student number or worker number + password.
 * Flow: Lookup number → resolve email → signInWithEmailAndPassword
 *
 * @param {string} identifierNumber - e.g. "STU-123456" or "WRK-123456"
 * @param {string} password
 * @returns {Promise<{credential: object, identifierData: object}>}
 */
export const loginWithNumber = async (identifierNumber, password) => {
  try {
    // 1. Normalize the identifier (uppercase, trim)
    const normalizedId = identifierNumber.trim().toUpperCase();

    // 2. Validate format
    if (!isValidIdentifierFormat(normalizedId)) {
      throw new Error('Invalid ID format. Use STU-XXXXXX or WRK-XXXXXX.');
    }

    // 3. Look up the identifier in Firestore
    const identifierData = await lookupIdentifier(normalizedId);

    if (!identifierData) {
      throw new Error('No account found with this ID number. Please check and try again.');
    }

    // 4. Sign in with the resolved email
    const credential = await signInWithEmailAndPassword(auth, identifierData.email, password);

    // 5. Update last login timestamp
    await updateLastLogin(credential.user.uid);

    return { credential, identifierData };
  } catch (error) {
    // Re-throw our custom errors as-is, wrap Firebase errors
    if (error.code) {
      throw handleAuthError(error);
    }
    throw error;
  }
};

/**
 * Sign in with email directly (fallback / admin use)
 * @param {string} email
 * @param {string} password
 * @returns {Promise<object>} Firebase user credential
 */
export const loginWithEmail = async (email, password) => {
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    await updateLastLogin(credential.user.uid);
    return credential;
  } catch (error) {
    throw handleAuthError(error);
  }
};

/**
 * Sign out the current user
 * @returns {Promise<void>}
 */
export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw handleAuthError(error);
  }
};

/**
 * Send a password reset email
 * @param {string} email
 * @returns {Promise<void>}
 */
export const resetPassword = async (email) => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    throw handleAuthError(error);
  }
};

/**
 * Resolve an identifier number to the associated email for password reset
 * @param {string} identifierNumber
 * @returns {Promise<string>} email address
 */
export const resolveIdentifierForReset = async (identifierNumber) => {
  const normalizedId = identifierNumber.trim().toUpperCase();
  const identifierData = await lookupIdentifier(normalizedId);

  if (!identifierData) {
    throw new Error('No account found with this ID number.');
  }

  return identifierData.email;
};

/**
 * Validate identifier number format (STU-XXXXXX or WRK-XXXXXX)
 * @param {string} identifier
 * @returns {boolean}
 */
export const isValidIdentifierFormat = (identifier) => {
  return /^(STU|WRK)-\d{6}$/.test(identifier);
};

/**
 * Get the role label from an identifier prefix
 * @param {string} identifier
 * @returns {string} 'Student' or 'Staff'
 */
export const getIdentifierTypeLabel = (identifier) => {
  if (identifier.startsWith('STU')) return 'Student';
  if (identifier.startsWith('WRK')) return 'Staff';
  return 'Unknown';
};

/**
 * Map Firebase auth error codes to user-friendly messages
 * @param {object} error - Firebase error
 * @returns {Error} with user-friendly message
 */
const handleAuthError = (error) => {
  const errorMessages = {
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/operation-not-allowed': 'This operation is not allowed. Contact support.',
    'auth/configuration-not-found': 'Firebase Authentication is not configured for this project. In Firebase Console, open Authentication, click Get started, then enable Email/Password under Sign-in providers.',
    'auth/weak-password': 'Password is too weak. Use at least 6 characters.',
    'auth/user-disabled': 'This account has been disabled. Contact your administrator.',
    'auth/user-not-found': 'Invalid credentials. Please check your ID and password.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/invalid-credential': 'Invalid credentials. Please check your ID number and password.',
    'auth/too-many-requests': 'Too many login attempts. Please try again in a few minutes.',
    'auth/network-request-failed': 'Network error. Check your internet connection.',
  };

  const message = errorMessages[error.code] || error.message || 'An unexpected error occurred.';
  return new Error(message);
};
