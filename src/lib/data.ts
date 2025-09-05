
import type { Group, Expense, User } from '@/lib/types';

export const groups: Group[] = [];

export const expenses: Expense[] = [];

// In a real app, this would be your Firebase user ID
export const getCurrentUserId = () => 'user-1';
