'use server';

/**
 * @fileOverview Flow to generate the initial application structure and code based on a user prompt.
 *
 * - generateInitialApp - A function that handles the generation of the initial app.
 * - GenerateInitialAppInput - The input type for the generateInitialApp function.
 * - GenerateInitialAppOutput - The return type for the generateInitialApp function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateInitialAppInputSchema = z.object({
  prompt: z.string().describe('A high-level description of the application to build.'),
});
export type GenerateInitialAppInput = z.infer<typeof GenerateInitialAppInputSchema>;

const GenerateInitialAppOutputSchema = z.object({
  projectStructure: z.string().describe('The file structure of the generated application.'),
  initialCode: z.string().describe('The initial code for the generated application.'),
});
export type GenerateInitialAppOutput = z.infer<typeof GenerateInitialAppOutputSchema>;

export async function generateInitialApp(input: GenerateInitialAppInput): Promise<GenerateInitialAppOutput> {
  return generateInitialAppFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateInitialAppPrompt',
  input: {schema: GenerateInitialAppInputSchema},
  output: {schema: GenerateInitialAppOutputSchema},
  prompt: `You are an expert web developer who can generate full-stack applications based on user prompts.

  Based on the following prompt, generate a basic project structure and initial code to get the user started.

  Prompt: {{{prompt}}}

  Ensure the project structure is clear and well-organized, and the initial code provides a solid foundation for further development.

  Return the project structure and initial code in a structured format.
  Project Structure:
  {{projectStructure}}

  Initial Code:
  {{initialCode}}`,
});

const generateInitialAppFlow = ai.defineFlow(
  {
    name: 'generateInitialAppFlow',
    inputSchema: GenerateInitialAppInputSchema,
    outputSchema: GenerateInitialAppOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
