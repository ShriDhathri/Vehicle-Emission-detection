// emission-alert.ts
'use server';

/**
 * @fileOverview A flow to determine if an emission alert should be sent and perform root cause analysis.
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
  rootCause: z.string().optional().describe('The potential root cause of the high emission level.'),
});
export type ShouldSendAlertOutput = z.infer<typeof ShouldSendAlertOutputSchema>;

export async function shouldSendAlert(input: ShouldSendAlertInput): Promise<ShouldSendAlertOutput> {
  return shouldSendAlertFlow(input);
}

const prompt = ai.definePrompt({
  name: 'shouldSendAlertPrompt',
  input: {schema: ShouldSendAlertInputSchema},
  output: {schema: ShouldSendAlertOutputSchema},
  prompt: `You are an expert system for diagnosing vehicle emission problems.

  You will receive current emission data (CO2 level, temperature, gas level), historical data, and a CO2 alert threshold.
  Your tasks are:
  1. Analyze the data to decide if an alert should be sent. An alert is required if the current CO2 level exceeds the predefined threshold.
  2. If an alert is required, perform a root cause analysis. Based on the relationship between CO2, temperature, and gas levels, determine a potential root cause for the high emissions. For example, high CO2 with normal temperature could indicate an inefficient fuel burn, while high CO2 with high temperature could suggest an overheating issue or catalytic converter problem.
  3. Provide a clear reason for your decision.

  Current CO2 Level: {{{co2Level}}}
  Temperature: {{{temperature}}}
  Gas Level: {{{gasLevel}}}
  Historical Data: {{{historicalData}}}
  Threshold: {{{threshold}}}
  {{#if phoneNumber}}
  The user has provided a phone number {{phoneNumber}} for context, but you do not need to send an SMS.
  {{/if}}

  Based on this information, determine if an alert should be sent and provide a root cause if applicable.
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
                    text: `An emission alert has been triggered. Reason: ${output.reason}. Potential Root Cause: ${output.rootCause || 'Not determined'}`,
                    html: `
                        <h1>EcoTrack High Emission Alert</h1>
                        <p>An emission alert has been triggered for your vehicle.</p>
                        <p><b>Reason:</b> ${output.reason}</p>
                        <p><b>Potential Root Cause:</b> ${output.rootCause || 'Not determined'}</p>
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
