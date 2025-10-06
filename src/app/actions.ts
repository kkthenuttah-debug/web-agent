'use server';

import {ai} from '@/ai/genkit';
import {
  fileOperationSystemPrompt,
  fileOperationTools,
} from '@/ai/flows/perform-file-operations';
import {streamToGenerator} from 'genkit';
import {z} from 'zod';

export async function continueConversation(
  prompt: string,
  fileTreeJson: string
): Promise<any> {
  const fullPrompt = `${fileOperationSystemPrompt}

Instructions:
${prompt}

Current Project Files:
\`\`\`json
${fileTreeJson}
\`\`\`
`;

  const stream = await ai.generate({
    prompt: fullPrompt,
    tools: fileOperationTools,
    output: {
      schema: z.object({
        summary: z.string(),
      }),
    },
    stream: true,
  });

  return streamToGenerator(stream);
}
