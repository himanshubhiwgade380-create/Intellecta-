// Cloud Functions for Intellecta Student Management — Phase 2
// 4-role system with number-based login support
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

// Initialize Firebase Admin
initializeApp();

const db = getFirestore();
const auth = getAuth();

// Valid roles
const VALID_ROLES = ['student', 'teacher', 'college_admin', 'system_admin'];

// Admin roles that can modify other users
const ADMIN_ROLES = ['college_admin', 'system_admin'];

/**
 * Trigger: On new user document created in Firestore
 * - Sets custom claims for role-based access
 * - Generates identifier number if not already set
 * - Creates identifier_map entry
 */
exports.onUserCreated = onDocumentCreated('users/{userId}', async (event) => {
  const snapshot = event.data;
  if (!snapshot) return;

  const userData = snapshot.data();
  const userId = event.params.userId;

  try {
    const role = userData.role || 'student';

    // 1. Set custom claims for role-based access in security rules
    await auth.setCustomUserClaims(userId, { role });

    console.log(`Set custom claims for user ${userId}: role=${role}`);

    // 2. Ensure required fields exist
    const updates = {};
    if (!userData.isActive) updates.isActive = true;
    if (!userData.createdAt) updates.createdAt = FieldValue.serverTimestamp();

    // 3. Generate identifier number if not already set
    const idField = role === 'student' ? 'studentNumber' : 'workerNumber';
    if (!userData[idField]) {
      const prefix = role === 'student' ? 'STU' : 'WRK';
      const identifierNumber = await generateUniqueIdentifier(prefix);
      updates[idField] = identifierNumber;

      // Create identifier_map entry
      await db.collection('identifier_map').doc(identifierNumber).set({
        uid: userId,
        email: userData.email,
        role: role,
        type: role === 'student' ? 'student_number' : 'worker_number',
        createdAt: FieldValue.serverTimestamp(),
      });

      console.log(`Generated ${idField}: ${identifierNumber} for user ${userId}`);
    }

    if (Object.keys(updates).length > 0) {
      await snapshot.ref.update(updates);
    }
  } catch (error) {
    console.error('Error in onUserCreated:', error);
  }
});

/**
 * Callable Function: Resolve a login identifier (student/worker number) to email
 * This is called by the frontend before signInWithEmailAndPassword
 *
 * @param {string} data.identifierNumber - e.g. "STU-123456"
 * @returns {{ email: string, role: string, type: string }}
 */
exports.resolveLoginIdentifier = onCall(async (request) => {
  const { identifierNumber } = request.data;

  if (!identifierNumber) {
    throw new HttpsError('invalid-argument', 'Must provide identifierNumber.');
  }

  const normalized = identifierNumber.trim().toUpperCase();

  // Validate format
  if (!/^(STU|WRK)-\d{6}$/.test(normalized)) {
    throw new HttpsError(
      'invalid-argument',
      'Invalid ID format. Use STU-XXXXXX or WRK-XXXXXX.'
    );
  }

  try {
    const mapDoc = await db.collection('identifier_map').doc(normalized).get();

    if (!mapDoc.exists) {
      throw new HttpsError(
        'not-found',
        'No account found with this ID number.'
      );
    }

    const data = mapDoc.data();

    // Check if user is active
    const userDoc = await db.collection('users').doc(data.uid).get();
    if (userDoc.exists && userDoc.data().isActive === false) {
      throw new HttpsError(
        'permission-denied',
        'This account has been deactivated. Contact your administrator.'
      );
    }

    // Return email for authentication (partially masked for security)
    const maskedEmail = maskEmail(data.email);

    return {
      email: data.email,       // Full email for signIn (HTTPS encrypted)
      maskedEmail: maskedEmail, // Masked version for UI display
      role: data.role,
      type: data.type,
    };
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    console.error('Error resolving identifier:', error);
    throw new HttpsError('internal', 'Failed to resolve identifier.');
  }
});

/**
 * Callable Function: Verify the current user's role from custom claims
 * Called after login to confirm role server-side
 *
 * @returns {{ role: string, verified: boolean, claims: object }}
 */
exports.verifyUserRole = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated.');
  }

  try {
    const userId = request.auth.uid;

    // Get custom claims from Auth
    const userRecord = await auth.getUser(userId);
    const claims = userRecord.customClaims || {};

    // Get role from Firestore for comparison
    const userDoc = await db.collection('users').doc(userId).get();
    const firestoreRole = userDoc.exists ? userDoc.data().role : null;

    // Reconcile: if claims don't match Firestore, update claims
    if (firestoreRole && claims.role !== firestoreRole) {
      await auth.setCustomUserClaims(userId, { role: firestoreRole });
      return {
        role: firestoreRole,
        verified: true,
        synced: true,
        message: 'Role claims synced with Firestore.',
      };
    }

    return {
      role: claims.role || firestoreRole,
      verified: !!claims.role,
      synced: false,
    };
  } catch (error) {
    console.error('Error verifying role:', error);
    throw new HttpsError('internal', 'Failed to verify user role.');
  }
});

/**
 * Callable Function: Set user role (Admin only)
 * Allows system_admin to change any user's role.
 * Allows college_admin to change roles within their department (except system_admin).
 *
 * @param {string} data.targetUserId - The UID of the user to update
 * @param {string} data.newRole - The new role
 */
exports.setUserRole = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated.');
  }

  // Get caller's role from claims
  const callerClaims = request.auth.token;
  const callerRole = callerClaims.role;

  if (!ADMIN_ROLES.includes(callerRole)) {
    throw new HttpsError(
      'permission-denied',
      'Only administrators can change user roles.'
    );
  }

  const { targetUserId, newRole } = request.data;

  // Validate inputs
  if (!targetUserId || !newRole) {
    throw new HttpsError(
      'invalid-argument',
      'Must provide targetUserId and newRole.'
    );
  }

  if (!VALID_ROLES.includes(newRole)) {
    throw new HttpsError(
      'invalid-argument',
      `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`
    );
  }

  // college_admin cannot assign system_admin role
  if (callerRole === 'college_admin' && newRole === 'system_admin') {
    throw new HttpsError(
      'permission-denied',
      'College admins cannot assign the System Admin role.'
    );
  }

  // Cannot change your own role
  if (targetUserId === request.auth.uid) {
    throw new HttpsError(
      'invalid-argument',
      'You cannot change your own role.'
    );
  }

  try {
    // Get target user's current data
    const targetDoc = await db.collection('users').doc(targetUserId).get();
    if (!targetDoc.exists) {
      throw new HttpsError('not-found', 'Target user not found.');
    }

    const targetData = targetDoc.data();
    const oldRole = targetData.role;

    // college_admin cannot modify system_admin users
    if (callerRole === 'college_admin' && oldRole === 'system_admin') {
      throw new HttpsError(
        'permission-denied',
        'College admins cannot modify System Admin users.'
      );
    }

    // Update custom claims
    await auth.setCustomUserClaims(targetUserId, { role: newRole });

    // Determine new identifier if role category changed (student↔worker)
    const oldIdType = oldRole === 'student' ? 'student_number' : 'worker_number';
    const newIdType = newRole === 'student' ? 'student_number' : 'worker_number';
    const updateData = {
      role: newRole,
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (oldIdType !== newIdType) {
      // Role category changed — generate new identifier
      const prefix = newRole === 'student' ? 'STU' : 'WRK';
      const newIdentifier = await generateUniqueIdentifier(prefix);

      if (newRole === 'student') {
        updateData.studentNumber = newIdentifier;
      } else {
        updateData.workerNumber = newIdentifier;
      }

      // Create new identifier_map entry
      await db.collection('identifier_map').doc(newIdentifier).set({
        uid: targetUserId,
        email: targetData.email,
        role: newRole,
        type: newIdType,
        createdAt: FieldValue.serverTimestamp(),
      });
    } else {
      // Same category — update existing identifier_map entry's role
      const existingId = targetData.studentNumber || targetData.workerNumber;
      if (existingId) {
        await db.collection('identifier_map').doc(existingId).update({
          role: newRole,
        });
      }
    }

    // Update Firestore document
    await db.collection('users').doc(targetUserId).update(updateData);

    console.log(`${callerRole} ${request.auth.uid} changed role of ${targetUserId}: ${oldRole} → ${newRole}`);

    return { success: true, message: `Role updated from ${oldRole} to ${newRole}` };
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    console.error('Error setting user role:', error);
    throw new HttpsError('internal', 'Failed to update user role.');
  }
});

/**
 * Callable Function: Get system stats (Admin only)
 * Returns counts of users by role.
 */
exports.getSystemStats = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated.');
  }

  const callerClaims = request.auth.token;
  if (!ADMIN_ROLES.includes(callerClaims.role)) {
    throw new HttpsError('permission-denied', 'Only administrators can view system stats.');
  }

  try {
    const usersRef = db.collection('users');

    const [students, teachers, collegeAdmins, systemAdmins] = await Promise.all([
      usersRef.where('role', '==', 'student').where('isActive', '==', true).count().get(),
      usersRef.where('role', '==', 'teacher').where('isActive', '==', true).count().get(),
      usersRef.where('role', '==', 'college_admin').where('isActive', '==', true).count().get(),
      usersRef.where('role', '==', 'system_admin').where('isActive', '==', true).count().get(),
    ]);

    return {
      students: students.data().count,
      teachers: teachers.data().count,
      collegeAdmins: collegeAdmins.data().count,
      systemAdmins: systemAdmins.data().count,
      total:
        students.data().count +
        teachers.data().count +
        collegeAdmins.data().count +
        systemAdmins.data().count,
    };
  } catch (error) {
    console.error('Error getting system stats:', error);
    throw new HttpsError('internal', 'Failed to retrieve system stats.');
  }
});

// === Helper Functions ===

/**
 * Generate a unique identifier (STU-XXXXXX or WRK-XXXXXX)
 * @param {string} prefix - 'STU' or 'WRK'
 * @returns {Promise<string>}
 */
async function generateUniqueIdentifier(prefix) {
  let isUnique = false;
  let identifier = '';
  let attempts = 0;
  const MAX_ATTEMPTS = 10;

  while (!isUnique && attempts < MAX_ATTEMPTS) {
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    identifier = `${prefix}-${randomNum}`;

    const existing = await db.collection('identifier_map').doc(identifier).get();
    if (!existing.exists) {
      isUnique = true;
    }
    attempts++;
  }

  if (!isUnique) {
    throw new Error('Failed to generate unique identifier after maximum attempts.');
  }

  return identifier;
}

/**
 * Mask an email for display (e.g. "j***@example.com")
 * @param {string} email
 * @returns {string}
 */
function maskEmail(email) {
  if (!email) return '';
  const [local, domain] = email.split('@');
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local[0]}${local[1]}***@${domain}`;
}

// === Staff & Subject Management Functions ===

async function assertAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in.');
  }

  const userDoc = await db.collection('users').doc(request.auth.uid).get();

  if (!userDoc.exists) {
    throw new HttpsError('permission-denied', 'User profile not found.');
  }

  const role = userDoc.data().role;

  if (!ADMIN_ROLES.includes(role)) {
    throw new HttpsError('permission-denied', 'Only admins can perform this action.');
  }

  return userDoc.data();
}

async function assertSystemAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in.');
  }

  const userDoc = await db.collection('users').doc(request.auth.uid).get();
  if (!userDoc.exists || userDoc.data().role !== 'system_admin') {
    throw new HttpsError('permission-denied', 'Only system admins can manage user accounts.');
  }

  return userDoc.data();
}

exports.createManagedUser = onCall(async (request) => {
  await assertSystemAdmin(request);

  const data = request.data || {};
  const displayName = String(data.displayName || '').trim();
  const email = String(data.email || '').trim().toLowerCase();
  const password = String(data.password || '');
  const role = String(data.role || '');
  const department = String(data.department || '').trim();

  if (!displayName || !email || !password || !VALID_ROLES.includes(role)) {
    throw new HttpsError('invalid-argument', 'Name, email, password, and a valid role are required.');
  }
  if (password.length < 6) {
    throw new HttpsError('invalid-argument', 'Password must be at least 6 characters.');
  }

  const isStudent = role === 'student';
  const identifierNumber = await generateUniqueIdentifier(isStudent ? 'STU' : 'WRK');
  let newUser;

  try {
    newUser = await auth.createUser({
      email,
      password,
      displayName,
      disabled: false,
    });
  } catch (error) {
    if (error.code === 'auth/email-already-exists') {
      throw new HttpsError('already-exists', 'This email is already registered.');
    }
    console.error('Error creating managed user auth account:', error);
    throw new HttpsError('internal', 'Could not create user account.');
  }

  const userId = newUser.uid;
  const identifierField = isStudent ? 'studentNumber' : 'workerNumber';
  const identifierType = isStudent ? 'student_number' : 'worker_number';
  const userData = {
    uid: userId,
    name: displayName,
    displayName,
    email,
    role,
    department,
    [identifierField]: identifierNumber,
    profilePicture: '',
    isActive: true,
    createdAt: FieldValue.serverTimestamp(),
    createdBy: request.auth.uid,
  };

  try {
    await auth.setCustomUserClaims(userId, { role });

    await db.runTransaction(async (transaction) => {
      const identifierRef = db.collection('identifier_map').doc(identifierNumber);
      const identifierSnapshot = await transaction.get(identifierRef);
      if (identifierSnapshot.exists) {
        throw new HttpsError('already-exists', 'Could not reserve a unique account ID. Please try again.');
      }

      transaction.create(db.collection('users').doc(userId), userData);
      transaction.create(identifierRef, {
        uid: userId,
        email,
        role,
        type: identifierType,
        createdAt: FieldValue.serverTimestamp(),
      });

      if (role === 'teacher') {
        transaction.create(db.collection('staff').doc(userId), {
          ...userData,
          staffId: identifierNumber,
          designation: 'Teacher',
          subjectsTeaching: [],
        });
      }
    });
  } catch (error) {
    try {
      await auth.deleteUser(userId);
    } catch (cleanupError) {
      console.error(`Failed to clean up auth account ${userId}:`, cleanupError);
    }
    if (error instanceof HttpsError) throw error;
    console.error('Error creating managed user profile:', error);
    throw new HttpsError('internal', 'Could not finish creating the user account.');
  }

  return {
    success: true,
    uid: userId,
    identifierNumber,
    message: `User created successfully. Login ID: ${identifierNumber}`,
  };
});

exports.deleteManagedUser = onCall(async (request) => {
  await assertSystemAdmin(request);

  const userId = String(request.data?.userId || '').trim();
  if (!userId) {
    throw new HttpsError('invalid-argument', 'userId is required.');
  }
  if (userId === request.auth.uid) {
    throw new HttpsError('failed-precondition', 'You cannot delete your own account.');
  }

  const userRef = db.collection('users').doc(userId);
  const userSnapshot = await userRef.get();
  if (!userSnapshot.exists) {
    throw new HttpsError('not-found', 'User account not found.');
  }

  if (userSnapshot.data().role === 'system_admin') {
    const adminCount = await db.collection('users')
      .where('role', '==', 'system_admin')
      .count()
      .get();
    if (adminCount.data().count <= 1) {
      throw new HttpsError('failed-precondition', 'The last system admin account cannot be deleted.');
    }
  }

  const [identifierMappings, teacherMappings] = await Promise.all([
    db.collection('identifier_map').where('uid', '==', userId).get(),
    db.collection('teacherSubjects').where('teacherUid', '==', userId).get(),
  ]);

  try {
    await auth.deleteUser(userId);
  } catch (error) {
    if (error.code !== 'auth/user-not-found') {
      console.error(`Error deleting auth account ${userId}:`, error);
      throw new HttpsError('internal', 'Could not delete the user login account.');
    }
  }

  const refs = [
    db.collection('staff').doc(userId),
    ...identifierMappings.docs.map((snapshot) => snapshot.ref),
    ...teacherMappings.docs.map((snapshot) => snapshot.ref),
    userRef,
  ];

  try {
    for (let start = 0; start < refs.length; start += 450) {
      const batch = db.batch();
      refs.slice(start, start + 450).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  } catch (error) {
    console.error(`Error cleaning up Firestore data for ${userId}:`, error);
    throw new HttpsError('internal', 'The login was deleted, but some user records could not be cleaned up.');
  }

  return { success: true, message: 'User account and related profile records deleted.' };
});

exports.createStaff = onCall(async (request) => {
  await assertAdmin(request);

  const data = request.data || {};

  const requiredFields = [
    'name',
    'email',
    'password',
    'staffId',
    'department',
    'designation',
  ];

  for (const field of requiredFields) {
    if (!data[field]) {
      throw new HttpsError(
        'invalid-argument',
        `Missing required field: ${field}`
      );
    }
  }

  const email = String(data.email).trim().toLowerCase();

  try {
    const user = await auth.createUser({
      email,
      password: data.password,
      displayName: data.name,
      disabled: false,
    });

    await auth.setCustomUserClaims(user.uid, { role: 'teacher' });

    const staffData = {
      uid: user.uid,
      name: data.name,
      displayName: data.name,
      email,
      staffId: data.staffId,
      role: 'teacher',
      designation: data.designation,
      department: data.department,
      phone: data.phone || '',
      qualification: data.qualification || '',
      photoURL: data.photoURL || '',
      subjectsTeaching: data.subjectIds || [],
      isActive: true,
      createdAt: FieldValue.serverTimestamp(),
      createdBy: request.auth.uid,
    };

    await db.collection('users').doc(user.uid).set(staffData);
    await db.collection('staff').doc(user.uid).set(staffData);

    if (Array.isArray(data.subjectIds) && data.subjectIds.length > 0) {
      const batch = db.batch();

      data.subjectIds.forEach((subjectId) => {
        const ref = db.collection('teacherSubjects').doc();
        batch.set(ref, {
          teacherUid: user.uid,
          subjectId,
          department: data.department,
          canTeach: true,
          assignedBy: request.auth.uid,
          createdAt: FieldValue.serverTimestamp(),
        });
      });

      await batch.commit();
    }

    return {
      success: true,
      staffUid: user.uid,
      message: 'Staff account and subject assignments created successfully.',
    };
  } catch (error) {
    if (error.code === 'auth/email-already-exists') {
      throw new HttpsError('already-exists', 'This email is already registered.');
    }

    throw new HttpsError('internal', error.message || 'Could not create staff account.');
  }
});

exports.assignSubjectToTeacher = onCall(async (request) => {
  await assertAdmin(request);

  const { teacherUid, subjectId, department, semester } = request.data || {};

  if (!teacherUid || !subjectId) {
    throw new HttpsError(
      'invalid-argument',
      'teacherUid and subjectId are required.'
    );
  }

  const teacherRef = db.collection('staff').doc(teacherUid);
  const teacherDoc = await teacherRef.get();

  if (!teacherDoc.exists) {
    throw new HttpsError('not-found', 'Teacher not found.');
  }

  const subjectDoc = await db.collection('subjects').doc(subjectId).get();

  if (!subjectDoc.exists) {
    throw new HttpsError('not-found', 'Subject not found.');
  }

  const mappingRef = db.collection('teacherSubjects').doc();

  await db.runTransaction(async (transaction) => {
    transaction.set(mappingRef, {
      teacherUid,
      subjectId,
      department: department || subjectDoc.data().department,
      semester: semester || subjectDoc.data().semester || null,
      canTeach: true,
      assignedBy: request.auth.uid,
      createdAt: FieldValue.serverTimestamp(),
    });

    transaction.update(teacherRef, {
      subjectsTeaching: FieldValue.arrayUnion(subjectId),
    });
  });

  return {
    success: true,
    mappingId: mappingRef.id,
    message: 'Subject assigned to teacher successfully.',
  };
});

exports.removeSubjectFromTeacher = onCall(async (request) => {
  await assertAdmin(request);

  const { mappingId } = request.data || {};

  if (!mappingId) {
    throw new HttpsError('invalid-argument', 'mappingId is required.');
  }

  const mappingRef = db.collection('teacherSubjects').doc(mappingId);
  const mappingDoc = await mappingRef.get();

  if (!mappingDoc.exists) {
    throw new HttpsError('not-found', 'Subject assignment not found.');
  }

  const { teacherUid, subjectId } = mappingDoc.data();

  await db.runTransaction(async (transaction) => {
    transaction.delete(mappingRef);

    transaction.update(db.collection('staff').doc(teacherUid), {
      subjectsTeaching: FieldValue.arrayRemove(subjectId),
    });
  });

  return {
    success: true,
    message: 'Subject removed from teacher successfully.',
  };
});

exports.createSubject = onCall(async (request) => {
  await assertAdmin(request);

  const data = request.data || {};

  if (!data.code || !data.name || !data.department) {
    throw new HttpsError(
      'invalid-argument',
      'Subject code, name, and department are required.'
    );
  }

  const subjectRef = db.collection('subjects').doc();

  await subjectRef.set({
    code: data.code,
    name: data.name,
    department: data.department,
    semester: data.semester || null,
    credits: data.credits || null,
    description: data.description || '',
    isActive: true,
    createdAt: FieldValue.serverTimestamp(),
    createdBy: request.auth.uid,
  });

  return {
    success: true,
    subjectId: subjectRef.id,
    message: 'Subject created successfully.',
  };
});
