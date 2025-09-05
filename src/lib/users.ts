
import { collection, getDocs, doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from './firebase';
import type { User } from '@/lib/types';

// Fetch all users
export async function getAllUsers(): Promise<User[]> {
  try {
    const usersCollection = collection(db, 'users');
    const userSnapshot = await getDocs(usersCollection);
    const userList = userSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
    return userList;
  } catch (error) {
    console.error("Error fetching users: ", error);
    return [];
  }
}

// Fetch a single user by ID
export async function getUser(userId: string): Promise<User | null> {
    try {
        const userRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            return { id: userSnap.id, ...userSnap.data() } as User;
        }
        return null;
    } catch (error) {
        console.error("Error fetching user:", error);
        return null;
    }
}

// Add a user to another user's contact list
export async function addUserToContacts(currentUserId: string, contactUserId: string) {
    if (currentUserId === contactUserId) return; // Can't add yourself
    try {
        const userRef = doc(db, 'users', currentUserId);
        await updateDoc(userRef, {
            contacts: arrayUnion(contactUserId)
        });
    } catch (error) {
        console.error("Error adding user to contacts:", error);
        throw error;
    }
}
