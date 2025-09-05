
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
  status: 'accepted' | 'rejected';
};

export type ContactInviteData = {
    fromUserId: string;
    fromUserName: string;
    fromUserAvatar: string;
};

export type ExpenseNotificationData = {
    fromUserId: string;
    expenseId: string;
    expenseDescription: string;
    groupId?: string;
    isPersonal?: boolean;
}

export type NotificationData = ContactInviteData | ExpenseNotificationData | { fromUserId: string; [key: string]: any };


export type Notification = {
    id: string;
    userId: string; // The user who should receive the notification
    type: 'contact_invite' | 'expense_added' | 'expense_updated' | 'expense_deleted';
    data: NotificationData;
    read: boolean;
    createdAt: string | Timestamp | Date;
}
