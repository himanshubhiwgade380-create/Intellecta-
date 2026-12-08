// Academic & Staff Service — Cloud Functions with automatic Firestore/Auth fallback
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  runTransaction,
  onSnapshot,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, functions, firebaseConfig } from '../config/firebase';
import { COLLECTIONS } from '../utils/constants';

/**
 * Check if a Cloud Function failed because functions are not deployed / unreachable
 */
const shouldFallbackToClient = (error) => {
  const code = error?.code || '';
  const msg = (error?.message || '').toLowerCase();
  return (
    code === 'functions/not-found' ||
    code === 'functions/unavailable' ||
    code === 'functions/unknown' ||
    (code === 'functions/internal' && (msg === 'internal' || msg.includes('internal')))
  );
};

const formatClientError = (error, fallbackMessage) => {
  const code = error?.code || '';
  if (code === 'auth/email-already-in-use' || code === 'auth/email-already-exists') {
    return new Error('This email is already registered.');
  }
  if (code === 'auth/weak-password') {
    return new Error('Password must be at least 6 characters.');
  }
  if (code === 'permission-denied' || (error?.message || '').includes('Missing or insufficient permissions')) {
    return new Error('Firestore permission denied. Publish the updated firestore.rules in Firebase Console and sign in as an Admin.');
  }
  return new Error(error?.message || fallbackMessage);
};

// === Client Fallbacks (when Cloud Functions aren't deployed) ===

const fallbackCreateStaff = async (data) => {
  const requiredFields = ['name', 'email', 'password', 'staffId', 'department', 'designation'];
  for (const field of requiredFields) {
    if (!data[field] || !String(data[field]).trim()) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  const email = String(data.email).trim().toLowerCase();
  const secondaryApp = initializeApp(firebaseConfig, `staff-creator-${Date.now()}`);
  const secondaryAuth = getAuth(secondaryApp);
  const secondaryDb = getFirestore(secondaryApp);

  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, data.password);
    const newUid = cred.user.uid;
    await updateProfile(cred.user, { displayName: data.name.trim() });

    // Generate a WRK-XXXXXX identifier so staff can also sign in with number login
    const workerNumber = `WRK-${Math.floor(100000 + Math.random() * 900000)}`;

    const staffData = {
      uid: newUid,
      name: data.name.trim(),
      displayName: data.name.trim(),
      email,
      staffId: data.staffId.trim(),
      workerNumber,
      role: 'teacher',
      designation: data.designation.trim(),
      department: data.department.trim(),
      phone: (data.phone || '').trim(),
      qualification: (data.qualification || '').trim(),
      photoURL: data.photoURL || '',
      subjectsTeaching: Array.isArray(data.subjectIds) ? data.subjectIds : [],
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: auth.currentUser?.uid || '',
    };

    // Write /users/{newUid} and /identifier_map/{workerNumber} as the newly created user (satisfies isOwner rule)
    await setDoc(doc(secondaryDb, COLLECTIONS.USERS, newUid), staffData);
    await setDoc(doc(secondaryDb, COLLECTIONS.IDENTIFIER_MAP, workerNumber), {
      uid: newUid,
      email,
      role: 'teacher',
      type: 'worker_number',
      createdAt: serverTimestamp(),
    });

    // Write /staff/{newUid} and /teacherSubjects as the signed-in Admin (satisfies isAnyAdmin rule)
    await setDoc(doc(db, COLLECTIONS.STAFF, newUid), staffData);

    if (Array.isArray(data.subjectIds) && data.subjectIds.length > 0) {
      const batch = writeBatch(db);
      data.subjectIds.forEach((subjectId) => {
        const ref = doc(collection(db, COLLECTIONS.TEACHER_SUBJECTS));
        batch.set(ref, {
          teacherUid: newUid,
          subjectId,
          department: data.department.trim(),
          canTeach: true,
          assignedBy: auth.currentUser?.uid || '',
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    return {
      success: true,
      staffUid: newUid,
      workerNumber,
      message: `Staff account created! Login ID: ${workerNumber}`,
    };
  } finally {
    await signOut(secondaryAuth).catch(() => {});
    await deleteApp(secondaryApp).catch(() => {});
  }
};

const fallbackCreateSubject = async (data) => {
  if (!data.code || !data.name || !data.department) {
    throw new Error('Subject code, name, and department are required.');
  }

  const ref = await addDoc(collection(db, COLLECTIONS.SUBJECTS), {
    code: data.code.trim(),
    name: data.name.trim(),
    department: data.department.trim(),
    semester: data.semester || null,
    credits: data.credits || null,
    description: data.description || '',
    isActive: true,
    createdAt: serverTimestamp(),
    createdBy: auth.currentUser?.uid || '',
  });

  return {
    success: true,
    subjectId: ref.id,
    message: 'Subject created successfully.',
  };
};

const fallbackAssignSubjectToTeacher = async ({ teacherUid, subjectId, department, semester }) => {
  if (!teacherUid || !subjectId) {
    throw new Error('teacherUid and subjectId are required.');
  }

  const teacherRef = doc(db, COLLECTIONS.STAFF, teacherUid);
  const teacherSnap = await getDoc(teacherRef);
  if (!teacherSnap.exists()) {
    throw new Error('Teacher not found.');
  }

  const subjectSnap = await getDoc(doc(db, COLLECTIONS.SUBJECTS, subjectId));
  if (!subjectSnap.exists()) {
    throw new Error('Subject not found.');
  }

  const mappingRef = doc(collection(db, COLLECTIONS.TEACHER_SUBJECTS));
  await runTransaction(db, async (transaction) => {
    transaction.set(mappingRef, {
      teacherUid,
      subjectId,
      department: department || subjectSnap.data().department,
      semester: semester || subjectSnap.data().semester || null,
      canTeach: true,
      assignedBy: auth.currentUser?.uid || '',
      createdAt: serverTimestamp(),
    });
    transaction.update(teacherRef, {
      subjectsTeaching: arrayUnion(subjectId),
    });
  });

  return {
    success: true,
    mappingId: mappingRef.id,
    message: 'Subject assigned to teacher successfully.',
  };
};

const fallbackRemoveSubjectFromTeacher = async (mappingId) => {
  if (!mappingId) {
    throw new Error('mappingId is required.');
  }

  const mappingRef = doc(db, COLLECTIONS.TEACHER_SUBJECTS, mappingId);
  const mappingSnap = await getDoc(mappingRef);
  if (!mappingSnap.exists()) {
    throw new Error('Subject assignment not found.');
  }

  const { teacherUid, subjectId } = mappingSnap.data();
  await runTransaction(db, async (transaction) => {
    transaction.delete(mappingRef);
    transaction.update(doc(db, COLLECTIONS.STAFF, teacherUid), {
      subjectsTeaching: arrayRemove(subjectId),
    });
  });

  return {
    success: true,
    message: 'Subject removed from teacher successfully.',
  };
};

// === Cloud Function Callables (with automatic fallback) ===

export const callCreateStaff = async (payload) => {
  try {
    const fn = httpsCallable(functions, 'createStaff');
    const res = await fn(payload);
    return res.data;
  } catch (error) {
    if (shouldFallbackToClient(error)) {
      try {
        return await fallbackCreateStaff(payload);
      } catch (fallbackErr) {
        throw formatClientError(fallbackErr, 'Could not create staff account.');
      }
    }
    throw formatClientError(error, 'Failed to create staff account.');
  }
};

export const callCreateSubject = async (payload) => {
  try {
    const fn = httpsCallable(functions, 'createSubject');
    const res = await fn(payload);
    return res.data;
  } catch (error) {
    if (shouldFallbackToClient(error)) {
      try {
        return await fallbackCreateSubject(payload);
      } catch (fallbackErr) {
        throw formatClientError(fallbackErr, 'Could not create subject.');
      }
    }
    throw formatClientError(error, 'Failed to create subject.');
  }
};

export const callAssignSubjectToTeacher = async (payload) => {
  try {
    const fn = httpsCallable(functions, 'assignSubjectToTeacher');
    const res = await fn(payload);
    return res.data;
  } catch (error) {
    if (shouldFallbackToClient(error)) {
      try {
        return await fallbackAssignSubjectToTeacher(payload);
      } catch (fallbackErr) {
        throw formatClientError(fallbackErr, 'Could not assign subject.');
      }
    }
    throw formatClientError(error, 'Failed to assign subject.');
  }
};

export const callRemoveSubjectFromTeacher = async (mappingId) => {
  try {
    const fn = httpsCallable(functions, 'removeSubjectFromTeacher');
    const res = await fn({ mappingId });
    return res.data;
  } catch (error) {
    if (shouldFallbackToClient(error)) {
      try {
        return await fallbackRemoveSubjectFromTeacher(mappingId);
      } catch (fallbackErr) {
        throw formatClientError(fallbackErr, 'Could not remove subject assignment.');
      }
    }
    throw formatClientError(error, 'Failed to remove subject assignment.');
  }
};

// === Real-Time Firestore Subscriptions ===

const sortByCreatedDesc = (items) =>
  [...items].sort((a, b) => {
    const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return tB - tA;
  });

export const subscribeCollection = (collectionName, onData, onError) => {
  const collRef = collection(db, collectionName);
  return onSnapshot(
    collRef,
    (snapshot) => {
      const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(sortByCreatedDesc(docs));
    },
    (err) => {
      console.error(`Error subscribing to ${collectionName}:`, err);
      if (onError) onError(err);
    }
  );
};

// === Timetable Firestore Operations ===

export const createTimetableSlot = async (slotData, uid) => {
  const ref = await addDoc(collection(db, COLLECTIONS.TIMETABLE), {
    ...slotData,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const updateTimetableSlot = async (slotId, slotData) => {
  await updateDoc(doc(db, COLLECTIONS.TIMETABLE, slotId), {
    ...slotData,
    updatedAt: serverTimestamp(),
  });
};

export const deleteTimetableSlot = async (slotId) => {
  await deleteDoc(doc(db, COLLECTIONS.TIMETABLE, slotId));
};

export const deleteStaffRecord = async (staffUid, mappingIds = []) => {
  try {
    if (mappingIds.length > 0) {
      const batch = writeBatch(db);
      mappingIds.forEach((id) => {
        batch.delete(doc(db, COLLECTIONS.TEACHER_SUBJECTS, id));
      });
      await batch.commit();
    }
    await deleteDoc(doc(db, COLLECTIONS.STAFF, staffUid));
  } catch (error) {
    throw formatClientError(error, 'Failed to delete staff record.');
  }
};

export const deleteSubjectRecord = async (subjectId, mappingIds = []) => {
  try {
    if (mappingIds.length > 0) {
      const batch = writeBatch(db);
      mappingIds.forEach((id) => {
        batch.delete(doc(db, COLLECTIONS.TEACHER_SUBJECTS, id));
      });
      await batch.commit();
    }
    await deleteDoc(doc(db, COLLECTIONS.SUBJECTS, subjectId));
  } catch (error) {
    throw formatClientError(error, 'Failed to delete subject.');
  }
};
