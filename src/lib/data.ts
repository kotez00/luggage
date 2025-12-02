import { subMonths, format, addDays } from 'date-fns';
import type { DocumentData, Firestore, QueryDocumentSnapshot, Timestamp, collection, writeBatch } from 'firebase/firestore';

export type LuggageItem = {
  id: string;
  ownerId: string;
  admissionNumber: string;
  description: string;
  weight: number;
  dimensions: {
    length: number;
    width: number;
    height: number;
  };
  storageLocation: string;
  status: 'Stored' | 'Collected';
  registrationDate: string | Timestamp; // YYYY-MM-DD
  collectionDeadline: string | Timestamp; // YYYY-MM-DD
  collectionDate: string | Timestamp | null; // YYYY-MM-DD
};

export const fromFirestore = <T>(snapshot: QueryDocumentSnapshot<DocumentData>): T => {
    const data = snapshot.data();
    const result: { [key: string]: any } = {
        id: snapshot.id,
    };

    for (const key in data) {
        if (data[key] instanceof Timestamp) {
            result[key] = data[key].toDate().toISOString();
        } else {
            result[key] = data[key];
        }
    }

    return result as T;
};


const now = new Date();

export const mockLuggageItems: Omit<LuggageItem, 'id'>[] = [
  {
    ownerId: 'student1',
    admissionNumber: 'C026-01-0857/2021',
    description: 'Large blue suitcase with a red ribbon.',
    weight: 22.5,
    dimensions: { length: 75, width: 50, height: 30 },
    storageLocation: 'A1-01',
    status: 'Stored',
    registrationDate: format(subMonths(now, 1), 'yyyy-MM-dd'),
    collectionDeadline: format(addDays(now, 10), 'yyyy-MM-dd'),
    collectionDate: null,
  },
  {
    ownerId: 'student1',
    admissionNumber: 'C026-01-0857/2021',
    description: 'Black backpack, contains electronics.',
    weight: 8.2,
    dimensions: { length: 45, width: 30, height: 20 },
    storageLocation: 'C2-15',
    status: 'Stored',
    registrationDate: format(subMonths(now, 0), 'yyyy-MM-dd'),
    collectionDeadline: format(addDays(now, 30), 'yyyy-MM-dd'),
    collectionDate: null,
  },
  {
    ownerId: 'student2',
    admissionNumber: 'C026-01-0123/2020',
    description: 'Cardboard box, fragile items.',
    weight: 15.0,
    dimensions: { length: 60, width: 60, height: 60 },
    storageLocation: 'B1-05',
    status: 'Collected',
    registrationDate: format(subMonths(now, 4), 'yyyy-MM-dd'),
    collectionDeadline: format(subMonths(now, 3), 'yyyy-MM-dd'),
    collectionDate: format(subMonths(now, 1), 'yyyy-MM-dd'),
  },
  {
    ownerId: 'student3',
    admissionNumber: 'C026-01-0456/2022',
    description: 'Red duffel bag.',
    weight: 12.8,
    dimensions: { length: 65, width: 35, height: 35 },
    storageLocation: 'A2-08',
    status: 'Stored',
    registrationDate: format(subMonths(now, 2), 'yyyy-MM-dd'),
    collectionDeadline: format(subMonths(now, 1), 'yyyy-MM-dd'),
    collectionDate: null,
  },
  {
    ownerId: 'student4',
    admissionNumber: 'C026-01-0789/2021',
    description: 'Small silver hard-shell carry-on.',
    weight: 10.1,
    dimensions: { length: 55, width: 40, height: 20 },
    storageLocation: 'D1-11',
    status: 'Stored',
    registrationDate: format(subMonths(now, 3), 'yyyy-MM-dd'),
    collectionDeadline: format(subMonths(now, 2), 'yyyy-MM-dd'),
    collectionDate: null,
  },
];
