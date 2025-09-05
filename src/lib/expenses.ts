
import { collection, query, where, addDoc, Timestamp, doc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import type { Expense, User, Group, ExpenseNotificationData } from './types';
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


// Create a new expense and notify participants
export async function createExpense(
    expenseData: Omit<Expense, 'id'>, 
    currentUser: User, 
    allUsers: User[],
    allGroups: Group[]
) {
    const dataToSave = {
        ...expenseData,
        date: Timestamp.fromDate(new Date(expenseData.date as string)),
        status: 'accepted', // All expenses are auto-accepted
    };
    const docRef = await addDoc(expensesCollection, dataToSave);
    
    // Notify participants
    const batch = writeBatch(db);
    const notificationData: ExpenseNotificationData = {
        fromUserId: currentUser.id,
        expenseId: docRef.id,
        expenseDescription: expenseData.description,
        groupId: expenseData.groupId,
        isPersonal: expenseData.groupId === 'personal'
    };

    expenseData.participants.forEach(participantId => {
        if (participantId !== currentUser.id) {
            createNotification({
                userId: participantId,
                type: 'expense_added',
                data: notificationData,
                read: false,
                createdAt: new Date(),
            }, batch);
        }
    });

    await batch.commit();
}

// Update an existing expense and notify participants
export async function updateExpense(
    expenseId: string, 
    expenseData: Partial<Expense>,
    currentUser: User,
    allUsers: User[],
    allGroups: Group[]
) {
    const expenseRef = doc(db, 'expenses', expenseId);
    await updateDoc(expenseRef, expenseData);
    
    // Notify participants
    const participants = expenseData.participants || [];
    const batch = writeBatch(db);
    const notificationData: ExpenseNotificationData = {
        fromUserId: currentUser.id,
        expenseId: expenseId,
        expenseDescription: expenseData.description || 'an expense',
        groupId: expenseData.groupId,
        isPersonal: expenseData.groupId === 'personal'
    };

    participants.forEach(participantId => {
        if (participantId !== currentUser.id) {
            createNotification({
                userId: participantId,
                type: 'expense_updated',
                data: notificationData,
                read: false,
                createdAt: new Date(),
            }, batch);
        }
    });
    
    await batch.commit();
}

// Delete an expense and notify participants
export async function deleteExpense(
    expense: Expense,
    currentUser: User,
    allUsers: User[],
    allGroups: Group[]
) {
    const expenseRef = doc(db, 'expenses', expense.id);
    await deleteDoc(expenseRef);

    // Notify participants
    const batch = writeBatch(db);
    const notificationData: ExpenseNotificationData = {
        fromUserId: currentUser.id,
        expenseId: expense.id,
        expenseDescription: expense.description,
        groupId: expense.groupId,
        isPersonal: expense.groupId === 'personal'
    };

    expense.participants.forEach(participantId => {
        if (participantId !== currentUser.id) {
            createNotification({
                userId: participantId,
                type: 'expense_deleted',
                data: notificationData,
                read: false,
                createdAt: new Date(),
            }, batch);
        }
    });

    await batch.commit();
}
