
import { collection, getDocs, doc, getDoc, updateDoc, arrayUnion, writeBatch } from 'firebase/firestore';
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

// Add a user to another user's contact list - DEPRECATED in favor of acceptContactInvite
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

// Used when an invitation is sent
export async function addPendingInvite(fromUserId: string, toUserId: string) {
    const fromUserRef = doc(db, 'users', fromUserId);
    await updateDoc(fromUserRef, {
        pendingInvites: arrayUnion(toUserId)
    });
}

// Used when an invitation is accepted
export async function acceptContactInvite(userAId: string, userBId: string) {
    const batch = writeBatch(db);

    const userARef = doc(db, 'users', userAId);
    const userBRef = doc(db, 'users', userBId);
    
    // Add each user to the other's contacts list
    batch.update(userARef, { contacts: arrayUnion(userBId) });
    batch.update(userBRef, { contacts: arrayUnion(userAId) });

    await batch.commit();
}
