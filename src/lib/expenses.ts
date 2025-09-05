
import { collection, query, where, addDoc, serverTimestamp, Timestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { Expense, User } from './types';
import { createNotification } from './notifications';

const expensesCollection = collection(db, 'expenses');

// Get all expenses where the user is a participant
export function getExpensesForUser(userId: string) {
    if (!userId) return null;
    return query(expensesCollection, where('participants', 'array-contains', userId));
}

// Get all expenses for a specific group
export function getExpensesForGroup(groupId: string) {
    if (!groupId) return null;
    return query(expensesCollection, where('groupId', '==', groupId));
}


// Create a new expense
export async function createExpense(expenseData: Omit<Expense, 'id'>, currentUser: User) {
    // Firestore expects a Timestamp object for dates, not an ISO string.
    const dataToSave = {
        ...expenseData,
        date: Timestamp.fromDate(new Date(expenseData.date as string)),
    };
    const docRef = await addDoc(expensesCollection, dataToSave);

    // If it's a pending personal expense, create a notification
    if (expenseData.status === 'pending' && expenseData.groupId === 'personal') {
        const otherUserId = expenseData.participants.find(p => p !== currentUser.id);
        if(otherUserId) {
            await createNotification({
                userId: otherUserId,
                type: 'expense_invite',
                data: {
                    expenseId: docRef.id,
                    fromUserName: currentUser.name,
                    fromUserAvatar: currentUser.avatarUrl,
                    expenseDescription: expenseData.description,
                    amount: expenseData.amount / expenseData.participants.length,
                },
                read: false,
                createdAt: new Date(),
            });
        }
    }
}

// Update an existing expense
export async function updateExpense(expenseId: string, expenseData: Partial<Omit<Expense, 'id' | 'date'>>) {
    const expenseRef = doc(db, 'expenses', expenseId);
    await updateDoc(expenseRef, expenseData);
}

// Delete an expense
export async function deleteExpense(expenseId: string) {
    const expenseRef = doc(db, 'expenses', expenseId);
    await deleteDoc(expenseRef);
}

// Approve an expense
export async function approveExpense(expenseId: string, userId: string) {
    const expenseRef = doc(db, 'expenses', expenseId);
    await updateDoc(expenseRef, {
        status: 'accepted',
        approvedById: userId,
    });
}

// Reject an expense
export async function rejectExpense(expenseId: string, userId: string) {
    const expenseRef = doc(db, 'expenses', expenseId);
    await updateDoc(expenseRef, {
        status: 'rejected',
        approvedById: userId, // Record who rejected it
    });
}
