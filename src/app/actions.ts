'use server';

import {ai} from '@/ai/genkit';
import {
  fileOperationSystemPrompt,
  fileOperationTools,
} from '@/ai/flows/perform-file-operations';
import {Stream, streamToGenerator} from 'genkit';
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

  const stream = await ai.generateStream({
    prompt: fullPrompt,
    tools: fileOperationTools,
    output: {
      schema: z.object({
        summary: z.string(),
      }),
    },
  });

  // We need to handle tool requests and send back responses.
  const responseStream = new Stream(async (stream) => {
    for await (const chunk of streamToGenerator(stream)) {
      if (chunk.toolRequest) {
        // IMPORTANT: Let the model know we are "handling" the tool request.
        // The actual tool execution happens in the environment, not here.
        // We just need to send back an empty response to acknowledge the request.
        stream.write({
          toolResponse: {
            id: chunk.toolRequest.id,
            output: 'Tool call handled by environment.',
          },
        });
        // Also stream a text representation to the client UI.
        stream.write({
          text: `Calling tool: \`${
            chunk.toolRequest.name
          }\` with input: \`${JSON.stringify(chunk.toolRequest.input)}\`\n`,
        });
      } else {
        stream.write(chunk);
      }
    }
  });

  return responseStream.pipe(stream);
}
