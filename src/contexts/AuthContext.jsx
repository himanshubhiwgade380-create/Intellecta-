// Authentication Context — Phase 2
// Provides auth state and methods with number-based login support
import { createContext, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { getUserDocument } from '../services/userService';
import {
  loginWithNumber,
  loginWithEmail,
  registerUser,
  logoutUser,
  resetPassword,
  resolveIdentifierForReset,
} from '../services/authService';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        try {
          // Fetch user profile + role from Firestore
          const profile = await getUserDocument(user.uid);
          if (profile) {
            setUserProfile(profile);
            setUserRole(profile.role);
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
        }
      } else {
        setCurrentUser(null);
        setUserProfile(null);
        setUserRole(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  /**
   * Login with student/worker number + password
   * @param {string} identifierNumber - e.g. "STU-123456"
   * @param {string} password
   */
  const loginByNumber = async (identifierNumber, password) => {
    const { credential, identifierData } = await loginWithNumber(identifierNumber, password);
    const profile = await getUserDocument(credential.user.uid);
    if (profile) {
      setUserProfile(profile);
      setUserRole(profile.role);
    } else if (identifierData?.role) {
      setUserRole(identifierData.role);
    }
    return { credential, identifierData };
  };

  /**
   * Login with email + password (fallback)
   * @param {string} email
   * @param {string} password
   */
  const loginByEmail = async (email, password) => {
    const credential = await loginWithEmail(email, password);
    const profile = await getUserDocument(credential.user.uid);
    if (profile) {
      setUserProfile(profile);
      setUserRole(profile.role);
    }
    return credential;
  };

  /**
   * Register a new user
   * @param {string} email
   * @param {string} password
   * @param {string} displayName
   * @param {string} role
   * @param {string} department
   * @returns {Promise<{credential, identifierNumber}>}
   */
  const register = async (email, password, displayName, role, department = '') => {
    const result = await registerUser(email, password, displayName, role, department);
    if (result?.userData) {
      setUserProfile(result.userData);
      setUserRole(result.userData.role);
    }
    return result;
  };

  /**
   * Logout
   */
  const logout = async () => {
    await logoutUser();
    // State will be cleared by onAuthStateChanged listener
  };

  /**
   * Forgot password — accepts either identifier number or email
   * @param {string} input - email or identifier number
   */
  const forgotPassword = async (input) => {
    let email = input;

    // If input looks like an identifier number, resolve it to email
    if (/^(STU|WRK)-/i.test(input)) {
      email = await resolveIdentifierForReset(input);
    }

    await resetPassword(email);
  };

  /**
   * Refresh user profile from Firestore
   */
  const refreshProfile = async () => {
    if (currentUser) {
      const profile = await getUserDocument(currentUser.uid);
      if (profile) {
        setUserProfile(profile);
        setUserRole(profile.role);
      }
    }
  };

  /**
   * Verify that the current user's role matches expected claims
   * Uses the ID token for server-verified role checking
   * @returns {Promise<{role: string, verified: boolean}>}
   */
  const verifyRole = async () => {
    if (!currentUser) {
      return { role: null, verified: false };
    }

    try {
      // Force token refresh to get latest custom claims
      const idTokenResult = await currentUser.getIdTokenResult(true);
      const claimsRole = idTokenResult.claims.role;

      if (claimsRole && claimsRole === userRole) {
        return { role: claimsRole, verified: true };
      }

      // If claims differ from Firestore, update local state to match claims
      // (claims are the source of truth set by Cloud Functions)
      if (claimsRole) {
        setUserRole(claimsRole);
        return { role: claimsRole, verified: true };
      }

      return { role: userRole, verified: false };
    } catch (error) {
      console.error('Error verifying role:', error);
      return { role: userRole, verified: false };
    }
  };

  const value = {
    currentUser,
    userProfile,
    userRole,
    loading,
    loginByNumber,
    loginByEmail,
    register,
    logout,
    forgotPassword,
    refreshProfile,
    verifyRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
