
'use client';
import * as React from 'react';
import {
  getAuth,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

import { firebaseApp } from './config';
import { type FirebaseApp } from 'firebase/app';
import { useMemo, useState, useEffect, type ReactNode } from 'react';
import { FirebaseProvider } from './provider';

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const auth = getAuth(firebaseApp);
  const db = getFirestore(firebaseApp);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [auth]);

  const value = useMemo(
    () => ({ auth, db, app: firebaseApp, user, loading }),
    [auth, db, user, loading],
  );

  return <FirebaseProvider>{children}</FirebaseProvider>;
}

    