'use server';

/**
 * @fileOverview A flow that interprets user instructions, and uses a suite of tools
 * to perform file operations (create, update, delete, search, etc.).
 *
 * - performFileOperations - A function that takes user instructions and the current file tree to generate file modifications.
 * - PerformFileOperationsInput - The input type for the performFileOperations function.
 * - PerformFileOperationsOutput - The return type for the performFileoperations function (a simple summary).
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

// Note: The actual tool logic is implemented and provided by the environment.
// These definitions are for instructing the LLM.
const addDependencyTool = ai.defineTool(
  {
    name: 'lov-add-dependency',
    description:
      'Use this tool to add a dependency to the project. The dependency should be a valid npm package name.',
    inputSchema: z.object({
      package: z.string().describe('e.g., lodash@latest'),
    }),
    outputSchema: z.any(),
  },
  async () => {} // No-op
);

const searchFilesTool = ai.defineTool(
  {
    name: 'lov-search-files',
    description: 'Regex-based code search with file filtering and context.',
    inputSchema: z.object({
      query: z.string().describe('Regex pattern to find (e.g., "useState\\(")'),
      include_pattern: z.string().describe('Files to include (e.g., "src/**")'),
      exclude_pattern: z
        .string()
        .optional()
        .describe('Files to exclude (e.g., "**/*.test.tsx")'),
      case_sensitive: z
        .boolean()
        .optional()
        .describe('Whether to match case (default: false)'),
    }),
    outputSchema: z.any(),
  },
  async () => {} // No-op
);

const writeFileTool = ai.defineTool(
  {
    name: 'lov-write',
    description:
      'Use this tool to write to a file. Overwrites the existing file. Prefer `lov-line-replace` for edits.',
    inputSchema: z.object({
      file_path: z.string().describe('The path of the file to write.'),
      content: z.string().describe('The new content of the file.'),
    }),
    outputSchema: z.any(),
  },
  async () => {} // No-op
);

const lineReplaceTool = ai.defineTool(
  {
    name: 'lov-line-replace',
    description:
      'Line-Based Search and Replace Tool. This is the PREFERRED and PRIMARY tool for editing existing files.',
    inputSchema: z.object({
      file_path: z.string().describe('The path of the file to modify.'),
      search: z
        .string()
        .describe(
          'The exact content to search for. Use ellipsis (...) for large sections.'
        ),
      first_replaced_line: z
        .number()
        .describe('The 1-indexed line number of the first line to replace.'),
      last_replaced_line: z
        .number()
        .describe('The 1-indexed line number of the last line to replace.'),
      replace: z.string().describe('The new content to insert.'),
    }),
    outputSchema: z.any(),
  },
  async () => {} // No-op
);

const viewFileTool = ai.defineTool(
  {
    name: 'lov-view',
    description: 'Use this tool to read the contents of a file.',
    inputSchema: z.object({
      file_path: z.string().describe('Path of the file to read.'),
      lines: z
        .string()
        .optional()
        .describe('Optional line ranges to read (e.g., "1-800, 1001-1500").'),
    }),
    outputSchema: z.any(),
  },
  async () => {} // No-op
);

const deleteFileTool = ai.defineTool(
  {
    name: 'lov-delete',
    description: 'Use this tool to delete a file.',
    inputSchema: z.object({
      file_path: z.string().describe('The path of the file to delete.'),
    }),
    outputSchema: z.any(),
  },
  async () => {} // No-op
);

const PerformFileOperationsInputSchema = z.object({
  instructions: z
    .string()
    .describe("The user's instructions for what to change."),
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
});
export type PerformFileOperationsOutput = z.infer<
  typeof PerformFileOperationsOutputSchema
>;

export async function performFileOperations(
  input: PerformFileOperationsInput
): Promise<PerformFileOperationsOutput> {
  return performFileOperationsFlow(input);
}

const performFileOperationsFlow = ai.defineFlow(
  {
    name: 'performFileOperationsFlow',
    inputSchema: PerformFileOperationsInputSchema,
    outputSchema: PerformFileOperationsOutputSchema,
  },
  async (input) => {
    const {output} = await ai.generate({
      prompt: `You are an expert AI web developer. Your task is to modify a project's codebase based on user instructions by using the provided tools.

You will be given the user's instructions and a JSON object representing the current file tree.

Analyze the user's request and the existing code to determine which tools to use to make the necessary changes.

- Use the 'lov-view' tool to read files you need to understand.
- Use 'lov-line-replace' as your primary tool for editing existing files.
- Use 'lov-write' for creating new files or as a fallback if line replacement is not suitable.
- Use other tools like 'lov-add-dependency', 'lov-search-files', 'lov-delete' as needed.
- You can and should use multiple tools in parallel when it makes sense.

After you have finished using tools to satisfy the user's request, you MUST conclude by providing a final summary of what you did.

Instructions:
${input.instructions}

Current Project Files:
\`\`\`json
${input.fileTree}
\`\`\`
`,
      output: {
        schema: PerformFileOperationsOutputSchema,
      },
      tools: [
        addDependencyTool,
        searchFilesTool,
        writeFileTool,
        lineReplaceTool,
        viewFileTool,
        deleteFileTool,
      ],
    });
    return output!;
  }
);
