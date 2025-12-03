'use server';

/**
 * @fileOverview A flow to determine if an emission alert should be sent and perform root cause analysis with maintenance advice.
 *
 * - shouldSendAlert - A function that determines whether to send an emission alert.
 * - ShouldSendAlertInput - The input type for the shouldSendAlert function.
 * - ShouldSendAlertOutput - The return type for the shouldSendAlert function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { sendEmail } from '@/services/email';
import { analyzeAnomaly } from '@/lib/ml';

const ShouldSendAlertInputSchema = z.object({
  co2Level: z.number().describe('The current CO2 level.'),
  temperature: z.number().describe('The current temperature.'),
  gasLevel: z.number().describe('The current gas level.'),
  historicalData: z
    .string()
    .describe('Historical emission data as a JSON string.'),
  threshold: z.number().describe('The threshold for sending an alert.'),
  phoneNumber: z
    .string()
    .optional()
    .describe('The phone number to send the alert to.'),
});
export type ShouldSendAlertInput = z.infer<typeof ShouldSendAlertInputSchema>;

const ShouldSendAlertOutputSchema = z.object({
  shouldSendAlert: z.boolean().describe('Whether an alert should be sent.'),
  reason: z.string().describe('The reason for sending or not sending the alert.'),
  rootCause: z.string().optional().describe('The potential root cause of the high emission level, including maintenance suggestions.'),
  zScore: z
    .number()
    .optional()
    .nullable()
    .describe('The calculated Z-score for the current CO2 level.'),
});
export type ShouldSendAlertOutput = z.infer<typeof ShouldSendAlertOutputSchema>;

const InternalPromptInputSchema = ShouldSendAlertInputSchema.extend({
  zScoreAnalysis: z
    .object({
      zScore: z.number().nullable(),
      isAnomaly: z.boolean(),
    })
    .describe('The result of a statistical Z-score anomaly detection test.'),
});

export async function shouldSendAlert(
  input: ShouldSendAlertInput
): Promise<ShouldSendAlertOutput> {
  return shouldSendAlertFlow(input);
}

const prompt = ai.definePrompt({
  name: 'shouldSendAlertPrompt',
  input: { schema: InternalPromptInputSchema },
  output: { schema: ShouldSendAlertOutputSchema.omit({ zScore: true }) },
  prompt: `You are an expert system for diagnosing vehicle emission problems and providing actionable maintenance advice.

  You will receive current emission data, historical data, a CO2 alert threshold, and the results of a statistical anomaly detection test (Z-score).

  Your tasks are:
  1.  Analyze all the data to decide if an alert should be sent. An alert is required if the current CO2 level exceeds the predefined threshold OR if the Z-score analysis indicates a significant anomaly. Use the Z-score as a strong indicator of unusual behavior.
  2.  If an alert is required, perform a root cause analysis and provide **predictive maintenance suggestions**. Based on the relationship between CO2, temperature, and gas levels, determine a potential root cause and suggest specific parts to check.
      *   **High CO2, High Temp**: Suggests an overheating engine or a failing catalytic converter. Advise checking the cooling system, exhaust manifold, and catalytic converter.
      *   **High CO2, Normal Temp**: Suggests inefficient fuel combustion. Advise checking the O2 sensors, spark plugs, and air filter.
      *   **High CO2, High Gas Levels**: Suggests a rich fuel mixture or a leak. Advise checking fuel injectors and the EVAP system.
  3.  Provide a clear reason for your decision, referencing both the threshold and the Z-score analysis if relevant.
  4.  The final output for the root cause should be a concise, practical recommendation for the user.

  Current CO2 Level: {{{co2Level}}}
  Temperature: {{{temperature}}}
  Gas Level: {{{gasLevel}}}
  Historical Data: {{{historicalData}}}
  Threshold: {{{threshold}}}
  Z-Score Analysis: Z-Score of {{{zScoreAnalysis.zScore}}} (Is Anomaly: {{{zScoreAnalysis.isAnomaly}}})

  {{#if phoneNumber}}
  The user has provided a phone number {{phoneNumber}} for context, but you do not need to send an SMS.
  {{/if}}

  Based on all this information, determine if an alert should be sent and provide a root cause and maintenance advice if applicable.
`,
});

const shouldSendAlertFlow = ai.defineFlow(
  {
    name: 'shouldSendAlertFlow',
    inputSchema: ShouldSendAlertInputSchema,
    outputSchema: ShouldSendAlertOutputSchema,
  },
  async (input) => {
    let parsedHistoricalData;
    try {
      parsedHistoricalData = JSON.parse(input.historicalData);
      if (!Array.isArray(parsedHistoricalData)) {
        throw new Error('Historical data is not an array.');
      }
    } catch (e) {
      return {
        shouldSendAlert: false,
        reason: `Invalid historical data: ${e}`,
        zScore: null,
      };
    }

    const zScoreAnalysis = analyzeAnomaly(parsedHistoricalData, input.co2Level);

    const promptInput = {
      ...input,
      zScoreAnalysis,
    };

    const { output } = await prompt(promptInput);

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
            text: `An emission alert has been triggered. Reason: ${
              finalOutput.reason
            }. Potential Root Cause: ${
              finalOutput.rootCause || 'Not determined'
            }`,
            html: `
                        <h1>EcoTrack High Emission Alert</h1>
                        <p>An emission alert has been triggered for your vehicle.</p>
                        <p><b>Reason:</b> ${finalOutput.reason}</p>
                        <p><b>Maintenance Suggestion:</b> ${
                          finalOutput.rootCause || 'Not determined'
                        }</p>
                        <p><b>Current CO2 Level:</b> ${input.co2Level} ppm</p>
                        <p><b>Z-Score:</b> ${
                          zScoreAnalysis.zScore?.toFixed(2) ?? 'N/A'
                        }</p>
                        <p>Please check your vehicle's emission system.</p>
                    `,
          });
        } catch (emailError) {
          console.error('Failed to send email alert:', emailError);
          return {
            ...finalOutput,
            reason: `${finalOutput.reason} (But failed to send email notification.)`,
          };
        }
      } else {
        console.warn(
          'ALERT_RECIPIENT_EMAIL not set. Skipping email notification.'
        );
      }
    }

    return finalOutput;
  }
);
