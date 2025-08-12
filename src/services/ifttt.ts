/**
 * @fileOverview A service to interact with IFTTT webhooks.
 */

'use server';

import {z} from 'zod';

const IftttWebhookPayloadSchema = z.object({
  value1: z.string().optional(),
  value2: z.string().optional(),
  value3: z.string().optional(),
});

type IftttWebhookPayload = z.infer<typeof IftttWebhookPayloadSchema>;

/**
 * Triggers an IFTTT webhook.
 * The IFTTT webhook URL must be set as an environment variable `IFTTT_WEBHOOK_URL`.
 *
 * @param {IftttWebhookPayload} payload - The data to send with the webhook.
 * @throws {Error} If the IFTTT_WEBHOOK_URL is not set or if the fetch request fails.
 */
export async function triggerIftttWebhook(
  payload: IftttWebhookPayload
): Promise<void> {
  const webhookUrl = process.env.IFTTT_WEBHOOK_URL;

  if (!webhookUrl) {
    throw new Error(
      'IFTTT_WEBHOOK_URL is not set in environment variables.'
    );
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const responseBody = await response.text();
      throw new Error(
        `IFTTT webhook request failed with status ${response.status}: ${responseBody}`
      );
    }

    console.log('IFTTT webhook triggered successfully.');
  } catch (error) {
    console.error('Error triggering IFTTT webhook:', error);
    throw error;
  }
}
