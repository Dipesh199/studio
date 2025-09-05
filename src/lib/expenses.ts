
import { collection, query, where, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import type { Expense } from './types';

const expensesCollection = collection(db, 'expenses');

// Get all expenses where the user is a participant
export function getExpensesForUser(userId: string) {
    if (!userId) return null;
    return query(expensesCollection, where('participants', 'array-contains', userId));
}

// Create a new expense
export async function createExpense(expenseData: Omit<Expense, 'id'>) {
    await addDoc(expensesCollection, {
        ...expenseData,
        // Ensure date is a Firestore Timestamp if it's not already
        date: expenseData.date ? Timestamp.fromDate(new Date(expenseData.date)) : serverTimestamp(),
    });
}
