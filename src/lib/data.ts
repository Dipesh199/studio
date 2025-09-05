
import type { Group, Expense, User } from '@/lib/types';

export const users: User[] = [
  { id: 'user-1', name: 'Alex', avatarUrl: 'https://i.pravatar.cc/150?u=user-1', email: 'alex@example.com' },
  { id: 'user-2', name: 'Mia', avatarUrl: 'https://i.pravatar.cc/150?u=user-2', email: 'mia@example.com' },
  { id: 'user-3', name: 'Leo', avatarUrl: 'https://i.pravatar.cc/150?u=user-3', email: 'leo@example.com' },
  { id: 'user-4', name: 'Zoe', avatarUrl: 'https://i.pravatar.cc/150?u=user-4', email: 'zoe@example.com' },
  { id: 'user-5', name: 'Max', avatarUrl: 'https://i.pravatar.cc/150?u=user-5', email: 'max@example.com' },
];

export const groups: Group[] = [];

export const expenses: Expense[] = [
  {
    id: 'expense-1',
    description: 'Gasoline for the trip',
    amount: 60,
    paidById: 'user-1',
    groupId: 'group-1',
    date: '2024-07-20T10:00:00Z',
  },
  {
    id: 'expense-2',
    description: 'Groceries',
    amount: 120,
    paidById: 'user-2',
    groupId: 'group-1',
    date: '2024-07-20T12:30:00Z',
  },
  {
    id: 'expense-3',
    description: 'Dinner at a fancy restaurant',
    amount: 150,
    paidById: 'user-3',
    groupId: 'group-1',
    date: '2024-07-20T19:00:00Z',
  },
  {
    id: 'expense-4',
    description: 'Snacks',
    amount: 30,
    paidById: 'user-1',
    groupId: 'group-1',
    date: '2024-07-21T15:00:00Z',
  },
  {
    id: 'expense-5',
    description: 'Rent for August',
    amount: 1200,
    paidById: 'user-4',
    groupId: 'group-2',
    date: '2024-08-01T09:00:00Z',
  },
  {
    id: 'expense-6',
    description: 'Internet Bill',
    amount: 80,
    paidById: 'user-1',
    groupId: 'group-2',
    date: '2024-08-05T11:00:00Z',
  },
];

// In a real app, this would be your Firebase user ID
export const getCurrentUserId = () => 'user-1';
