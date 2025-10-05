'use server';

/**
 * @fileOverview An AI agent that suggests next steps for application development.
 *
 * - suggestNextSteps - A function that takes the current app description and suggests next steps.
 * - SuggestNextStepsInput - The input type for the suggestNextSteps function.
 * - SuggestNextStepsOutput - The return type for the suggestNextSteps function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

const SuggestNextStepsInputSchema = z.object({
  appDescription: z
    .string()
    .describe('The current description of the full-stack application.'),
  userPreferences: z.string().optional().describe('Optional user preferences or specific requests.'),
});
export type SuggestNextStepsInput = z.infer<typeof SuggestNextStepsInputSchema>;

const SuggestNextStepsOutputSchema = z.object({
  nextSteps: z
    .array(z.string())
    .describe('An array of suggested next steps for the application development.'),
  reasoning: z
    .string()
    .describe('A brief explanation of why these steps are recommended.'),
});
export type SuggestNextStepsOutput = z.infer<typeof SuggestNextStepsOutputSchema>;

export async function suggestNextSteps(input: SuggestNextStepsInput): Promise<SuggestNextStepsOutput> {
  return suggestNextStepsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestNextStepsPrompt',
  input: {schema: SuggestNextStepsInputSchema},
  output: {schema: SuggestNextStepsOutputSchema},
  prompt: `You are an AI web development agent that suggests the next steps to the user, based on what the app currently does.

Given the following description of the current application:

{{{appDescription}}}

And considering any specific user preferences:

{{#if userPreferences}}
{{{userPreferences}}}
{{else}}
None specified.
{{/if}}

Suggest a few possible next steps or features that the user could implement to improve the application. Explain your reasoning for each suggestion.

Format your response as a JSON object with "nextSteps" and "reasoning" fields.  The "nextSteps" field should be an array of strings, and the "reasoning" field should be a single string explaining the suggestions. The suggestions should be relatively broad (e.g. "Implement user authentication"), rather than specific implementation details.
`,
});

const suggestNextStepsFlow = ai.defineFlow(
  {
    name: 'suggestNextStepsFlow',
    inputSchema: SuggestNextStepsInputSchema,
    outputSchema: SuggestNextStepsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
