
import { getApps, initializeApp, type FirebaseOptions } from 'firebase/app';

const firebaseConfig: FirebaseOptions = {
  projectId: "studio-8476850950-7c73e",
  appId: "1:243816100254:web:2bfb4adec3020a1a7b668f",
  apiKey: "AIzaSyAcmojCbuaSfjMkSpL6zQXE_j62rtX3-gY",
  authDomain: "studio-8476850950-7c73e.firebaseapp.com",
  messagingSenderId: "243816100254",
};

// Initialize Firebase
export const firebaseApp =
  getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
