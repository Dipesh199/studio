
import type { Expense, User, Group } from '@/lib/types';

type Balance = {
  userId: string;
  amount: number;
  type: 'youOwe' | 'owesYou';
};

export function calculateBalances(
  currentUserId: string,
  expenses: Expense[],
  allUsers: User[],
  groups: Group[]
): Balance[] {
  const simplifiedBalances: { [key: string]: number } = {};
  
  // Initialize balances for all users to ensure everyone is considered.
  allUsers.forEach(user => {
      if (user.id !== currentUserId) {
          simplifiedBalances[user.id] = 0;
      }
  });

  const acceptedExpenses = expenses.filter(e => e.status === 'accepted');

  acceptedExpenses.forEach(expense => {
      const isPersonal = expense.groupId === 'personal';
      const members = isPersonal ? expense.participants : groups.find(g => g.id === expense.groupId)?.members;
      
      if (!members || members.length === 0 || !members.includes(currentUserId)) return;
      
      const share = expense.amount / members.length;

      if(expense.paidById === currentUserId) { // I paid
          members.forEach(memberId => {
              if(memberId !== currentUserId) {
                  simplifiedBalances[memberId] = (simplifiedBalances[memberId] || 0) + share;
              }
          })
      } else if (members.includes(expense.paidById) && members.includes(currentUserId)) { // Someone else paid, and I am a participant
          simplifiedBalances[expense.paidById] = (simplifiedBalances[expense.paidById] || 0) - share;
      }
  });

  return Object.entries(simplifiedBalances)
        .map(([userId, amount]) => {
            if (Math.abs(amount) < 0.01) return null;
            return {
                userId,
                amount: Math.abs(amount),
                type: amount > 0 ? 'owesYou' : 'youOwe',
            };
        })
        .filter((b): b is Balance => b !== null);
}
