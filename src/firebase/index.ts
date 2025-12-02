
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
import { useCollection } from './firestore/use-collection';
import { useDoc } from './firestore/use-doc';

export { FirebaseProvider, useFirebase, useCollection, useDoc };

export function useUser() {
  const { user, loading } = useFirebase();
  return { user, loading };
}
