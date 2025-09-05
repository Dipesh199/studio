import type { Expense, User } from '@/lib/types';

type Balance = {
  userId: string;
  amount: number;
  type: 'youOwe' | 'owesYou';
};

export function calculateBalances(currentUserId: string, expenses: Expense[], allUsers: User[]): Balance[] {
  const userBalances: { [key: string]: number } = {};
  allUsers.forEach(user => userBalances[user.id] = 0);

  expenses.forEach(expense => {
    // Assuming equal split for all expenses among all group members for simplicity
    const groupMembers = allUsers.filter(u => u.id !== 'user-1'); // Simplified logic
    const allInvolved = [allUsers.find(u => u.id === expense.paidById)!, ...groupMembers].filter((v,i,a)=>a.findIndex(t=>(t.id === v.id))===i);
    const share = expense.amount / allInvolved.length;
    
    userBalances[expense.paidById] += expense.amount;
    allInvolved.forEach(member => {
      userBalances[member.id] -= share;
    });
  });

  const simplifiedDebts: Balance[] = [];
  const debtors = Object.entries(userBalances).filter(([_, amount]) => amount < 0).map(([userId, amount]) => ({ userId, amount }));
  const creditors = Object.entries(userBalances).filter(([_, amount]) => amount > 0).map(([userId, amount]) => ({ userId, amount }));
  
  // This is a simplified view focusing on the current user's perspective
  Object.entries(userBalances).forEach(([userId, amount]) => {
    if (userId === currentUserId || Math.abs(amount) < 0.01) {
      return;
    }

    // A positive balance for another user means the current user might owe them
    // A negative balance for another user means they might owe the current user
    // This simplification is not perfect but works for a basic overview
    const currentUserBalance = userBalances[currentUserId];
    
    // Simplified logic: If I am a net creditor, others' negative balances are debts to me.
    // If I am a net debtor, others' positive balances are who I owe.
    if (currentUserBalance > 0 && amount < 0) {
      simplifiedDebts.push({ userId, amount: Math.min(Math.abs(amount), currentUserBalance / (creditors.length-1)), type: 'owesYou' });
    } else if (currentUserBalance < 0 && amount > 0) {
      simplifiedDebts.push({ userId, amount: Math.min(amount, Math.abs(currentUserBalance) / debtors.length), type: 'youOwe' });
    }
  });

  // Fallback for when current user is neutral but debts exist
  if (simplifiedDebts.length === 0 && Math.abs(userBalances[currentUserId]) < 0.01) {
    creditors.forEach(creditor => {
        if (creditor.userId !== currentUserId) {
            debtors.forEach(debtor => {
                if(debtor.userId === currentUserId) {
                    const amount = Math.min(creditor.amount, Math.abs(debtor.amount));
                    if (amount > 0.01) {
                        simplifiedDebts.push({ userId: creditor.userId, amount, type: 'youOwe' });
                    }
                }
            })
        }
    });
     debtors.forEach(debtor => {
        if (debtor.userId !== currentUserId) {
            creditors.forEach(creditor => {
                if (creditor.userId === currentUserId) {
                    const amount = Math.min(Math.abs(debtor.amount), creditor.amount);
                    if (amount > 0.01) {
                        simplifiedDebts.push({ userId: debtor.userId, amount, type: 'owesYou' });
                    }
                }
            })
        }
    })
  }

  // A more direct calculation for the current user
  const finalBalances: Balance[] = [];
  const myBalance = userBalances[currentUserId];

  if (Math.abs(myBalance) < 0.01) return []; // all settled up

  if (myBalance > 0) { // I am owed money
    let owedAmount = myBalance;
    for (const user in userBalances) {
      if (userBalances[user] < 0) {
        const amount = Math.min(owedAmount, Math.abs(userBalances[user]));
        if(amount > 0.01) {
          finalBalances.push({ userId: user, amount: amount, type: 'owesYou' });
          owedAmount -= amount;
        }
      }
    }
  } else { // I owe money
    let iOwe = Math.abs(myBalance);
    for (const user in userBalances) {
        if (userBalances[user] > 0) {
            const amount = Math.min(iOwe, userBalances[user]);
            if(amount > 0.01) {
              finalBalances.push({ userId: user, amount: amount, type: 'youOwe' });
              iOwe -= amount;
            }
        }
    }
  }

  return finalBalances.filter(b => b.userId !== currentUserId);
}
