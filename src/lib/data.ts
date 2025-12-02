import { subMonths, format, addDays } from 'date-fns';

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
  registrationDate: string; // YYYY-MM-DD
  collectionDeadline: string; // YYYY-MM-DD
  collectionDate: string | null; // YYYY-MM-DD
};

const now = new Date();

export const mockLuggageItems: LuggageItem[] = [
  {
    id: 'UMMA-A5B2C',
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
    id: 'UMMA-D8E9F',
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
    id: 'UMMA-G1H2I',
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
    id: 'UMMA-J3K4L',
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
    id: 'UMMA-M5N6O',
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
