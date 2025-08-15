// src/lib/firebase.ts
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  "projectId": "artful-antics-x8ep1",
  "appId": "1:661230935149:web:5f07f73b0ac2704ed93364",
  "storageBucket": "artful-antics-x8ep1.firebasestorage.app",
  "apiKey": "AIzaSyAHO9uaJH_8THsw1U0AgcqypQMMH-lJSls",
  "authDomain": "artful-antics-x8ep1.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "661230935149"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

export { db };
