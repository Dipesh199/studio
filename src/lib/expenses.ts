
import { collection, query, where, addDoc, serverTimestamp, Timestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { Expense } from './types';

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
export async function createExpense(expenseData: Omit<Expense, 'id'>) {
    // Firestore expects a Timestamp object for dates, not an ISO string.
    const dataToSave = {
        ...expenseData,
        date: Timestamp.fromDate(new Date(expenseData.date as string)),
    };
    await addDoc(expensesCollection, dataToSave);
}

// Update an existing expense
export async function updateExpense(expenseId: string, expenseData: Partial<Omit<Expense, 'id'>>) {
    const expenseRef = doc(db, 'expenses', expenseId);
    
    // The date from Firestore is already a Timestamp object. We don't need to convert it again.
    // The payload will contain the correct date format.
    await updateDoc(expenseRef, expenseData);
}

// Delete an expense
export async function deleteExpense(expenseId: string) {
    const expenseRef = doc(db, 'expenses', expenseId);
    await deleteDoc(expenseRef);
}
