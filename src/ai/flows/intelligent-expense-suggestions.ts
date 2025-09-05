// The AI flow suggests expense categories and amounts based on the expense description.

'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestionInputSchema = z.object({
  description: z.string().describe('The description of the expense.'),
});
export type SuggestionInput = z.infer<typeof SuggestionInputSchema>;

const SuggestionOutputSchema = z.object({
  category: z.string().describe('Suggested category for the expense.'),
  amount: z.number().describe('Suggested amount for the expense.'),
});
export type SuggestionOutput = z.infer<typeof SuggestionOutputSchema>;

export async function suggestExpense(input: SuggestionInput): Promise<SuggestionOutput> {
  return suggestExpenseFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestionPrompt',
  input: {schema: SuggestionInputSchema},
  output: {schema: SuggestionOutputSchema},
  prompt: `Based on the description provided, suggest an appropriate expense category and amount.

Description: {{{description}}}

Category: 
Amount: `,
});

const suggestExpenseFlow = ai.defineFlow(
  {
    name: 'suggestExpenseFlow',
    inputSchema: SuggestionInputSchema,
    outputSchema: SuggestionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
