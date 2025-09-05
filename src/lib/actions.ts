'use server';

import { suggestExpense, type SuggestionInput } from '@/ai/flows/intelligent-expense-suggestions';

export async function getExpenseSuggestion(input: SuggestionInput) {
  try {
    const suggestion = await suggestExpense(input);
    return suggestion;
  } catch (error) {
    console.error('Error getting expense suggestion:', error);
    // In a real app, you'd want more robust error handling
    return null;
  }
}
