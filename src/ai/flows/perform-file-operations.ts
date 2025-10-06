
'use server';

/**
 * @fileOverview A flow that interprets user instructions, reads the project file tree,
 * and performs file operations (create, update, delete).
 *
 * - performFileOperations - A function that takes user instructions and the current file tree to generate file modifications.
 * - PerformFileOperationsInput - The input type for the performFileOperations function.
 * - PerformFileOperationsOutput - The return type for the performFileOperations function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

const FileOperationSchema = z.object({
  operation: z.enum(['create', 'update', 'delete']),
  path: z.string().describe('The full path of the file to operate on.'),
  content: z
    .string()
    .optional()
    .describe('The new content of the file for create or update operations.'),
});

const PerformFileOperationsInputSchema = z.object({
  instructions: z.string().describe("The user's instructions for what to change."),
  fileTree: z
    .string()
    .describe(
      'A JSON string of a map of file paths to their content, representing the project structure.'
    ),
});
export type PerformFileOperationsInput = z.infer<
  typeof PerformFileOperationsInputSchema
>;

const PerformFileOperationsOutputSchema = z.object({
  summary: z
    .string()
    .describe(
      'A brief, user-facing summary of the changes made, written in the first person (e.g., "I updated the main App component...").'
    ),
  operations: z
    .array(FileOperationSchema)
    .describe('A list of file operations to be executed.'),
});
export type PerformFileOperationsOutput = z.infer<
  typeof PerformFileOperationsOutputSchema
>;

export async function performFileOperations(
  input: PerformFileOperationsInput
) {
  return ai.generate({
    // Use a more powerful model for this complex code generation task.
    model: 'googleai/gemini-1.5-pro-latest',
    prompt: `You are an expert AI web developer. Your task is to modify a project's codebase based on user instructions.

You will be given the user's instructions and a JSON object representing the current file tree, where keys are file paths and values are their contents.

Analyze the user's request and the existing code to determine the necessary file operations (create, update, or delete).

- When updating a file, you MUST provide the ENTIRE final content of the file, not just the changed parts.
- Do not modify files that are not relevant to the user's request.
- Ensure your changes are consistent across the project.
- For create/update, the 'content' field is required. For delete, it should be omitted.
- Provide a concise, friendly summary of what you did for the user.
- If you cannot determine any file modifications from the instructions, or if the instructions are unclear, return an empty list for the 'operations' field and provide a summary explaining why no changes were made.

Instructions:
{{{instructions}}}

Current Project Files:
\`\`\`json
{{{fileTree}}}
\`\`\`
`,
    input: input,
    output: {
      schema: PerformFileOperationsOutputSchema,
    },
  });
}
