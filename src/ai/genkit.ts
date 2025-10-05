import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';
import {z} from 'zod';

// Define a schema for tool-related thoughts or steps.
export const AgentThoughtSchema = z.object({
  thought: z.string().describe('The reasoning behind the action.'),
  action: z
    .string()
    .describe(
      'A description of the action being taken (e.g., "Updating file: /app/page.tsx").'
    ),
});

export const ai = genkit({
  plugins: [
    googleAI({
      // Disabling safety checks for this code generation agent.
      // The user is in a trusted environment and this improves reliability.
      safetySettings: [
        {
          category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
          threshold: 'BLOCK_NONE',
        },
        {
          category: 'HARM_CATEGORY_HATE_SPEECH',
          threshold: 'BLOCK_NONE',
        },
        {
          category: 'HARM_CATEGORY_HARASSMENT',
          threshold: 'BLOCK_NONE',
        },
        {
          category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
          threshold: 'BLOCK_NONE',
        },
      ],
    }),
  ],
  // Use a model that's good at following instructions and tool use.
  model: 'googleai/gemini-2.5-flash',
  // Allow the model to generate responses up to 8k tokens.
  maxOutputTokens: 8192,
  // Set a higher temperature for more creative, yet still coherent, code generation.
  temperature: 0.2,
});
