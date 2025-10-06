'use server';

import {performFileOperations} from '@/ai/flows/perform-file-operations';

export async function continueConversation(
  prompt: string,
  fileTreeJson: string
) {
  // The performFileOperations flow now handles all tool calls internally.
  // It will only return the final summary.
  const {summary} = await performFileOperations({
    instructions: prompt,
    fileTree: fileTreeJson,
  });

  // The 'output' is a plain JSON object and can be directly returned.
  return {summary};
}
