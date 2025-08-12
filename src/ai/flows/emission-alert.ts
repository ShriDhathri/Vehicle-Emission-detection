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
import {z} from 'genkit';
import { sendEmail } from '@/services/email';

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
  The user has provided a phone number {{phoneNumber}} for context, but you do not need to send an SMS.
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
        const recipientEmail = process.env.ALERT_RECIPIENT_EMAIL;
        if (recipientEmail) {
            try {
                await sendEmail({
                    to: recipientEmail,
                    subject: 'High Emission Alert from EcoTrack',
                    text: `An emission alert has been triggered. Reason: ${output.reason}`,
                    html: `
                        <h1>EcoTrack High Emission Alert</h1>
                        <p>An emission alert has been triggered for your vehicle.</p>
                        <p><b>Reason:</b> ${output.reason}</p>
                        <p><b>Current CO2 Level:</b> ${input.co2Level} ppm</p>
                        <p>Please check your vehicle's emission system.</p>
                    `,
                });
            } catch (emailError) {
                console.error("Failed to send email alert:", emailError);
                // Optionally modify the reason to indicate email failure
                return {
                    ...output,
                    reason: `${output.reason} (But failed to send email notification.)`
                }
            }
        } else {
            console.warn("ALERT_RECIPIENT_EMAIL not set. Skipping email notification.");
        }
    }

    return output!;
  }
);
