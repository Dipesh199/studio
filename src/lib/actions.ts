
'use server';

import { suggestExpense, type SuggestionInput } from '@/ai/flows/intelligent-expense-suggestions';
import { createNotification } from './notifications';
import type { User } from './types';
import { addPendingInvite, acceptContactInvite } from './users';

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

export async function sendContactRequest(fromUser: User, toUser: User) {
  try {
    // Create a notification for the invited user
    await createNotification({
      userId: toUser.id,
      type: 'contact_invite',
      data: {
        fromUserId: fromUser.id,
        fromUserName: fromUser.name,
        fromUserAvatar: fromUser.avatarUrl,
      },
      read: false,
      createdAt: new Date(),
    });

    // Add the invited user to the sender's pending list
    await addPendingInvite(fromUser.id, toUser.id);

  } catch(error) {
    console.error("Error sending contact request:", error);
    throw new Error("Failed to send contact request.");
  }
}


export async function handleContactRequest(notificationId: string, fromUserId: string, toUserId: string, action: 'accept' | 'decline') {
    if (action === 'accept') {
        try {
            await acceptContactInvite(fromUserId, toUserId);
            // You might want to remove the pending invite from the user's document here
        } catch (error) {
            console.error("Error accepting contact invite:", error);
            throw new Error("Failed to accept invite.");
        }
    }
    // Whether accepted or declined, we can consider the notification handled.
    // In a real app, you might want to delete the notification or mark it as processed.
}
