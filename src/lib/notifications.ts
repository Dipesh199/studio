
import { collection, addDoc, query, where, orderBy, Timestamp, doc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "./firebase";
import type { Notification } from "./types";

const notificationsCollection = collection(db, 'notifications');

// Function to create a new notification
export async function createNotification(notificationData: Omit<Notification, 'id'>, batch?: ReturnType<typeof writeBatch>) {
    try {
        const dataToSave = {
            ...notificationData,
            createdAt: Timestamp.fromDate(new Date(notificationData.createdAt as Date)),
        }
        
        if (batch) {
             const newNotifRef = doc(collection(db, "notifications"));
             batch.set(newNotifRef, dataToSave);
        } else {
            await addDoc(notificationsCollection, dataToSave);
        }

    } catch (error) {
        console.error("Error creating notification: ", error);
        throw error;
    }
}

// Function to get all notifications for a user
export function getNotificationsForUser(userId: string) {
    if (!userId) return null;
    // Removed orderBy('createdAt', 'desc') to avoid needing a composite index.
    // Sorting will be handled on the client.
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
