
import { collection, addDoc, query, where } from "firebase/firestore";
import { db } from "./firebase";
import type { Group } from "./types";

const groupsCollection = collection(db, 'groups');

// Function to create a new group in Firestore
export async function createGroup(groupData: Omit<Group, 'id'>) {
    try {
        const docRef = await addDoc(groupsCollection, groupData);
        return docRef.id;
    } catch (error) {
        console.error("Error creating group: ", error);
        throw error;
    }
}

// Function to get all groups a user is a member of
export function getGroupsForUser(userId: string) {
    if (!userId) return null;
    return query(groupsCollection, where('members', 'array-contains', userId));
}
