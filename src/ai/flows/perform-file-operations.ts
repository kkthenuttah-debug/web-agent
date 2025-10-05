'use server';

/**
 * @fileOverview A flow that interprets user instructions, reads the project file tree,
 * and performs file operations (create, update, delete).
 *
 * - performFileOperations - A function that takes user instructions and the current file tree to generate file modifications.
 * - PerformFileOperationsInput - The input type for the performFileOperations function.
 * - PerformFileOperationsOutput - The return type for the performFileOperations function.
 */

import {ai, AgentThoughtSchema} from '@/ai/genkit';
import {z} from 'genkit';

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
    .record(z.string())
    .describe(
      'A map of file paths to their content, representing the project structure.'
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
  input: PerformFileOperationsInput,
  // The 'report' function is typed as 'any' to avoid circular dependencies
  // and because Genkit's streaming utilities are not yet fully typed for this pattern.
  report: any
) {
  const {stream, response} = ai.generateStream({
    prompt: `You are an expert AI web developer. Your task is to modify a project's codebase based on user instructions.

You will be given the user's instructions and a JSON object representing the current file tree, where keys are file paths and values are their contents.

Analyze the user's request and the existing code to determine the necessary file operations (create, update, or delete).

- When updating a file, you MUST provide the ENTIRE final content of the file, not just the changed parts.
- Do not modify files that are not relevant to the user's request.
- Ensure your changes are consistent across the project.
- For create/update, the 'content' field is required. For delete, it should be omitted.
- Provide a concise, friendly summary of what you did for the user.
- Use the 'agentThought' tool to report your reasoning and the actions you are about to take.

Instructions:
{{{instructions}}}

Current Project Files:
\`\`\`json
{{{json fileTree}}}
\`\`\`
`,
    input: input,
    output: {
      schema: PerformFileOperationsOutputSchema,
    },
    tools: [
      ai.defineTool(
        {
          name: 'agentThought',
          description:
            'A tool for the agent to report its thought process and planned actions.',
          input: {schema: AgentThoughtSchema},
        },
        async payload => {
          // The 'report' function streams the thought back to the client.
          report(payload);
          return {success: true};
        }
      ),
    ],
  });

  // Stream tool calls back to the client via the 'report' callback.
  for await (const chunk of stream) {
    if (chunk.type === 'toolRequest') {
      const toolRequest = chunk.toolRequest;
      if (toolRequest.name === 'agentThought') {
        report(toolRequest.input);
      }
    }
  }

  // Once streaming is complete, return the final structured response.
  const result = await response;
  return result.output!;
}
