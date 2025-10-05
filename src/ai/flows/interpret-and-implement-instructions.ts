'use server';

/**
 * @fileOverview A flow that interprets user instructions and modifies the code or adds new features to the application.
 *
 * - interpretAndImplementInstructions - A function that takes user instructions and implements them.
 * - InterpretAndImplementInstructionsInput - The input type for the interpretAndImplementInstructions function.
 * - InterpretAndImplementInstructionsOutput - The return type for the interpretAndImplementInstructions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InterpretAndImplementInstructionsInputSchema = z.object({
  instructions: z.string().describe('The instructions to implement.'),
  codeBase: z.string().describe('The current codebase of the application.'),
});
export type InterpretAndImplementInstructionsInput = z.infer<typeof InterpretAndImplementInstructionsInputSchema>;

const InterpretAndImplementInstructionsOutputSchema = z.object({
  modifiedCodeBase: z.string().describe('The modified codebase with the implemented instructions.'),
});
export type InterpretAndImplementInstructionsOutput = z.infer<typeof InterpretAndImplementInstructionsOutputSchema>;

export async function interpretAndImplementInstructions(
  input: InterpretAndImplementInstructionsInput
): Promise<InterpretAndImplementInstructionsOutput> {
  return interpretAndImplementInstructionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'interpretAndImplementInstructionsPrompt',
  input: {schema: InterpretAndImplementInstructionsInputSchema},
  output: {schema: InterpretAndImplementInstructionsOutputSchema},
  prompt: `You are an AI agent that helps users modify their codebase based on natural language instructions.

You will receive the current codebase and a set of instructions.
Your goal is to modify the codebase to implement the instructions.

Current Codebase:
```
{{{codeBase}}}
```

Instructions:
```
{{{instructions}}}
```

Modified Codebase:`, // Removed backticks around {{{modifiedCodeBase}}}
});

const interpretAndImplementInstructionsFlow = ai.defineFlow(
  {
    name: 'interpretAndImplementInstructionsFlow',
    inputSchema: InterpretAndImplementInstructionsInputSchema,
    outputSchema: InterpretAndImplementInstructionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
