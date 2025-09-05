
import type { User } from '@/lib/types';
import { users as allUsers } from './data';

// In a real app, this would fetch from a database like Firestore
export const users: User[] = allUsers;
