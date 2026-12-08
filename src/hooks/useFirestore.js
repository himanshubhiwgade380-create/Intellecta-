// Custom hook for Firestore operations
import { useState, useEffect } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';

const EMPTY_QUERY_CONSTRAINTS = [];

/**
 * Hook for real-time Firestore collection subscription
 * @param {string} collectionName - Firestore collection name
 * @param {Array} queryConstraints - Firestore query constraints (where, orderBy, limit)
 * @returns {{ data: Array, loading: boolean, error: Error|null }}
 */
export const useCollection = (collectionName, queryConstraints = EMPTY_QUERY_CONSTRAINTS) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const collRef = collection(db, collectionName);
    const q = queryConstraints.length > 0
      ? query(collRef, ...queryConstraints)
      : collRef;

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setData(docs);
        setLoading(false);
      },
      (err) => {
        console.error(`Firestore error for ${collectionName}:`, err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [collectionName, queryConstraints]);

  return { data, loading, error };
};

/**
 * Hook for a single Firestore document subscription
 * @param {string} collectionName
 * @param {string} docId
 * @returns {{ data: object|null, loading: boolean, error: Error|null }}
 */
export const useDocument = (collectionName, docId) => {
  const [documentState, setDocumentState] = useState({
    collectionName: null,
    docId: null,
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!docId) return undefined;

    const docRef = doc(db, collectionName, docId);
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        setDocumentState({
          collectionName,
          docId,
          data: snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null,
          loading: false,
          error: null,
        });
      },
      (err) => {
        console.error(`Firestore error for ${collectionName}/${docId}:`, err);
        setDocumentState({
          collectionName,
          docId,
          data: null,
          loading: false,
          error: err,
        });
      }
    );

    return () => unsubscribe();
  }, [collectionName, docId]);

  if (!docId) {
    return { data: null, loading: false, error: null };
  }

  if (
    documentState.collectionName !== collectionName
    || documentState.docId !== docId
  ) {
    return { data: null, loading: true, error: null };
  }

  return {
    data: documentState.data,
    loading: documentState.loading,
    error: documentState.error,
  };
};

/**
 * Firestore CRUD operations (non-realtime)
 * @param {string} collectionName
 * @returns {{ addDocument, updateDocument, deleteDocument }}
 */
export const useFirestoreCRUD = (collectionName) => {
  const addDocument = async (data) => {
    const collRef = collection(db, collectionName);
    const docRef = await addDoc(collRef, {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  };

  const updateDocument = async (docId, data) => {
    const docRef = doc(db, collectionName, docId);
    await updateDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  };

  const deleteDocument = async (docId) => {
    const docRef = doc(db, collectionName, docId);
    await deleteDoc(docRef);
  };

  const getDocument = async (docId) => {
    const docRef = doc(db, collectionName, docId);
    const snapshot = await getDoc(docRef);
    if (snapshot.exists()) {
      return { id: snapshot.id, ...snapshot.data() };
    }
    return null;
  };

  const getDocuments = async (...queryConstraints) => {
    const collRef = collection(db, collectionName);
    const q = queryConstraints.length > 0
      ? query(collRef, ...queryConstraints)
      : collRef;
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  };

  return { addDocument, updateDocument, deleteDocument, getDocument, getDocuments };
};
