
import { collection, addDoc, query, where, orderBy, Timestamp, doc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import type { Notification } from "./types";

const notificationsCollection = collection(db, 'notifications');

// Function to create a new notification
export async function createNotification(notificationData: Omit<Notification, 'id'>) {
    try {
        const dataToSave = {
            ...notificationData,
            createdAt: Timestamp.fromDate(new Date(notificationData.createdAt as Date)),
        }
        await addDoc(notificationsCollection, dataToSave);
    } catch (error) {
        console.error("Error creating notification: ", error);
        throw error;
    }
}

// Function to get all notifications for a user
export function getNotificationsForUser(userId: string) {
    if (!userId) return null;
    // Sorting will be done on the client to avoid needing a composite index
    return query(notificationsCollection, where('userId', '==', userId));
}

// Function to mark a notification as read
export async function markNotificationAsRead(notificationId: string) {
    try {
        const notificationRef = doc(db, 'notifications', notificationId);
        await updateDoc(notificationRef, { read: true });
    } catch (error) {
        console.error("Error marking notification as read: ", error);
        throw error;
    }
}
