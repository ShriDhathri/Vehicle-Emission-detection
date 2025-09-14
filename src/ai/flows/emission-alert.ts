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
import { analyzeAnomaly } from '@/lib/ml';

const ShouldSendAlertInputSchema = z.object({
  co2Level: z.number().describe('The current CO2 level.'),
  temperature: z.number().describe('The current temperature.'),
  gasLevel: z.number().describe('The current gas level.'),
  historicalData: z.string().describe('Historical emission data as a JSON string.'),
  threshold: z.number().describe('The threshold for sending an alert.'),
  phoneNumber: z.string().optional().describe('The phone number to send the alert to.'),
});
export type ShouldSendAlertInput = z.infer<typeof ShouldSendAlertInputSchema>;

// Add zScore to the output schema
const ShouldSendAlertOutputSchema = z.object({
  shouldSendAlert: z.boolean().describe('Whether an alert should be sent.'),
  reason: z.string().describe('The reason for sending or not sending the alert.'),
  rootCause: z.string().optional().describe('The potential root cause of the high emission level.'),
  zScore: z.number().optional().nullable().describe('The calculated Z-score for the current CO2 level.'),
});
export type ShouldSendAlertOutput = z.infer<typeof ShouldSendAlertOutputSchema>;

// Define a new internal schema for the prompt that includes our Z-score analysis
const InternalPromptInputSchema = ShouldSendAlertInputSchema.extend({
    zScoreAnalysis: z.object({
        zScore: z.number().nullable(),
        isAnomaly: z.boolean(),
    }).describe('The result of a statistical Z-score anomaly detection test.')
});

export async function shouldSendAlert(input: ShouldSendAlertInput): Promise<ShouldSendAlertOutput> {
  return shouldSendAlertFlow(input);
}

const prompt = ai.definePrompt({
  name: 'shouldSendAlertPrompt',
  input: {schema: InternalPromptInputSchema},
  output: {schema: ShouldSendAlertOutputSchema.omit({ zScore: true })}, // The LLM doesn't need to return the zScore
  prompt: `You are an expert system for diagnosing vehicle emission problems.

  You will receive current emission data, historical data, a CO2 alert threshold, and the results of a statistical anomaly detection test (Z-score).

  Your tasks are:
  1. Analyze all the data to decide if an alert should be sent. An alert is required if the current CO2 level exceeds the predefined threshold OR if the Z-score analysis indicates a significant anomaly. Use the Z-score as a strong indicator of unusual behavior.
  2. If an alert is required, perform a root cause analysis. Based on the relationship between CO2, temperature, and gas levels, determine a potential root cause. For example, high CO2 with normal temperature could indicate an inefficient fuel burn, while high CO2 with high temperature could suggest an overheating issue.
  3. Provide a clear reason for your decision, referencing both the threshold and the Z-score analysis if relevant.

  Current CO2 Level: {{{co2Level}}}
  Temperature: {{{temperature}}}
  Gas Level: {{{gasLevel}}}
  Historical Data: {{{historicalData}}}
  Threshold: {{{threshold}}}
  Z-Score Analysis: Z-Score of {{{zScoreAnalysis.zScore}}} (Is Anomaly: {{{zScoreAnalysis.isAnomaly}}})
  
  {{#if phoneNumber}}
  The user has provided a phone number {{phoneNumber}} for context, but you do not need to send an SMS.
  {{/if}}

  Based on all this information, determine if an alert should be sent and provide a root cause if applicable.
`,
});

const shouldSendAlertFlow = ai.defineFlow(
  {
    name: 'shouldSendAlertFlow',
    inputSchema: ShouldSendAlertInputSchema,
    outputSchema: ShouldSendAlertOutputSchema,
  },
  async input => {
    let parsedHistoricalData;
    try {
      parsedHistoricalData = JSON.parse(input.historicalData);
      if (!Array.isArray(parsedHistoricalData)) {
          throw new Error("Historical data is not an array.");
      }
    } catch (e) {
      return {
        shouldSendAlert: false,
        reason: `Invalid historical data: ${e}`,
        zScore: null,
      };
    }

    // Perform the Z-score analysis
    const zScoreAnalysis = analyzeAnomaly(parsedHistoricalData, input.co2Level);

    // Create the input for the LLM prompt, including the Z-score result
    const promptInput = {
        ...input,
        zScoreAnalysis
    };

    const {output} = await prompt(promptInput);

    // Add the calculated zScore to the final output
    const finalOutput = {
        ...output!,
        zScore: zScoreAnalysis.zScore,
    };
    
    if (finalOutput?.shouldSendAlert) {
        const recipientEmail = process.env.ALERT_RECIPIENT_EMAIL;
        if (recipientEmail) {
            try {
                await sendEmail({
                    to: recipientEmail,
                    subject: 'High Emission Alert from EcoTrack',
                    text: `An emission alert has been triggered. Reason: ${finalOutput.reason}. Potential Root Cause: ${finalOutput.rootCause || 'Not determined'}`,
                    html: `
                        <h1>EcoTrack High Emission Alert</h1>
                        <p>An emission alert has been triggered for your vehicle.</p>
                        <p><b>Reason:</b> ${finalOutput.reason}</p>
                        <p><b>Potential Root Cause:</b> ${finalOutput.rootCause || 'Not determined'}</p>
                        <p><b>Current CO2 Level:</b> ${input.co2Level} ppm</p>
                        <p><b>Z-Score:</b> ${zScoreAnalysis.zScore?.toFixed(2) ?? 'N/A'}</p>
                        <p>Please check your vehicle's emission system.</p>
                    `,
                });
            } catch (emailError) {
                console.error("Failed to send email alert:", emailError);
                // Optionally modify the reason to indicate email failure
                return {
                    ...finalOutput,
                    reason: `${finalOutput.reason} (But failed to send email notification.)`
                }
            }
        } else {
            console.warn("ALERT_RECIPIENT_EMAIL not set. Skipping email notification.");
        }
    }

    return finalOutput;
  }
);
