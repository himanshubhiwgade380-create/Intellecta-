import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { COLLECTIONS } from '../utils/constants';

export const createCollegeRecord = async ({ code, name, dean, students }) => {
  const record = await addDoc(collection(db, COLLECTIONS.COLLEGES), {
    code: code.trim(),
    name: name.trim(),
    dean: dean.trim(),
    students: students.trim(),
    status: 'Active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return record.id;
};

export const deleteCollegeRecord = async (collegeId) => {
  await deleteDoc(doc(db, COLLECTIONS.COLLEGES, collegeId));
};

export const createSystemHealthRecord = async ({ service, region, latency, uptime, status }) => {
  const record = await addDoc(collection(db, COLLECTIONS.SYSTEM_HEALTH), {
    service: service.trim(),
    region: region.trim(),
    latency: latency.trim(),
    uptime: uptime.trim(),
    status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return record.id;
};

export const deleteSystemHealthRecord = async (recordId) => {
  await deleteDoc(doc(db, COLLECTIONS.SYSTEM_HEALTH, recordId));
};
