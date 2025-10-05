'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating API integration code snippets.
 *
 * It takes API documentation and user instructions as input and returns code snippets
 * for integrating with third-party APIs.
 *
 * @fileExport generateApiIntegrationCode - An async function to generate API integration code.
 * @fileExport GenerateApiIntegrationCodeInput - The input type for the generateApiIntegrationCode function.
 * @fileExport GenerateApiIntegrationCodeOutput - The output type for the generateApiIntegrationCode function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateApiIntegrationCodeInputSchema = z.object({
  apiDocumentation: z
    .string()
    .describe('The documentation for the API to integrate with.'),
  instructions: z
    .string()
    .describe(
      'Specific instructions on what API calls to make and how to use the data.'
    ),
});
export type GenerateApiIntegrationCodeInput = z.infer<
  typeof GenerateApiIntegrationCodeInputSchema
>;

const GenerateApiIntegrationCodeOutputSchema = z.object({
  codeSnippet: z
    .string()
    .describe('The generated code snippet for API integration.'),
});
export type GenerateApiIntegrationCodeOutput = z.infer<
  typeof GenerateApiIntegrationCodeOutputSchema
>;

export async function generateApiIntegrationCode(
  input: GenerateApiIntegrationCodeInput
): Promise<GenerateApiIntegrationCodeOutput> {
  return generateApiIntegrationCodeFlow(input);
}

const generateApiIntegrationCodePrompt = ai.definePrompt({
  name: 'generateApiIntegrationCodePrompt',
  input: {schema: GenerateApiIntegrationCodeInputSchema},
  output: {schema: GenerateApiIntegrationCodeOutputSchema},
  prompt: `You are an AI agent specializing in generating code snippets for API integration.

  Based on the provided API documentation and the user's instructions, generate a code snippet that integrates with the API.

  API Documentation: {{{apiDocumentation}}}
  Instructions: {{{instructions}}}

  Return only the code snippet, without any additional explanations or comments.
  Ensure that the generated code is efficient, secure, and follows best practices.
  The code should be directly usable in a NextJS project.
`,
});

const generateApiIntegrationCodeFlow = ai.defineFlow(
  {
    name: 'generateApiIntegrationCodeFlow',
    inputSchema: GenerateApiIntegrationCodeInputSchema,
    outputSchema: GenerateApiIntegrationCodeOutputSchema,
  },
  async input => {
    const {output} = await generateApiIntegrationCodePrompt(input);
    return output!;
  }
);
