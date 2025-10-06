'use server';

import {ai} from '@/ai/genkit';
import {
  fileOperationSystemPrompt,
  fileOperationTools,
} from '@/ai/flows/perform-file-operations';
import {streamToGenerator} from 'genkit';
import { z } from 'zod';

export async function continueConversation(
  prompt: string,
  fileTreeJson: string
): Promise<ReadableStream<any>> {

  const fullPrompt = `${fileOperationSystemPrompt}

Instructions:
${prompt}

Current Project Files:
\`\`\`json
${fileTreeJson}
\`\`\`
`;

  const llmStream = await ai.generateStream({
    prompt: fullPrompt,
    tools: fileOperationTools,
    output: {
      schema: z.object({
        summary: z.string(),
      }),
    },
  });

  // We need to handle tool requests and send back responses.
  // This TransformStream intercepts the AI's stream.
  const transformStream = new TransformStream({
    async transform(chunk, controller) {
      // Forward the original chunk to the client.
      controller.enqueue(JSON.stringify(chunk));

      if (chunk.toolRequest) {
        // If the AI wants to use a tool, we send back a placeholder response
        // to let it know the tool call is being handled by the environment.
        const toolResponse = {
          toolResponse: {
            id: chunk.toolRequest.id,
            output: 'Tool call handled by environment.',
          },
        };
        // This response goes back to the AI model, not directly to the client.
        // The framework handles this routing. Here we just need to produce it.
        controller.enqueue(JSON.stringify(toolResponse));
      }
    },
  });

  // Pipe the AI's output through our transform logic.
  // The 'readable' side of the transformStream is what we return to the client.
  return llmStream.pipeThrough(transformStream);
}
