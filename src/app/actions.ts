
'use server';

import { performFileOperations } from '@/ai/flows/perform-file-operations';

export async function continueConversation(prompt: string, fileTreeJson: string) {

  const { output } = await performFileOperations({
    instructions: prompt,
    fileTree: fileTreeJson,
  });

  // The 'output' is a plain JSON object and can be directly returned.
  return output;
}
