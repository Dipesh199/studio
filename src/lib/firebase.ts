
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: 'splitease-gqlcz',
  appId: '1:495702827992:web:9a2e7ceeb748383d0d48ad',
  storageBucket: 'splitease-gqlcz.firebasestorage.app',
  apiKey: 'AIzaSyCSNbfB-PqWuABQYHjBeedfn0yXb5BM_tk',
  authDomain: 'splitease-gqlcz.firebaseapp.com',
  measurementId: '',
  messagingSenderId: '495702827992',
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const db = getFirestore(app);
