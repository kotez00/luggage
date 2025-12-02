
'use server';

import { collection, writeBatch, doc } from 'firebase/firestore';
import { mockLuggageItems } from './data';
import storageLocations from './storage-locations.json';
import { getFirestore } from 'firebase/firestore';
import { firebaseApp } from '@/firebase/config';

// NOTE: This is a server-side script and should not be exposed to the client.
// It is intended to be used in a controlled environment for initial data seeding.

// Mapping of mock ownerId to actual UIDs. 
// Replace with actual UIDs after creating users.
const uidMap: { [key: string]: string } = {
    student1: "jJQUi74u4EhtOqTf3sV4i3xW8fF3", 
    student2: "user_student2_uid",
    student3: "user_student3_uid",
    student4: "user_student4_uid"
};

export async function seedBackendData() {
    const db = getFirestore(firebaseApp);
    const batch = writeBatch(db);

    // Seed Luggage Items
    mockLuggageItems.forEach((item) => {
        const ownerUid = uidMap[item.ownerId];
        if (ownerUid && ownerUid.includes('_uid')) {
             console.warn(`Skipping seed for ${item.ownerId} due to placeholder UID. Please update src/lib/seed.ts`);
             return;
        }

        if (ownerUid) {
            const luggageId = `UMMA-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
            const luggageRef = doc(db, `users/${ownerUid}/luggage`, luggageId);
            batch.set(luggageRef, {
                ...item,
                ownerId: ownerUid, // Replace mock ID with actual UID
                registrationDate: new Date(item.registrationDate as string),
                collectionDeadline: item.collectionDeadline !== 'Not Set' ? new Date(item.collectionDeadline as string) : 'Not Set',
                collectionDate: item.collectionDate ? new Date(item.collectionDate as string) : null,
            });
        }
    });

    // Seed Storage Locations
    storageLocations.storageLocations.forEach((location) => {
        const locationRef = doc(collection(db, 'storage_locations'));
        batch.set(locationRef, {
            name: location.name,
            status: location.status,
        });
    });

    try {
        await batch.commit();
        console.log('Backend data seeded successfully!');
        return { success: true, message: 'Backend data seeded successfully!' };
    } catch (error) {
        console.error('Error seeding backend data:', error);
        return { success: false, message: `Error seeding backend data: ${error}` };
    }
}
