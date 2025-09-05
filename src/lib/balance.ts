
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
  const userBalances: { [key: string]: number } = {};

  // Initialize balances for all known users to zero
  allUsers.forEach(user => {
    userBalances[user.id] = 0;
  });

  expenses.forEach(expense => {
    // Determine participants for the expense
    let participants: string[] = [];
    if (expense.groupId === 'personal') {
      // Personal expense involves the payer and one other person
      participants = expense.participants;
    } else {
      // Group expense involves all members of the group
      const group = groups.find(g => g.id === expense.groupId);
      if (group) {
        participants = group.members;
      }
    }
    
    if (participants.length === 0) return; // Skip if no participants

    const share = expense.amount / participants.length;

    // The payer is credited the full amount
    if (userBalances[expense.paidById] !== undefined) {
      userBalances[expense.paidById] += expense.amount;
    }

    // Each participant is debited their share
    participants.forEach(memberId => {
      if (userBalances[memberId] !== undefined) {
        userBalances[memberId] -= share;
      }
    });
  });

  // Remove the current user to only calculate balances with others
  const myFinalBalance = userBalances[currentUserId];
  delete userBalances[currentUserId];

  const finalBalances: Balance[] = [];

  // Simplify the debts
  const creditors: { userId: string; amount: number }[] = [];
  const debtors: { userId: string; amount: number }[] = [];

  // Separate users into creditors (they are owed money) and debtors (they owe money) relative to the whole system
  for (const userId in userBalances) {
    if (userBalances[userId] > 0.01) {
      creditors.push({ userId, amount: userBalances[userId] });
    } else if (userBalances[userId] < -0.01) {
      debtors.push({ userId, amount: Math.abs(userBalances[userId]) });
    }
  }

  // Determine what the current user owes or is owed
  if (myFinalBalance > 0.01) { // Current user is a creditor
    debtors.forEach(debtor => {
       // In a simple model, we assume any debtor might owe the current user.
       // A more complex algorithm would trace the exact path of debt.
       // For this app, we'll show a simplified balance.
       finalBalances.push({ userId: debtor.userId, amount: debtor.amount, type: 'owesYou'})
    })
  } else if (myFinalBalance < -0.01) { // Current user is a debtor
    creditors.forEach(creditor => {
        finalBalances.push({ userId: creditor.userId, amount: creditor.amount, type: 'youOwe'})
    })
  }
  
  // This is a simplified balance calculation. For a perfectly accurate transactional balance,
  // a more complex graph-based debt simplification algorithm would be needed.
  // However, this approach gives a good overview of who owes what in the user's direct context.
  // We will refine this by just comparing the current user against everyone else.

  const simplifiedBalances: { [key: string]: number } = {};
  for (const userId in userBalances) {
      simplifiedBalances[userId] = 0;
  }
  
  expenses.forEach(expense => {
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
      } else if (members.includes(expense.paidById)) { // Someone else paid, and I am a participant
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
