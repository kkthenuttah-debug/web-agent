'use server';

import { performFileOperations } from '@/ai/flows/perform-file-operations';
import { createStreamableValue } from 'ai/rsc';
import { AgentThoughtSchema } from '@/ai/genkit';

export async function continueConversation(prompt: string, fileTreeJson: string) {
    const streamable = createStreamableValue();

    // The AI generation process runs in the background.
    // We don't await it here so we can return the streamable value immediately.
    (async () => {
        const {stream, response} = await performFileOperations({
            instructions: prompt,
            fileTree: fileTreeJson,
        });

        for await (const chunk of stream) {
            if (chunk.type === 'toolRequest') {
                if (chunk.toolRequest.name === 'agentThought') {
                    // We only stream the 'thought' data to the client.
                    streamable.update({type: 'thought', data: chunk.toolRequest.input});
                }
            }
        }

        const finalResponse = await response;
        // When the generation is complete, we send the final result.
        streamable.done({type: 'result', data: finalResponse.output!});
    })();

    // The streamable value itself is returned to the client.
    return streamable;
}
