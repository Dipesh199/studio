
import type { Timestamp } from 'firebase/firestore';

export type User = {
  id: string;
  name: string;
  avatarUrl: string;
  email: string;
  contacts?: string[]; // array of user IDs
  pendingInvites?: string[]; // array of user IDs that this user has invited
};

export type Group = {
  id: string;
  name: string;
  members: string[]; // array of user IDs
};

export type Expense = {
  id: string;
  description: string;
  amount: number;
  paidById: string;
  groupId: string; // 'personal' for personal expenses
  participants: string[]; // for personal expenses or group expense members at the time of creation
  date: string | Timestamp; // ISO string for new dates, Timestamp from Firestore
  status: 'pending' | 'accepted' | 'rejected';
  // ID of the user who approved the expense (the one who didn't create it)
  approvedById?: string;
};

export type ExpenseInviteData = {
    expenseId: string;
    fromUserName: string;
    fromUserAvatar: string;
    expenseDescription: string;
    amount: number;
}

export type ContactInviteData = {
    fromUserId: string;
    fromUserName: string;
    fromUserAvatar: string;
};


export type Notification = {
    id: string;
    userId: string; // The user who should receive the notification
    type: 'expense_invite' | 'contact_invite' | 'generic'; // Add other types as needed
    data: ExpenseInviteData | ContactInviteData | { [key: string]: any };
    read: boolean;
    createdAt: string | Timestamp | Date;
}
