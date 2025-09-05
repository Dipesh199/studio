
import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import type { User } from '@/lib/types';

// In a real app, this would fetch from a database like Firestore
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
