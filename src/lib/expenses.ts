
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
    await addDoc(expensesCollection, {
        ...expenseData,
        // Ensure date is a Firestore Timestamp if it's not already
        date: expenseData.date ? Timestamp.fromDate(new Date(expenseData.date)) : serverTimestamp(),
    });
}

// Update an existing expense
export async function updateExpense(expenseId: string, expenseData: Partial<Omit<Expense, 'id'>>) {
    const expenseRef = doc(db, 'expenses', expenseId);
    await updateDoc(expenseRef, {
        ...expenseData,
        // Ensure date is a Firestore Timestamp if it's not already
        ...(expenseData.date && { date: Timestamp.fromDate(new Date(expenseData.date)) }),
    });
}

// Delete an expense
export async function deleteExpense(expenseId: string) {
    const expenseRef = doc(db, 'expenses', expenseId);
    await deleteDoc(expenseRef);
}
