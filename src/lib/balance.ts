
import type { Expense, User } from '@/lib/types';
import { groups } from './data';

type Balance = {
  userId: string;
  amount: number;
  type: 'youOwe' | 'owesYou';
};

export function calculateBalances(currentUserId: string, expenses: Expense[], allUsers: User[]): Balance[] {
  const userBalances: { [key: string]: number } = {};

  // Initialize balances for all users involved in any group or expense
  const allInvolvedUserIds = new Set<string>([currentUserId]);
  expenses.forEach(expense => {
    allInvolvedUserIds.add(expense.paidById);
    if (expense.groupId) {
      const group = groups.find(g => g.id === expense.groupId);
      group?.members.forEach(m => allInvolvedUserIds.add(m));
    }
  });
  allUsers.forEach(u => allInvolvedUserIds.add(u.id));

  allInvolvedUserIds.forEach(userId => {
    userBalances[userId] = 0;
  });

  expenses.forEach(expense => {
    let participants: string[] = [];
    if (expense.groupId) {
       const group = groups.find(g => g.id === expense.groupId);
       if(group) {
          participants = group.members;
       }
    } else {
      // This is a personal expense, logic might need adjustment based on how they are stored
      // For now, assuming it's split between payer and one other person if not in a group
      // This part of logic would need to be fleshed out.
    }

    if(participants.length === 0) return;

    const share = expense.amount / participants.length;

    // The payer gets credited the full amount
    userBalances[expense.paidById] = (userBalances[expense.paidById] || 0) + expense.amount;
    
    // Each participant is debited their share
    participants.forEach(memberId => {
      userBalances[memberId] = (userBalances[memberId] || 0) - share;
    });
  });

  const finalBalances: Balance[] = [];
  const myBalance = userBalances[currentUserId];

  if (Math.abs(myBalance) < 0.01) return []; // all settled up

  if (myBalance > 0) { // I am owed money
    let owedAmount = myBalance;
    for (const userId in userBalances) {
      if (userBalances[userId] < 0) {
        const amount = Math.min(owedAmount, Math.abs(userBalances[userId]));
        if(amount > 0.01) {
          finalBalances.push({ userId: userId, amount: amount, type: 'owesYou' });
          owedAmount -= amount;
        }
      }
    }
  } else { // I owe money
    let iOwe = Math.abs(myBalance);
    for (const userId in userBalances) {
        if (userBalances[userId] > 0) {
            const amount = Math.min(iOwe, userBalances[userId]);
            if(amount > 0.01) {
              finalBalances.push({ userId: userId, amount: amount, type: 'youOwe' });
              iOwe -= amount;
            }
        }
    }
  }

  return finalBalances.filter(b => b.userId !== currentUserId);
}
