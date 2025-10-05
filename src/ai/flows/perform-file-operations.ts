
'use server';

/**
 * @fileOverview A flow that interprets user instructions, reads the project file tree,
 * and performs file operations (create, update, delete).
 *
 * - performFileOperations - A function that takes user instructions and the current file tree to generate file modifications.
 * - PerformFileOperationsInput - The input type for the performFileOperations function.
 * - PerformFileOperationsOutput - The return type for the performFileOperations function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const FileOperationSchema = z.object({
  operation: z.enum(['create', 'update', 'delete']),
  path: z.string().describe('The full path of the file to operate on.'),
  content: z.string().optional().describe('The new content of the file for create or update operations.'),
});

const PerformFileOperationsInputSchema = z.object({
  instructions: z.string().describe('The user\'s instructions for what to change.'),
  fileTree: z.record(z.string()).describe('A map of file paths to their content, representing the project structure.'),
});
export type PerformFileOperationsInput = z.infer<typeof PerformFileOperationsInputSchema>;

const PerformFileOperationsOutputSchema = z.object({
  summary: z.string().describe('A brief, user-facing summary of the changes made, written in the first person (e.g., "I updated the main App component...").'),
  operations: z.array(FileOperationSchema).describe('A list of file operations to be executed.'),
});
export type PerformFileOperationsOutput = z.infer<typeof PerformFileOperationsOutputSchema>;

export async function performFileOperations(
  input: PerformFileOperationsInput
): Promise<PerformFileOperationsOutput> {
  return performFileOperationsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'performFileOperationsPrompt',
  input: { schema: PerformFileOperationsInputSchema },
  output: { schema: PerformFileOperationsOutputSchema },
  prompt: `You are an expert AI web developer. Your task is to modify a project's codebase based on user instructions.

You will be given the user's instructions and a JSON object representing the current file tree, where keys are file paths and values are their contents.

Analyze the user's request and the existing code to determine the necessary file operations (create, update, or delete).

- When updating a file, you MUST provide the ENTIRE final content of the file, not just the changed parts.
- Do not modify files that are not relevant to the user's request.
- Ensure your changes are consistent across the project.
- For create/update, the 'content' field is required. For delete, it should be omitted.
- Provide a concise, friendly summary of what you did for the user.

Instructions:
{{{instructions}}}

Current Project Files:
\`\`\`json
{{{json fileTree}}}
\`\`\`
`,
});

const performFileOperationsFlow = ai.defineFlow(
  {
    name: 'performFileOperationsFlow',
    inputSchema: PerformFileOperationsInputSchema,
    outputSchema: PerformFileOperationsOutputSchema,
  },
  async input => {
    // For this flow, we directly call the model and expect structured output.
    const { output } = await prompt(input);
    return output!;
  }
);
