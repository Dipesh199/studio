export type User = {
  id: string;
  name: string;
  avatarUrl: string;
  email: string;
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
  groupId: string;
  date: string; // ISO string
};
