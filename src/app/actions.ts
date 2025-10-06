
'use server';

import { performFileOperations } from '@/ai/flows/perform-file-operations';
import { AgentThoughtSchema } from '@/ai/genkit';
import { z } from 'zod';

export async function continueConversation(prompt: string, fileTreeJson: string) {

  // Correctly pass the prompt and fileTreeJson to the AI flow
  const { stream, response } = await performFileOperations({
    instructions: prompt,
    fileTree: fileTreeJson,
  });

  const readableStream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      // Stream 'thought' chunks to the client
      for await (const chunk of stream) {
        if (chunk.type === 'toolRequest' && chunk.toolRequest.name === 'agentThought') {
          const thoughtPayload = {
            type: 'thought',
            data: chunk.toolRequest.input,
          };
          controller.enqueue(encoder.encode(JSON.stringify(thoughtPayload) + '\n'));
        }
      }

      // Send the final result when the stream is complete
      const finalResponse = await response;
      const resultPayload = {
        type: 'result',
        data: finalResponse.output,
      };
      controller.enqueue(encoder.encode(JSON.stringify(resultPayload) + '\n'));
      controller.close();
    },
  });

  return readableStream;
}
