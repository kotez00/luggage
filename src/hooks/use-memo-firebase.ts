
'use client';

import { useMemo } from 'react';
import type { Query, DocumentReference } from 'firebase/firestore';

// A custom hook to memoize Firebase queries and document references.
export function useMemoFirebase<T extends Query | DocumentReference | null>(
  factory: () => T,
  deps: React.DependencyList
): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(factory, deps);
}
