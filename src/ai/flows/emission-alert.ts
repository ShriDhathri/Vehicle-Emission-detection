// emission-alert.ts
'use server';

/**
 * @fileOverview A flow to determine if an emission alert should be sent based on historical data.
 *
 * - shouldSendAlert - A function that determines whether to send an emission alert.
 * - ShouldSendAlertInput - The input type for the shouldSendAlert function.
 * - ShouldSendAlertOutput - The return type for the shouldSendAlert function.
 */

import {ai} from '@/ai/genkit';
import {triggerIftttWebhook} from '@/services/ifttt';
import {z} from 'genkit';

const ShouldSendAlertInputSchema = z.object({
  co2Level: z.number().describe('The current CO2 level.'),
  temperature: z.number().describe('The current temperature.'),
  gasLevel: z.number().describe('The current gas level.'),
  historicalData: z.string().describe('Historical emission data as a JSON string.'),
  threshold: z.number().describe('The threshold for sending an alert.'),
  phoneNumber: z.string().optional().describe('The phone number to send the alert to.'),
});
export type ShouldSendAlertInput = z.infer<typeof ShouldSendAlertInputSchema>;

const ShouldSendAlertOutputSchema = z.object({
  shouldSendAlert: z.boolean().describe('Whether an alert should be sent.'),
  reason: z.string().describe('The reason for sending or not sending the alert.'),
});
export type ShouldSendAlertOutput = z.infer<typeof ShouldSendAlertOutputSchema>;

export async function shouldSendAlert(input: ShouldSendAlertInput): Promise<ShouldSendAlertOutput> {
  return shouldSendAlertFlow(input);
}

const prompt = ai.definePrompt({
  name: 'shouldSendAlertPrompt',
  input: {schema: ShouldSendAlertInputSchema},
  output: {schema: ShouldSendAlertOutputSchema},
  prompt: `You are an expert system for determining when to send vehicle emission alerts.

  You will receive current emission data (CO2 level, temperature and gas level) and historical data.
  Your task is to analyze this data and decide whether an alert should be sent if the current CO2 levels exceed a predefined threshold, potentially preventing environmental damage.
  Consider historical trends when making the determination.

  Current CO2 Level: {{{co2Level}}}
  Temperature: {{{temperature}}}
  Gas Level: {{{gasLevel}}}
  Historical Data: {{{historicalData}}}
  Threshold: {{{threshold}}}
  {{#if phoneNumber}}
  The user has requested an SMS alert to be sent to {{phoneNumber}} if an alert is needed.
  {{/if}}

  Based on this information, determine if an alert should be sent.
`,
});

const shouldSendAlertFlow = ai.defineFlow(
  {
    name: 'shouldSendAlertFlow',
    inputSchema: ShouldSendAlertInputSchema,
    outputSchema: ShouldSendAlertOutputSchema,
  },
  async input => {
    try {
      JSON.parse(input.historicalData);
    } catch (e) {
      return {
        shouldSendAlert: false,
        reason: `Invalid historical data: ${e}`,
      };
    }

    const {output} = await prompt(input);

    if (output?.shouldSendAlert) {
      try {
        await triggerIftttWebhook({
          value1: output.reason,
          value2: `CO2 Level: ${input.co2Level} ppm`,
        });
      } catch (error) {
        console.error('Failed to trigger IFTTT webhook:', error);
        // We don't want to block the response to the user if IFTTT fails,
        // so we'll just log the error. The original reason will still be returned.
        return {
          shouldSendAlert: output.shouldSendAlert,
          reason: `${output.reason} (But failed to send notification)`,
        };
      }
    }

    return output!;
  }
);
