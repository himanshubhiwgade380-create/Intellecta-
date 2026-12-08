// Student Doubts & Replies Service — Role-scoped Firestore queries
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  getDocs,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { COLLECTIONS, ROLES, isAdminRole } from '../utils/constants';

const sortByTime = (items, ascending = false) =>
  [...items].sort((a, b) => {
    const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return ascending ? tA - tB : tB - tA;
  });

/**
 * Subscribe to doubts matching the user's Firestore security rule permissions
 */
export const subscribeToDoubts = (uid, role, onData, onError) => {
  if (!uid || !role) return () => {};

  const doubtsRef = collection(db, COLLECTIONS.DOUBTS);
  let q = doubtsRef;

  if (role === ROLES.STUDENT) {
    q = query(doubtsRef, where('studentUid', '==', uid));
  } else if (role === ROLES.TEACHER) {
    q = query(doubtsRef, where('teacherUid', '==', uid));
  } else if (!isAdminRole(role)) {
    onData([]);
    return () => {};
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(sortByTime(list, false));
    },
    (err) => {
      console.error('Error subscribing to doubts:', err);
      if (onError) onError(err);
    }
  );
};

export const createDoubt = async (payload) => {
  const ref = await addDoc(collection(db, COLLECTIONS.DOUBTS), {
    ...payload,
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const updateDoubtStatus = async (doubtId, status) => {
  await updateDoc(doc(db, COLLECTIONS.DOUBTS, doubtId), {
    status,
    updatedAt: serverTimestamp(),
  });
};

export const deleteDoubt = async (doubtId) => {
  const repliesQuery = query(
    collection(db, COLLECTIONS.DOUBT_REPLIES),
    where('doubtId', '==', doubtId)
  );
  const repliesSnapshot = await getDocs(repliesQuery);

  for (let start = 0; start < repliesSnapshot.docs.length; start += 500) {
    const batch = writeBatch(db);
    repliesSnapshot.docs.slice(start, start + 500).forEach((reply) => {
      batch.delete(reply.ref);
    });
    await batch.commit();
  }

  await deleteDoc(doc(db, COLLECTIONS.DOUBTS, doubtId));
};

export const subscribeToDoubtReplies = (doubtId, onData, onError) => {
  if (!doubtId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, COLLECTIONS.DOUBT_REPLIES),
    where('doubtId', '==', doubtId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(sortByTime(list, true));
    },
    (err) => {
      console.error('Error subscribing to replies:', err);
      if (onError) onError(err);
    }
  );
};

export const addDoubtReply = async ({ doubtId, message, authorUid, authorName, authorRole }) => {
  const ref = await addDoc(collection(db, COLLECTIONS.DOUBT_REPLIES), {
    doubtId,
    message,
    authorUid,
    authorName,
    authorRole,
    createdAt: serverTimestamp(),
  });

  // Automatically mark doubt answered when teacher or admin replies
  if (authorRole === ROLES.TEACHER || isAdminRole(authorRole)) {
    await updateDoc(doc(db, COLLECTIONS.DOUBTS, doubtId), {
      status: 'answered',
      updatedAt: serverTimestamp(),
    });
  }

  return ref.id;
};

export const deleteDoubtReply = async (replyId) => {
  await deleteDoc(doc(db, COLLECTIONS.DOUBT_REPLIES, replyId));
};
