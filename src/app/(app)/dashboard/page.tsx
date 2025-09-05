import Image from 'next/image';
import { PageHeader } from '@/components/page-header';
import AddExpenseDialog from '@/components/add-expense-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { users, groups, expenses } from '@/lib/data';
import { calculateBalances } from '@/lib/balance';
import type { User } from '@/lib/types';
import { CircleDollarSign, Scale } from 'lucide-react';
import SettleUpDialog from '@/components/settle-up-dialog';
import { SidebarTrigger } from '@/components/ui/sidebar';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export default function DashboardPage() {
  const currentUser = users.find((u) => u.id === 'user-1') as User;
  const allBalances = calculateBalances('user-1', expenses, users);
  
  const totalOwedToYou = allBalances.reduce((acc, b) => (b.type === 'owesYou' ? acc + b.amount : acc), 0);
  const totalYouOwe = allBalances.reduce((acc, b) => (b.type === 'youOwe' ? acc + b.amount : acc), 0);
  const netBalance = totalOwedToYou - totalYouOwe;

  const recentExpenses = [...expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <PageHeader title="Dashboard">
        <SidebarTrigger className="hidden md:flex" />
        <AddExpenseDialog trigger={<Button>Add Expense</Button>} />
      </PageHeader>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Balance</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(netBalance)}
            </div>
            <p className="text-xs text-muted-foreground">
              {netBalance >= 0 ? 'You are owed this amount in total' : 'You owe this amount in total'}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
            <CardHeader>
                <CardTitle>Balance Summary</CardTitle>
            </CardHeader>
            <CardContent>
                {allBalances.length === 0 ? (
                    <p className="text-sm text-muted-foreground">You are all settled up!</p>
                ) : (
                    <ul className="space-y-4">
                        {allBalances.map(balance => {
                            const otherUser = users.find(u => u.id === balance.userId);
                            if (!otherUser) return null;
                            return (
                                <li key={balance.userId} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <Image src={otherUser.avatarUrl} alt={otherUser.name} width={40} height={40} className="rounded-full" data-ai-hint="person avatar" />
                                        <div>
                                            <p className="font-medium">{otherUser.name}</p>
                                            <p className={`text-sm ${balance.type === 'owesYou' ? 'text-green-600' : 'text-red-600'}`}>
                                                {balance.type === 'owesYou' ? `owes you ${formatCurrency(balance.amount)}` : `you owe ${formatCurrency(balance.amount)}`}
                                            </p>
                                        </div>
                                    </div>
                                    <SettleUpDialog 
                                        currentUser={currentUser}
                                        otherUser={otherUser}
                                        amount={balance.amount}
                                        type={balance.type}
                                    />
                                </li>
                            )
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>

        <Card className="md:col-span-2 lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {recentExpenses.map((expense) => {
                const payer = users.find((u) => u.id === expense.paidById);
                const group = groups.find((g) => g.id === expense.groupId);
                return (
                  <li key={expense.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                        <CircleDollarSign className="h-5 w-5 text-secondary-foreground" />
                      </div>
                      <div>
                        <p className="font-medium">{expense.description}</p>
                        <p className="text-sm text-muted-foreground">
                          {payer?.name} paid for {group?.name}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                        <p className="font-medium">{formatCurrency(expense.amount)}</p>
                        <p className="text-sm text-muted-foreground">{new Date(expense.date).toLocaleDateString()}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
