
'use client';

import {
  getAuth,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

import { firebaseApp } from './config';
import { type FirebaseApp } from 'firebase/app';
import { useMemo, useState, useEffect, ReactNode } from 'react';
import { FirebaseProvider, useFirebase } from './provider';

export { FirebaseProvider, useFirebase };

export function useUser() {
  const { user, loading } = useFirebase();
  return { user, loading };
}
