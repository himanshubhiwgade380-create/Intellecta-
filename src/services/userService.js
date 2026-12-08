// User Service — Phase 2
// Handles Firestore CRUD for user documents and identifier mapping
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../config/firebase';
import { COLLECTIONS, ROLE_IDENTIFIER_TYPE } from '../utils/constants';

/**
 * Create a new user document in Firestore
 * @param {string} uid - Firebase Auth UID
 * @param {object} data - User data (email, displayName, role, identifierNumber, etc.)
 * @returns {Promise<void>}
 */
export const createUserDocument = async (uid, data) => {
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  await setDoc(userRef, {
    uid,
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

/**
 * Get a user document by UID
 * @param {string} uid - Firebase Auth UID
 * @returns {Promise<object|null>} User data or null
 */
export const getUserDocument = async (uid) => {
  const userRef = doc(db, COLLECTIONS.USERS, uid);
  const snapshot = await getDoc(userRef);

  if (snapshot.exists()) {
    return { id: snapshot.id, ...snapshot.data() };
  }
  return null;
};

/**
 * Update a user's profile document
 * @param {string} uid - Firebase Auth UID
 * @param {object} data - Fields to update
 * @returns {Promise<void>}
 */
export const updateUserProfile = async (uid, data) => {
  const userRef = doc(db, COLLECTIONS.USERS, uid);

  // Prevent role and identifier updates through this function for security
  const safeData = { ...data };
  ['role', 'uid', 'createdAt', 'studentNumber', 'workerNumber'].forEach((field) => {
    delete safeData[field];
  });

  await updateDoc(userRef, {
    ...safeData,
    updatedAt: serverTimestamp(),
  });
};

/**
 * Update the lastLoginAt timestamp for a user
 * @param {string} uid
 * @returns {Promise<void>}
 */
export const updateLastLogin = async (uid) => {
  try {
    const userRef = doc(db, COLLECTIONS.USERS, uid);
    await updateDoc(userRef, {
      lastLoginAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-critical — don't throw
    console.error('Error updating last login:', error);
  }
};

/**
 * Create an identifier mapping document (number → user)
 * @param {string} identifierNumber - e.g. "STU-123456" or "WRK-123456"
 * @param {string} uid - Firebase Auth UID
 * @param {string} email - User's email
 * @param {string} role - User's role
 * @param {string} type - 'student_number' | 'worker_number'
 * @returns {Promise<void>}
 */
export const createIdentifierMapping = async (identifierNumber, uid, email, role, type) => {
  const mapRef = doc(db, COLLECTIONS.IDENTIFIER_MAP, identifierNumber);
  await setDoc(mapRef, {
    uid,
    email,
    role,
    type,
    createdAt: serverTimestamp(),
  });
};

/**
 * Look up a user by their identifier number (student/worker number)
 * @param {string} identifierNumber - e.g. "STU-123456"
 * @returns {Promise<object|null>} { uid, email, role, type } or null
 */
export const lookupIdentifier = async (identifierNumber) => {
  const mapRef = doc(db, COLLECTIONS.IDENTIFIER_MAP, identifierNumber.toUpperCase());
  const snapshot = await getDoc(mapRef);

  if (snapshot.exists()) {
    return { id: snapshot.id, ...snapshot.data() };
  }
  return null;
};

/**
 * Generate a unique student number (STU-XXXXXX)
 * Checks Firestore to ensure uniqueness
 * @returns {Promise<string>}
 */
export const generateStudentNumber = async () => {
  return generateUniqueIdentifier('STU');
};

/**
 * Generate a unique worker number (WRK-XXXXXX)
 * Checks Firestore to ensure uniqueness
 * @returns {Promise<string>}
 */
export const generateWorkerNumber = async () => {
  return generateUniqueIdentifier('WRK');
};

/**
 * Generate a unique identifier with given prefix
 * @param {string} prefix - 'STU' or 'WRK'
 * @returns {Promise<string>}
 */
const generateUniqueIdentifier = async (prefix) => {
  let isUnique = false;
  let identifier = '';

  while (!isUnique) {
    // Generate 6-digit random number
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    identifier = `${prefix}-${randomNum}`;

    // Check if it already exists
    const existing = await lookupIdentifier(identifier);
    if (!existing) {
      isUnique = true;
    }
  }

  return identifier;
};

/**
 * Get the appropriate identifier number for a role
 * @param {string} role
 * @returns {Promise<string>} Generated identifier number
 */
export const generateIdentifierForRole = async (role) => {
  const idType = ROLE_IDENTIFIER_TYPE[role];
  if (idType === 'student_number') {
    return generateStudentNumber();
  }
  return generateWorkerNumber();
};

/**
 * Get all users with a specific role
 * @param {string} role - 'student' | 'teacher' | 'college_admin' | 'system_admin'
 * @param {number} limitCount - Max number of results
 * @returns {Promise<Array>} Array of user documents
 */
export const getUsersByRole = async (role, limitCount = 50) => {
  const usersRef = collection(db, COLLECTIONS.USERS);
  const q = query(
    usersRef,
    where('role', '==', role),
    where('isActive', '==', true),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

/**
 * Get total count of users by role
 * @param {string} role
 * @returns {Promise<number>}
 */
export const getUserCountByRole = async (role) => {
  const usersRef = collection(db, COLLECTIONS.USERS);
  const q = query(
    usersRef,
    where('role', '==', role),
    where('isActive', '==', true)
  );
  const snapshot = await getDocs(q);
  return snapshot.size;
};

export const createManagedUser = async (payload) => {
  const createUser = httpsCallable(functions, 'createManagedUser');
  const response = await createUser(payload);
  return response.data;
};

export const deleteManagedUser = async (userId) => {
  const deleteUser = httpsCallable(functions, 'deleteManagedUser');
  const response = await deleteUser({ userId });
  return response.data;
};
