import type { User, Group, Expense } from '@/lib/types';

export const users: User[] = [
  { id: 'user-1', name: 'You', avatarUrl: 'https://i.pravatar.cc/150?u=user-1' },
  { id: 'user-2', name: 'Jane Doe', avatarUrl: 'https://i.pravatar.cc/150?u=user-2' },
  { id: 'user-3', name: 'John Smith', avatarUrl: 'https://i.pravatar.cc/150?u=user-3' },
  { id: 'user-4', name: 'Emily White', avatarUrl: 'https://i.pravatar.cc/150?u=user-4' },
];

export const groups: Group[] = [
  {
    id: 'group-1',
    name: 'Road Trip',
    members: ['user-1', 'user-2', 'user-3'],
  },
  {
    id: 'group-2',
    name: 'Apartment',
    members: ['user-1', 'user-4'],
  },
];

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
